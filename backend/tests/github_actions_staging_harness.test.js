/* eslint-disable @typescript-eslint/no-require-imports */
const { describe, it, beforeEach, afterEach } = require("node:test");
const assert = require("node:assert/strict");
const Module = require("node:module");
const fs = require("node:fs");
const path = require("node:path");
const { generateKeyPairSync, randomUUID } = require("node:crypto");

let ts;
try { ts = require("typescript"); }
catch { ts = require(path.resolve(__dirname, "../node_modules/typescript")); }
if (!require.extensions[".ts"]) require.extensions[".ts"] = (module, filename) => {
  const compiled = ts.transpileModule(fs.readFileSync(filename, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, esModuleInterop: true },
  });
  module._compile(compiled.outputText, filename);
};

let mockAuth = { user: { _id: "admin-test", role: "admin" } };
const originalResolve = Module._resolveFilename;
Module._resolveFilename = function (request) {
  if (request === "next/server") return "mock_staging_next_server";
  if (request.endsWith("/admin-auth") || request.endsWith("/admin-auth.ts")) return "mock_staging_admin_auth";
  return originalResolve.apply(this, arguments);
};
require.cache.mock_staging_next_server = {
  id: "mock_staging_next_server", filename: "mock_staging_next_server", loaded: true,
  exports: { NextResponse: { json: (body, init) => new Response(JSON.stringify(body), init) } },
};
require.cache.mock_staging_admin_auth = {
  id: "mock_staging_admin_auth", filename: "mock_staging_admin_auth", loaded: true,
  exports: { verifyAdminAuth: async () => mockAuth },
};
const dispatchRoute = require("../app/api/admin/templates/staging/dispatch/route.ts");
const statusRoute = require("../app/api/admin/templates/staging/status/route.ts");
const { buildRunCorrelationTitle } = require("../lib/github-actions-client.ts");
Module._resolveFilename = originalResolve;

const { privateKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
const testPrivateKey = privateKey.export({ type: "pkcs8", format: "pem" }).toString();
const testSha = "a".repeat(40);
const originalFetch = globalThis.fetch;
const envKeys = [
  "NODE_ENV", "ONEVUE_ACTIONS_ENABLED", "ONEVUE_ACTIONS_STAGING_HARNESS_ENABLED",
  "ONEVUE_BUILDER_REPOSITORY_OWNER", "ONEVUE_BUILDER_REPOSITORY_NAME",
  "ONEVUE_BUILDER_WORKFLOW_PATH", "ONEVUE_BUILDER_WORKFLOW_REF",
  "ONEVUE_GITHUB_APP_ID", "ONEVUE_GITHUB_APP_INSTALLATION_ID",
  "ONEVUE_GITHUB_APP_PRIVATE_KEY", "ONEVUE_ACTIONS_API_TIMEOUT_MS",
];
const originalEnv = Object.fromEntries(envKeys.map((key) => [key, process.env[key]]));
let behavior;

function jsonResponse(body, status = 200, headers = {}) {
  return new Response(JSON.stringify(body), { status, headers });
}

function currentRun() {
  const inputs = behavior.dispatchInputs;
  const input = {
    jobId: inputs.job_id,
    submissionId: inputs.submission_id,
    templateId: inputs.template_id,
    attemptId: inputs.attempt_id,
    sourceOwner: inputs.source_owner,
    sourceRepository: inputs.source_repository,
    sourceCommitSha: inputs.source_commit_sha,
    framework: inputs.framework,
  };
  return {
    id: 5501,
    workflow_id: 77,
    event: "workflow_dispatch",
    path: ".github/workflows/build-template.yml@main",
    head_branch: "main",
    repository: { full_name: "builder-owner/private-builder" },
    display_title: buildRunCorrelationTitle(input),
    run_attempt: 1,
    status: behavior.runStatus || "queued",
    conclusion: behavior.conclusion ?? null,
    ...(behavior.runOverride || {}),
  };
}

function installFetchMock() {
  globalThis.fetch = async (url, options = {}) => {
    const address = String(url);
    if (address === "https://api.github.com/repos/source-owner/portfolio") {
      assert.equal(options.headers?.Authorization, undefined, "source metadata checks must remain anonymous");
      if (behavior.visibility === "private") return jsonResponse({ private: true });
      if (behavior.visibility === "unknown") return jsonResponse({});
      if (behavior.visibility === "missing") return jsonResponse({}, 404);
      return jsonResponse({ private: false });
    }
    if (address === `https://api.github.com/repos/source-owner/portfolio/commits/${testSha}`) {
      assert.equal(options.headers?.Authorization, undefined, "source commit checks must remain anonymous");
      if (behavior.commitMissing) return jsonResponse({ message: "not found" }, 404);
      return jsonResponse({ sha: behavior.returnWrongSha ? "b".repeat(40) : testSha });
    }
    if (address.includes("/app/installations/")) {
      if (behavior.installation === "unauthorized") return jsonResponse({}, 401);
      if (behavior.installation === "forbidden") return jsonResponse({}, 403);
      if (behavior.installation === "rate_limited") return jsonResponse({}, 429, { "retry-after": "30" });
      if (behavior.installation === "malformed") return new Response("not-json", { status: 200 });
      return jsonResponse({ token: "mock-installation-token-not-a-secret", expires_at: new Date(Date.now() + 60 * 60_000).toISOString() });
    }
    if (address === "https://api.github.com/repos/builder-owner/private-builder") {
      return jsonResponse({ private: true, name: "private-builder", owner: { login: "builder-owner" } });
    }
    if (address.includes("/actions/workflows/")) {
      if (address.endsWith("/dispatches")) {
        if (behavior.dispatch === "timeout") throw new DOMException("aborted", "AbortError");
        if (behavior.dispatch === "rate_limited") return jsonResponse({}, 429, { "retry-after": "30" });
        if (behavior.dispatch === "malformed") return new Response("not-json", { status: 200 });
        if (behavior.dispatch === "no_run_id") return new Response(null, { status: 204 });
        behavior.dispatchInputs = JSON.parse(options.body).inputs;
        return jsonResponse({ workflow_run_id: 5501, run_url: "https://api.github.com/repos/builder-owner/private-builder/actions/runs/5501" });
      }
      if (behavior.workflowMissing) return jsonResponse({}, 404);
      return jsonResponse({ id: 77, path: ".github/workflows/build-template.yml", state: "active" });
    }
    if (address.endsWith("/actions/runs/5501")) return jsonResponse(currentRun());
    if (address.endsWith("/actions/runs/5501/artifacts?per_page=100")) {
      if (behavior.artifactMissing) return jsonResponse({ artifacts: [] });
      return jsonResponse({ artifacts: [{
        id: 991,
        name: `onevue-build-${behavior.dispatchInputs.job_id}`,
        size_in_bytes: 128,
        expired: false,
        created_at: "2026-11-09T00:00:00Z",
        digest: `sha256:${"c".repeat(64)}`,
      }] });
    }
    throw new Error(`Unexpected mocked GitHub request: ${address}`);
  };
}

function configureHarness(enabled = true) {
  process.env.NODE_ENV = "test";
  process.env.ONEVUE_ACTIONS_STAGING_HARNESS_ENABLED = enabled ? "true" : "false";
  process.env.ONEVUE_ACTIONS_ENABLED = "true";
  process.env.ONEVUE_BUILDER_REPOSITORY_OWNER = "builder-owner";
  process.env.ONEVUE_BUILDER_REPOSITORY_NAME = "private-builder";
  process.env.ONEVUE_BUILDER_WORKFLOW_PATH = ".github/workflows/build-template.yml";
  process.env.ONEVUE_BUILDER_WORKFLOW_REF = "main";
  process.env.ONEVUE_GITHUB_APP_ID = "12345";
  process.env.ONEVUE_GITHUB_APP_INSTALLATION_ID = "67890";
  process.env.ONEVUE_GITHUB_APP_PRIVATE_KEY = testPrivateKey;
  process.env.ONEVUE_ACTIONS_API_TIMEOUT_MS = "1500";
}

function validBody(overrides = {}) {
  return {
    repositoryUrl: "https://github.com/source-owner/portfolio",
    sourceCommitSha: testSha,
    framework: "react-vite",
    ...overrides,
  };
}

function makeRequest(url, method, body) {
  return new Request(url, {
    method,
    headers: body === undefined ? {} : { "content-type": "application/json" },
    body: body === undefined ? undefined : typeof body === "string" ? body : JSON.stringify(body),
  });
}

async function post(body = validBody()) {
  return dispatchRoute.POST(makeRequest("http://localhost/api/admin/templates/staging/dispatch", "POST", body));
}

async function responseJson(response) { return response.json(); }

function setup() {
  behavior = {};
  freshAdmin();
  configureHarness();
  installFetchMock();
}

function freshAdmin(role = "admin") {
  mockAuth = { user: { _id: `admin-${randomUUID()}`, role } };
}

function restoreEnv() {
  for (const key of envKeys) {
    if (originalEnv[key] === undefined) delete process.env[key];
    else process.env[key] = originalEnv[key];
  }
}

beforeEach(setup);
afterEach(() => {
  globalThis.fetch = originalFetch;
  restoreEnv();
});

describe("admin-only staging dispatch harness", () => {
  it("rejects unauthenticated, non-admin, disabled, and production requests", async () => {
    mockAuth = { error: "unauthenticated", status: 401 };
    assert.equal((await post()).status, 401);
    mockAuth = { user: { _id: "student", role: "user" } };
    assert.equal((await post()).status, 403);
    mockAuth = { user: { _id: "admin-disabled", role: "admin" } };
    process.env.ONEVUE_ACTIONS_STAGING_HARNESS_ENABLED = "false";
    assert.equal((await post()).status, 404);
    process.env.ONEVUE_ACTIONS_STAGING_HARNESS_ENABLED = "true";
    process.env.NODE_ENV = "production";
    assert.equal((await post()).status, 404);
    process.env.NODE_ENV = "test";
    process.env.ONEVUE_ACTIONS_ENABLED = "false";
    mockAuth = { user: { _id: "actions-disabled", role: "admin" } };
    const providerDisabled = await post();
    assert.equal(providerDisabled.status, 503);
    assert.equal((await responseJson(providerDisabled)).code, "DISABLED");
  });

  it("rejects malformed, oversized, extra-field, and invalid source requests", async () => {
    freshAdmin();
    const wrongContentType = await dispatchRoute.POST(new Request("http://localhost/api/admin/templates/staging/dispatch", {
      method: "POST", headers: { "content-type": "application/jsonp" }, body: JSON.stringify(validBody()),
    }));
    assert.equal(wrongContentType.status, 415);
    freshAdmin();
    assert.equal((await post("{" )).status, 400);
    freshAdmin();
    assert.equal((await post("x".repeat(5000))).status, 413);
    freshAdmin();
    assert.equal((await post({ ...validBody(), command: "npm run arbitrary" })).status, 400);
    freshAdmin();
    assert.equal((await post(validBody({ repositoryUrl: "https://github.com/source-owner/portfolio/tree/main" }))).status, 400);
    freshAdmin();
    assert.equal((await post(validBody({ sourceCommitSha: "abc123" }))).status, 400);
    freshAdmin();
    assert.equal((await post(validBody({ framework: "unsupported" }))).status, 400);
    freshAdmin();
    assert.equal((await post({ repositoryUrl: validBody().repositoryUrl })).status, 400);
  });

  it("rejects private, unknown, inaccessible, and mismatched source commits before dispatch", async () => {
    behavior.visibility = "private";
    assert.equal((await post()).status, 422);
    freshAdmin();
    behavior.visibility = "unknown";
    assert.equal((await post()).status, 422);
    freshAdmin();
    behavior.visibility = "missing";
    assert.equal((await post()).status, 422);
    freshAdmin();
    behavior.visibility = undefined;
    behavior.returnWrongSha = true;
    assert.equal((await post()).status, 422);
    assert.equal(behavior.dispatchInputs, undefined);
  });

  it("dispatches only the configured workflow and returns a verified queued run", async () => {
    const response = await post();
    const body = await responseJson(response);
    assert.equal(response.status, 202);
    assert.equal(body.state, "QUEUED");
    assert.match(body.stagingId, /^stg_[a-f0-9]{32}$/);
    assert.equal(body.runId, 5501);
    assert.equal(body.workflow.repository, "builder-owner/private-builder");
    assert.equal(body.workflow.ref, "main");
    assert.equal(body.workflow.event, "workflow_dispatch");
    assert.equal(body.source.sourceCommitSha, testSha);
    assert.match(body.statusUrl, /^\/api\/admin\/templates\/staging\/status\?/);
    assert.equal(behavior.dispatchInputs.source_commit_sha, testSha);
    assert.equal(behavior.dispatchInputs.framework, "react-vite");
    assert.equal(Object.keys(behavior.dispatchInputs).length, 8);
  });

  it("does not invent a run ID when GitHub accepts dispatch without returning run details", async () => {
    behavior.dispatch = "no_run_id";
    const response = await post();
    const body = await responseJson(response);
    assert.equal(response.status, 202);
    assert.equal(body.state, "DISPATCHED");
    assert.equal(body.runId, undefined);
    assert.equal(body.statusUrl, null);
  });

  it("polls queued, running, successful, failed, and cancelled runs", async () => {
    const dispatch = await responseJson(await post());
    const url = new URL(dispatch.statusUrl, "http://localhost");
    behavior.runStatus = "queued";
    assert.equal((await statusRoute.GET(new Request(url))).status, 202);
    behavior.runStatus = "in_progress";
    assert.equal((await statusRoute.GET(new Request(url))).status, 202);
    behavior.runStatus = "completed";
    behavior.conclusion = "success";
    const completed = await statusRoute.GET(new Request(url));
    assert.equal(completed.status, 200);
    const completedBody = await responseJson(completed);
    assert.equal(completedBody.state, "COMPLETED");
    assert.equal(completedBody.artifacts[0].id, 991);
    behavior.conclusion = "failure";
    assert.equal((await responseJson(await statusRoute.GET(new Request(url)))).state, "FAILED");
    behavior.conclusion = "cancelled";
    assert.equal((await responseJson(await statusRoute.GET(new Request(url)))).state, "CANCELLED");
  });

  it("fails verification for wrong workflow, source correlation, attempt, and missing artifact", async () => {
    const dispatch = await responseJson(await post());
    const url = new URL(dispatch.statusUrl, "http://localhost");
    behavior.runStatus = "completed";
    behavior.conclusion = "success";
    behavior.runOverride = { workflow_id: 999 };
    assert.equal((await statusRoute.GET(new Request(url))).status, 502);
    behavior.runOverride = { display_title: "wrong source sha" };
    assert.equal((await statusRoute.GET(new Request(url))).status, 502);
    behavior.runOverride = undefined;
    const expectedTitle = currentRun().display_title;
    behavior.runOverride = {
      display_title: expectedTitle.replace(behavior.dispatchInputs.attempt_id, `a_${"0".repeat(32)}`),
    };
    assert.equal((await statusRoute.GET(new Request(url))).status, 502);
    behavior.runOverride = undefined;
    behavior.artifactMissing = true;
    const missingArtifact = await statusRoute.GET(new Request(url));
    assert.equal(missingArtifact.status, 502);
    assert.equal((await responseJson(missingArtifact)).code, "EXPECTED_ARTIFACT_MISSING");
  });

  it("maps invalid credentials, missing permissions, workflow absence, rate limits, timeout, and malformed API data safely", async () => {
    process.env.ONEVUE_GITHUB_APP_PRIVATE_KEY = "invalid-test-key";
    const invalidConfig = await post();
    assert.equal(invalidConfig.status, 503);
    assert.equal((await responseJson(invalidConfig)).code, "CONFIGURATION_INVALID");
    freshAdmin();
    process.env.ONEVUE_GITHUB_APP_PRIVATE_KEY = testPrivateKey;
    behavior.installation = "unauthorized";
    assert.equal((await responseJson(await post())).code, "GITHUB_UNAUTHORIZED");
    freshAdmin();
    behavior.installation = "forbidden";
    assert.equal((await responseJson(await post())).code, "GITHUB_FORBIDDEN");
    freshAdmin();
    behavior.installation = undefined;
    behavior.workflowMissing = true;
    assert.equal((await responseJson(await post())).code, "GITHUB_NOT_FOUND");
    freshAdmin();
    behavior.workflowMissing = false;
    behavior.installation = "rate_limited";
    assert.equal((await post()).status, 429);
    freshAdmin();
    behavior.installation = undefined;
    behavior.dispatch = "timeout";
    const ambiguous = await post();
    assert.equal(ambiguous.status, 502);
    assert.equal((await responseJson(ambiguous)).state, "DISPATCH_AMBIGUOUS");
    freshAdmin();
    behavior.dispatch = "malformed";
    const malformedDispatch = await post();
    assert.equal(malformedDispatch.status, 502);
    assert.equal((await responseJson(malformedDispatch)).state, "DISPATCH_AMBIGUOUS");
    freshAdmin();
    behavior.dispatch = undefined;
    behavior.installation = "malformed";
    assert.equal((await responseJson(await post())).code, "GITHUB_MALFORMED_RESPONSE");
  });

  it("rejects malformed status queries and enforces the per-admin dispatch rate limit", async () => {
    assert.equal((await statusRoute.GET(new Request("http://localhost/api/admin/templates/staging/status?runId=1"))).status, 400);
    const auth = mockAuth;
    for (let index = 0; index < 3; index += 1) await post("{");
    mockAuth = auth;
    assert.equal((await post("{")).status, 429);
  });
});
