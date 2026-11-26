import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { applyCorsHeaders, preflightResponse } from "../../../../../../lib/cors";
import { verifyAdminAuth } from "../../../../../../lib/admin-auth";
import { checkRateLimit } from "../../../../../../lib/rate-limiter";
import {
  GitHubActionsClient,
  GitHubActionsClientError,
  resolveGitHubActionsConfig,
  type TemplateBuildDispatchInput,
  type WorkflowRunStatus,
} from "../../../../../../lib/github-actions-client";
import {
  resolveGitHubCommitSha,
  validateCommitSha,
  validateGitHubRepoUrl,
  verifyGitHubRepositoryIsPublic,
} from "../../../../../../lib/github-ingestion";

const MAX_REQUEST_BYTES = 4096;
const FRAMEWORKS = new Set(["react-vite", "create-react-app"]);
type Framework = "react-vite" | "create-react-app";

interface ParsedSource {
  repositoryUrl: string;
  owner: string;
  repository: string;
  sourceCommitSha: string;
  framework: Framework;
}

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

function isHarnessEnabled(): boolean {
  return process.env.NODE_ENV !== "production" &&
    process.env.ONEVUE_ACTIONS_STAGING_HARNESS_ENABLED === "true";
}

function getActionsClient(): { client?: GitHubActionsClient; error?: "DISABLED" | "CONFIGURATION_INVALID" } {
  const configResult = resolveGitHubActionsConfig(process.env);
  if (!configResult.valid) return { error: "CONFIGURATION_INVALID" };
  if (!configResult.enabled || !configResult.config) return { error: "DISABLED" };
  return { client: new GitHubActionsClient({ config: configResult.config }) };
}

async function authorize(req: Request, limit: number, windowSeconds: number) {
  const auth = await verifyAdminAuth(req);
  if ("error" in auth) return { response: json(req, { success: false, code: "ADMIN_AUTH_REQUIRED" }, auth.status) };
  if (!auth.user || !["admin", "super_admin"].includes(auth.user.role)) {
    return { response: json(req, { success: false, code: "ADMIN_ACCESS_REQUIRED" }, 403) };
  }
  if (!isHarnessEnabled()) {
    return { response: json(req, { success: false, code: "STAGING_HARNESS_DISABLED" }, 404) };
  }
  const adminId = String(auth.user._id || "");
  if (!adminId) return { response: json(req, { success: false, code: "ADMIN_ACCESS_REQUIRED" }, 403) };
  const rate = checkRateLimit(`actions_staging:${adminId}`, limit, windowSeconds);
  if (!rate.success) {
    const response = json(req, { success: false, code: "STAGING_RATE_LIMITED" }, 429);
    response.headers.set("Retry-After", String(rate.resetInSeconds));
    return { response };
  }
  return { adminId };
}

async function readJsonBody(req: Request): Promise<{ value?: unknown; error?: "BODY_TOO_LARGE" | "MALFORMED_JSON" }> {
  const lengthHeader = req.headers.get("content-length");
  if (lengthHeader !== null) {
    if (!/^\d+$/.test(lengthHeader)) return { error: "MALFORMED_JSON" };
    if (Number(lengthHeader) > MAX_REQUEST_BYTES) return { error: "BODY_TOO_LARGE" };
  }
  if (!req.body) return { error: "MALFORMED_JSON" };

  const reader = req.body.getReader();
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let text = "";
  let byteLength = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      byteLength += value.byteLength;
      if (byteLength > MAX_REQUEST_BYTES) {
        await reader.cancel();
        return { error: "BODY_TOO_LARGE" };
      }
      text += decoder.decode(value, { stream: true });
    }
    text += decoder.decode();
    return { value: JSON.parse(text) as unknown };
  } catch {
    return { error: "MALFORMED_JSON" };
  } finally {
    reader.releaseLock();
  }
}

