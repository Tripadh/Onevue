import { NextResponse } from "next/server";
import { applyCorsHeaders, preflightResponse } from "../../../../../../lib/cors";
import { verifyAdminAuth } from "../../../../../../lib/admin-auth";
import { checkRateLimit } from "../../../../../../lib/rate-limiter";
import {
  GitHubActionsClient,
  GitHubActionsClientError,
  resolveGitHubActionsConfig,
} from "../../../../../../lib/github-actions-client";
import { validateCommitSha, validateGitHubRepoUrl } from "../../../../../../lib/github-ingestion";

const STAGING_ID = /^stg_[a-f0-9]{32}$/;
const FRAMEWORKS = new Set(["react-vite", "create-react-app"]);

function json(req: Request, body: unknown, status = 200) {
  const response = NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "no-store, max-age=0" },
  });
  return applyCorsHeaders(response, req.headers.get("origin"));
}

export function OPTIONS(req: Request) {
  return preflightResponse(req.headers.get("origin"));
}

function enabled(): boolean {
  return process.env.NODE_ENV !== "production" &&
    process.env.ONEVUE_ACTIONS_STAGING_HARNESS_ENABLED === "true";
}

export async function GET(req: Request) {
  const auth = await verifyAdminAuth(req);
  if ("error" in auth) return json(req, { success: false, code: "ADMIN_AUTH_REQUIRED" }, auth.status);
  if (!auth.user || !["admin", "super_admin"].includes(auth.user.role)) {
    return json(req, { success: false, code: "ADMIN_ACCESS_REQUIRED" }, 403);
  }
  if (!enabled()) return json(req, { success: false, code: "STAGING_HARNESS_DISABLED" }, 404);
  const adminId = String(auth.user._id || "");
  if (!adminId) return json(req, { success: false, code: "ADMIN_ACCESS_REQUIRED" }, 403);
  const rate = checkRateLimit(`actions_staging_status:${adminId}`, 30, 60);
  if (!rate.success) {
    const response = json(req, { success: false, code: "STAGING_RATE_LIMITED" }, 429);
    response.headers.set("Retry-After", String(rate.resetInSeconds));
    return response;
  }

  const url = new URL(req.url);
  const allowed = new Set(["stagingId", "runId", "repositoryUrl", "sourceCommitSha", "framework"]);
  if ([...url.searchParams.keys()].some((key) => !allowed.has(key)) || [...allowed].some((key) => url.searchParams.getAll(key).length !== 1)) {
    return json(req, { success: false, code: "INVALID_STAGING_STATUS_REQUEST" }, 400);
  }
  const stagingId = url.searchParams.get("stagingId") || "";
  const runId = Number(url.searchParams.get("runId"));
  const repositoryUrl = url.searchParams.get("repositoryUrl") || "";
  const rawSha = url.searchParams.get("sourceCommitSha") || "";
  const framework = url.searchParams.get("framework") || "";
  const parsedUrl = validateGitHubRepoUrl(repositoryUrl);
  const sha = validateCommitSha(rawSha);
  if (
    !STAGING_ID.test(stagingId) || !Number.isSafeInteger(runId) || runId <= 0 ||
    !parsedUrl.valid || !parsedUrl.repoRef || !sha.valid || !sha.sha || !FRAMEWORKS.has(framework)
  ) return json(req, { success: false, code: "INVALID_STAGING_STATUS_REQUEST" }, 400);

  const configResult = resolveGitHubActionsConfig(process.env);
  if (!configResult.valid || !configResult.enabled || !configResult.config) {
    return json(req, { success: false, code: configResult.valid ? "DISABLED" : "CONFIGURATION_INVALID" }, 503);
  }

  const expected = {
    jobId: `j_${stagingId.slice("stg_".length)}`,
    submissionId: `s_${stagingId.slice("stg_".length)}`,
    templateId: `t_${stagingId.slice("stg_".length)}`,
    attemptId: `a_${stagingId.slice("stg_".length)}`,
    sourceOwner: parsedUrl.repoRef.owner,
    sourceRepository: parsedUrl.repoRef.repo,
    sourceCommitSha: sha.sha,
    framework: framework as "react-vite" | "create-react-app",
  };

  try {
    const client = new GitHubActionsClient({ config: configResult.config });
    const run = await client.verifyWorkflowRun(runId, expected);
    let state: string;
    if (run.status === "queued") state = "QUEUED";
    else if (run.status === "in_progress") state = "IN_PROGRESS";
    else if (run.status === "success") state = "COMPLETED";
    else if (run.status === "failure" || run.status === "timed_out") state = "FAILED";
    else if (run.status === "cancelled") state = "CANCELLED";
    else state = "VERIFICATION_FAILED";

    let artifacts: Awaited<ReturnType<GitHubActionsClient["listWorkflowArtifacts"]>> = [];
    if (state === "COMPLETED") {
      artifacts = await client.listWorkflowArtifacts(runId);
      const expectedArtifact = `onevue-build-${expected.jobId}`;
      if (!artifacts.some((artifact) => artifact.name === expectedArtifact && !artifact.expired)) {
        return json(req, {
          success: false,
          state: "VERIFICATION_FAILED",
          code: "EXPECTED_ARTIFACT_MISSING",
          stagingId,
          runId,
        }, 502);
      }
      artifacts = artifacts.filter((artifact) => artifact.name === expectedArtifact && !artifact.expired);
    }

    if (state === "VERIFICATION_FAILED") {
      return json(req, { success: false, state, code: "RUN_STATUS_UNKNOWN", stagingId, runId }, 502);
    }
    return json(req, {
      success: state === "COMPLETED",
      state,
      stagingId,
      attemptId: expected.attemptId,
      runId: run.runId,
      runAttempt: run.githubRunAttempt,
      htmlUrl: run.htmlUrl,
      source: { repositoryUrl: parsedUrl.repoRef.canonicalUrl, sourceCommitSha: sha.sha, framework },
      workflow: { repository: run.builderRepository, id: run.workflowId, path: run.workflowPath, ref: run.workflowRef, event: run.event },
      conclusion: run.conclusion,
      artifacts,
    }, state === "QUEUED" || state === "IN_PROGRESS" ? 202 : 200);
  } catch (error) {
    const code = error instanceof GitHubActionsClientError ? error.code : "RUN_VERIFICATION_FAILED";
    return json(req, { success: false, state: "VERIFICATION_FAILED", code, stagingId, runId }, 502);
  }
}
