const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const { generateKeyPairSync } = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");
const jwt = require("jsonwebtoken");

let ts;
try { ts = require("typescript"); }
catch { ts = require(path.resolve(__dirname, "../node_modules/typescript")); }
if (!require.extensions[".ts"]) require.extensions[".ts"] = (module, filename) => {
  const compiled = ts.transpileModule(fs.readFileSync(filename, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, esModuleInterop: true },
  });
  module._compile(compiled.outputText, filename);
};

const { GitHubActionsClient, resolveGitHubActionsConfig, buildRunCorrelationTitle } = require("../lib/github-actions-client.ts");
const { privateKey, publicKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
const pem = privateKey.export({ type: "pkcs8", format: "pem" }).toString();
const config = {
  enabled: true, appId: "12345", installationId: "98765", privateKey: pem,
  builderOwner: "onevue-platform", builderRepository: "private-builder",
  workflowPath: ".github/workflows/build-template.yml", workflowRef: "main", timeoutMs: 3000,
};
const input = {
  jobId: "job-123", submissionId: "submission-123", templateId: "template-123", attemptId: "attempt-123",
  sourceOwner: "example", sourceRepository: "react-app", sourceCommitSha: "a".repeat(40), framework: "react-vite",
};

function response(body, status = 200, headers = {}) {
  return new Response(body === undefined ? null : JSON.stringify(body), { status, headers });
}

function apiFetch(dispatchResponse = response({ workflow_run_id: 456, run_url: "https://api.github.com/repos/onevue-platform/private-builder/actions/runs/456" })) {
  const calls = [];
  const fetchImpl = async (url, options = {}) => {
    calls.push({ url: String(url), options });
    if (String(url).includes("/app/installations/")) {
      const token = options.headers.Authorization.slice("Bearer ".length);
      const claims = jwt.verify(token, publicKey, { algorithms: ["RS256"] });
      assert.equal(claims.iss, config.appId);
      assert.ok(claims.exp - claims.iat <= 8 * 60);
      assert.deepEqual(JSON.parse(options.body), { permissions: { actions: "write", contents: "read" } });
      return response({ token: "x".repeat(40), expires_at: new Date(Date.now() + 60 * 60_000).toISOString() });
    }
    if (String(url).endsWith("/repos/onevue-platform/private-builder")) {
      return response({ private: true, name: "private-builder", owner: { login: "onevue-platform" } });
    }
    if (String(url).includes("/actions/workflows/")) {
      if (String(url).endsWith("/dispatches")) return dispatchResponse;
      return response({ id: 77, path: config.workflowPath, state: "active" });
    }
    if (String(url).endsWith("/actions/runs/456")) return response({
      id: 456, workflow_id: 77, event: "workflow_dispatch", path: `${config.workflowPath}@${config.workflowRef}`,
      head_branch: config.workflowRef, repository: { full_name: `${config.builderOwner}/${config.builderRepository}` },
      display_title: buildRunCorrelationTitle(input), run_attempt: 1, status: "completed", conclusion: "success",
    });
    if (String(url).endsWith("/actions/runs/456/artifacts?per_page=100")) return response({ artifacts: [
      { id: 9, name: "onevue-build-job-123", size_in_bytes: 400, expired: false, created_at: "2026-11-09T00:00:00Z", digest: `sha256:${"b".repeat(64)}` },
    ] });
    throw new Error(`Unexpected mocked URL: ${url}`);
  };
  return { calls, fetchImpl };
}

describe("GitHub Actions builder client", () => {
  it("defaults off and validates enabled configuration", () => {
    assert.deepEqual(resolveGitHubActionsConfig({}), { enabled: false, valid: true, errors: [] });
    const enabled = resolveGitHubActionsConfig({
      ONEVUE_ACTIONS_ENABLED: "true", ONEVUE_GITHUB_APP_ID: "12345", ONEVUE_GITHUB_APP_INSTALLATION_ID: "98765",
      ONEVUE_GITHUB_APP_PRIVATE_KEY: pem, ONEVUE_BUILDER_REPOSITORY_OWNER: config.builderOwner,
      ONEVUE_BUILDER_REPOSITORY_NAME: config.builderRepository, ONEVUE_BUILDER_WORKFLOW_PATH: config.workflowPath,
      ONEVUE_BUILDER_WORKFLOW_REF: "main",
    });
    assert.equal(enabled.valid, true);
    assert.equal(resolveGitHubActionsConfig({ ONEVUE_ACTIONS_ENABLED: "true" }).valid, false);
  });

  it("verifies a public source before scoped App authentication and dispatch", async () => {
    const mock = apiFetch();
    const logs = [];
    const client = new GitHubActionsClient({ config, fetchImpl: mock.fetchImpl, resolvePublicSource: async () => ({ success: true }), logger: (event, fields) => logs.push({ event, fields }) });
    const result = await client.dispatchTemplateBuild(input);
    assert.equal(result.state, "accepted");
    assert.equal(result.runId, 456);
    const dispatch = mock.calls.find((call) => call.url.endsWith("/dispatches"));
    assert.ok(dispatch);
    assert.deepEqual(JSON.parse(dispatch.options.body), {
      ref: "main", return_run_details: true, inputs: {
        job_id: input.jobId, submission_id: input.submissionId, template_id: input.templateId, attempt_id: input.attemptId,
        source_owner: input.sourceOwner, source_repository: input.sourceRepository,
        source_commit_sha: input.sourceCommitSha, framework: input.framework,
      },
    });
    assert.equal(JSON.stringify(logs).includes("x".repeat(30)), false);
    const verified = await client.verifyWorkflowRun(456, input, 1);
    assert.equal(verified.status, "success");
    assert.equal(verified.sourceCommitSha, input.sourceCommitSha);
    const artifacts = await client.listWorkflowArtifacts(456);
    assert.equal(artifacts[0].id, 9);
    assert.equal(artifacts[0].digest, `sha256:${"b".repeat(64)}`);
  });

  it("rejects unsafe source, run title overflow, and a mismatched run", async () => {
    const mock = apiFetch();
    const noSourceClient = new GitHubActionsClient({ config, fetchImpl: mock.fetchImpl, resolvePublicSource: async () => ({ success: false, code: "PRIVATE_REPOSITORY_NOT_SUPPORTED" }) });
    assert.equal((await noSourceClient.dispatchTemplateBuild(input)).code, "PRIVATE_REPOSITORY_NOT_SUPPORTED");
    const tooLong = { ...input, templateId: "t".repeat(64), sourceRepository: "r".repeat(100) };
    assert.equal((await new GitHubActionsClient({ config, fetchImpl: mock.fetchImpl, resolvePublicSource: async () => ({ success: true }) }).dispatchTemplateBuild(tooLong)).code, "INVALID_INPUT");
    const wrongRunFetch = async (url, options) => {
      if (String(url).endsWith("/actions/runs/456")) return response({ id: 456, workflow_id: 77, display_title: "wrong" });
      return mock.fetchImpl(url, options);
    };
    const client = new GitHubActionsClient({ config, fetchImpl: wrongRunFetch });
    await assert.rejects(client.verifyWorkflowRun(456, input), { code: "RUN_PROVENANCE_MISMATCH" });
  });

  it("marks an uncertain dispatch as ambiguous instead of retrying", async () => {
    const mock = apiFetch();
    let dispatches = 0;
    const fetchImpl = async (url, options) => {
      if (String(url).endsWith("/dispatches")) { dispatches += 1; throw new Error("connection dropped"); }
      return mock.fetchImpl(url, options);
    };
    const client = new GitHubActionsClient({ config, fetchImpl, resolvePublicSource: async () => ({ success: true }) });
    const result = await client.dispatchTemplateBuild(input);
    assert.equal(result.state, "ambiguous");
    assert.equal(dispatches, 1);
  });
});