function parseSource(value: unknown): ParsedSource | undefined {
  if (!value || typeof value !== "object" || Array.isArray(value)) return undefined;
  const body = value as Record<string, unknown>;
  const allowed = new Set(["repositoryUrl", "sourceCommitSha", "framework"]);
  if (Object.keys(body).some((key) => !allowed.has(key))) return undefined;
  if (typeof body.repositoryUrl !== "string" || body.repositoryUrl.length > 2048) return undefined;
  if (typeof body.sourceCommitSha !== "string" || !validateCommitSha(body.sourceCommitSha).valid) return undefined;
  if (typeof body.framework !== "string" || !FRAMEWORKS.has(body.framework)) return undefined;
  const url = validateGitHubRepoUrl(body.repositoryUrl.trim());
  if (!url.valid || !url.repoRef) return undefined;
  const sha = validateCommitSha(body.sourceCommitSha);
  if (!sha.valid || !sha.sha) return undefined;
  return {
    repositoryUrl: url.repoRef.canonicalUrl,
    owner: url.repoRef.owner,
    repository: url.repoRef.repo,
    sourceCommitSha: sha.sha,
    framework: body.framework as Framework,
  };
}

function expectedDispatchInput(stagingId: string, source: ParsedSource): TemplateBuildDispatchInput {
  const id = stagingId.slice("stg_".length);
  return {
    jobId: `j_${id}`,
    submissionId: `s_${id}`,
    templateId: `t_${id}`,
    attemptId: `a_${id}`,
    sourceOwner: source.owner,
    sourceRepository: source.repository,
    sourceCommitSha: source.sourceCommitSha,
    framework: source.framework,
  };
}

function stateForRun(status: WorkflowRunStatus): string {
  if (status === "queued") return "QUEUED";
  if (status === "in_progress") return "IN_PROGRESS";
  if (status === "success") return "COMPLETED";
  if (status === "failure" || status === "timed_out") return "FAILED";
  if (status === "cancelled") return "CANCELLED";
  return "VERIFICATION_FAILED";
}

function statusUrl(stagingId: string, runId: number, source: ParsedSource): string {
  const query = new URLSearchParams({
    stagingId,
    runId: String(runId),
    repositoryUrl: source.repositoryUrl,
    sourceCommitSha: source.sourceCommitSha,
    framework: source.framework,
  });
  return `/api/admin/templates/staging/status?${query.toString()}`;
}

function clientErrorStatus(code: string): number {
  if (code === "INVALID_INPUT") return 400;
  if (code === "GITHUB_RATE_LIMITED") return 429;
  if (code === "DISABLED" || code === "CONFIGURATION_INVALID") return 503;
  return 502;
}

async function verifyRunAndArtifacts(
  client: GitHubActionsClient,
  runId: number,
  stagingId: string,
  source: ParsedSource
) {
  const expected = expectedDispatchInput(stagingId, source);
  const run = await client.verifyWorkflowRun(runId, expected);
  const state = stateForRun(run.status);
  if (state === "VERIFICATION_FAILED") {
    return { state, run, artifacts: [], verified: false };
  }
  if (state !== "COMPLETED") return { state, run, artifacts: [], verified: true };

  const artifacts = await client.listWorkflowArtifacts(runId);
  const expectedArtifact = `onevue-build-${expected.jobId}`;
  const artifact = artifacts.find((item) => item.name === expectedArtifact && !item.expired);
  if (!artifact) return { state: "VERIFICATION_FAILED", run, artifacts: [], verified: false };
  return { state, run, artifacts: [artifact], verified: true };
}

function isSourceVerificationFailure(code?: string): number {
  if (code === "GITHUB_RATE_LIMITED") return 429;
  if (code === "GITHUB_API_UNAVAILABLE") return 503;
  return 422;
}

export async function POST(req: Request) {
  const authorization = await authorize(req, 3, 900);
  if ("response" in authorization) return authorization.response;
  const contentType = req.headers.get("content-type")?.split(";", 1)[0]?.trim().toLowerCase();
  if (contentType !== "application/json") {
    return json(req, { success: false, code: "JSON_REQUIRED" }, 415);
  }
  const parsedBody = await readJsonBody(req);
  if (parsedBody.error === "BODY_TOO_LARGE") return json(req, { success: false, code: parsedBody.error }, 413);
  if (parsedBody.error) return json(req, { success: false, code: parsedBody.error }, 400);
  const source = parseSource(parsedBody.value);
  if (!source) return json(req, { success: false, code: "INVALID_STAGING_REQUEST" }, 400);

  const clientConfig = getActionsClient();
  if (clientConfig.error) {
    return json(req, { success: false, code: clientConfig.error }, 503);
  }
  const client = clientConfig.client!;

  const visibility = await verifyGitHubRepositoryIsPublic({
    owner: source.owner,
    repo: source.repository,
    fetchImpl: globalThis.fetch,
    authToken: null,
  });
  if (!visibility.success) {
    return json(req, {
      success: false,
      code: visibility.code || "REPOSITORY_VISIBILITY_UNKNOWN",
    }, isSourceVerificationFailure(visibility.code));
  }

  const commit = await resolveGitHubCommitSha({
    owner: source.owner,
    repo: source.repository,
    ref: source.sourceCommitSha,
    fetchImpl: globalThis.fetch,
    authToken: null,
  });
  if (!commit.success || commit.sha !== source.sourceCommitSha) {
    const status = commit.success
      ? 422
      : commit.status === 403 || commit.status === 429
        ? 429
        : commit.status === undefined || commit.status >= 500
          ? 503
          : 422;
    return json(req, { success: false, code: "SOURCE_COMMIT_NOT_VERIFIED" }, status);
  }

  const stagingId = `stg_${randomUUID().replace(/-/g, "")}`;
  const expected = expectedDispatchInput(stagingId, source);
  const dispatched = await client.dispatchTemplateBuild(expected);
  if (dispatched.state === "ambiguous") {
    return json(req, {
      success: false,
      state: "DISPATCH_AMBIGUOUS",
      code: dispatched.code || "AMBIGUOUS_DISPATCH",
      stagingId,
    }, 502);
  }
  if (dispatched.state !== "accepted") {
    const code = dispatched.code || "GITHUB_API_UNAVAILABLE";
    return json(req, { success: false, state: "FAILED", code }, clientErrorStatus(code));
  }
  if (!dispatched.runId) {
    return json(req, {
      success: true,
      state: "DISPATCHED",
      verification: "pending",
      code: "RUN_ID_UNAVAILABLE",
      stagingId,
      source: { repositoryUrl: source.repositoryUrl, sourceCommitSha: source.sourceCommitSha, framework: source.framework },
      workflow: { repository: dispatched.builderRepository, path: dispatched.workflowPath, ref: dispatched.workflowRef },
      statusUrl: null,
    }, 202);
  }

  try {
    const verified = await verifyRunAndArtifacts(client, dispatched.runId, stagingId, source);
    if (!verified.verified) {
      return json(req, {
        success: false,
        state: "VERIFICATION_FAILED",
        code: "RUN_OR_ARTIFACT_VERIFICATION_FAILED",
        stagingId,
        runId: dispatched.runId,
        htmlUrl: dispatched.htmlUrl,
        statusUrl: statusUrl(stagingId, dispatched.runId, source),
      }, 502);
    }
    const status = verified.state === "QUEUED" || verified.state === "IN_PROGRESS" ? 202 : 200;
    return json(req, {
      success: verified.state === "COMPLETED",
      state: verified.state,
      stagingId,
      attemptId: expected.attemptId,
      runId: verified.run.runId,
      runAttempt: verified.run.githubRunAttempt,
      htmlUrl: verified.run.htmlUrl || dispatched.htmlUrl,
      source: { repositoryUrl: source.repositoryUrl, sourceCommitSha: source.sourceCommitSha, framework: source.framework },
      workflow: { repository: verified.run.builderRepository, id: verified.run.workflowId, path: verified.run.workflowPath, ref: verified.run.workflowRef, event: verified.run.event },
      conclusion: verified.run.conclusion,
      artifacts: verified.artifacts,
      statusUrl: statusUrl(stagingId, dispatched.runId, source),
    }, status);
  } catch (error) {
    const code = error instanceof GitHubActionsClientError ? error.code : "RUN_VERIFICATION_FAILED";
    return json(req, {
      success: false,
      state: "VERIFICATION_FAILED",
      code,
      stagingId,
      runId: dispatched.runId,
      htmlUrl: dispatched.htmlUrl,
      statusUrl: statusUrl(stagingId, dispatched.runId, source),
    }, 502);
  }
}
