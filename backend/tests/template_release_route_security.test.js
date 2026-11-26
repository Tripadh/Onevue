const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const Module = require("node:module");
const ts = require("typescript");

if (!require.extensions[".ts"]) require.extensions[".ts"] = (module, filename) => {
  const compiled = ts.transpileModule(fs.readFileSync(filename, "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, esModuleInterop: true } });
  module._compile(compiled.outputText, filename);
};

const authState = { mode: "anonymous" };
const calls = { release: 0, releaseInput: null };
const originalResolve = Module._resolveFilename;
Module._resolveFilename = function (request, ...rest) {
  if (request === "next/server") return "mock_release_next_server";
  if (/lib\/admin-auth(?:\.ts)?$/.test(request)) return "mock_release_admin_auth";
  if (/lib\/rate-limiter(?:\.ts)?$/.test(request)) return "mock_release_rate_limit";
  if (/lib\/cors(?:\.ts)?$/.test(request)) return "mock_release_cors";
  if (/lib\/template-release(?:\.ts)?$/.test(request)) return "mock_release_service";
  return originalResolve.call(this, request, ...rest);
};

require.cache.mock_release_next_server = { id: "mock_release_next_server", filename: "mock_release_next_server", loaded: true, exports: {
  NextResponse: class extends Response { static json(body, init) { return new this(JSON.stringify(body), { status: init?.status || 200, headers: init?.headers }); } },
} };
require.cache.mock_release_admin_auth = { id: "mock_release_admin_auth", filename: "mock_release_admin_auth", loaded: true, exports: {
  async verifyAdminAuth() {
    if (authState.mode === "anonymous") return { error: "Admin authorization token required.", status: 401 };
    return { user: { _id: "admin-1", role: authState.mode } };
  },
} };
require.cache.mock_release_rate_limit = { id: "mock_release_rate_limit", filename: "mock_release_rate_limit", loaded: true, exports: { checkRateLimit: () => ({ success: true, resetInSeconds: 0 }) } };
require.cache.mock_release_cors = { id: "mock_release_cors", filename: "mock_release_cors", loaded: true, exports: {
  applyCorsHeaders: (response) => response,
  preflightResponse: () => new Response(null, { status: 204 }),
} };
require.cache.mock_release_service = { id: "mock_release_service", filename: "mock_release_service", loaded: true, exports: {
  async releaseIntegratedTemplateArtifact(input) {
    calls.release += 1;
    calls.releaseInput = input;
    return { success: true, status: "BUILT", templateId: input.templateId, templateVersion: input.templateVersion, manifestSha256: "b".repeat(64) };
  },
} };

const route = require(path.resolve(__dirname, "../app/api/admin/templates/release/route.ts"));
const { AdapterRegistry } = require(path.resolve(__dirname, "../lib/template-pipeline/registry.ts"));

before(() => { calls.release = 0; calls.releaseInput = null; });
after(() => { Module._resolveFilename = originalResolve; });

function releaseRequest(body) {
  return new Request("http://onevue/api/admin/templates/release", {
    method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body),
  });
}

test("cold release route load registers all three adapters and removes GET inspection", () => {
  assert.deepEqual(
    ["tpl-devportfolio", "tpl-mayank-vite", "tpl-ryan-modular"].map((id) => AdapterRegistry.has(id)),
    [true, true, true]
  );
  assert.equal(route.GET, undefined);
});

test("release requires an admin session and admin role", async () => {
  authState.mode = "anonymous";
  const anonymous = await route.POST(releaseRequest({ templateId: "tpl-devportfolio", templateVersion: "1.0.0", explicitConfirmation: true }));
  assert.equal(anonymous.status, 401);
  authState.mode = "moderator";
  const moderator = await route.POST(releaseRequest({ templateId: "tpl-devportfolio", templateVersion: "1.0.0", explicitConfirmation: true }));
  assert.equal(moderator.status, 403);
  assert.equal(calls.release, 0);
});

test("release route rejects arbitrary fields before invoking the build workflow", async () => {
  authState.mode = "admin";
  const response = await route.POST(releaseRequest({ templateId: "tpl-devportfolio", templateVersion: "1.0.0", explicitConfirmation: true, sourceSnapshotSha256: "a".repeat(64), buildScript: "npm run malicious" }));
  assert.equal(response.status, 400);
  assert.equal(calls.release, 0);
});

test("admin can request a pinned exact version release with the three-field schema", async () => {
  authState.mode = "admin";
  const response = await route.POST(releaseRequest({ templateId: "tpl-devportfolio", templateVersion: "1.0.0", explicitConfirmation: true }));
  assert.equal(response.status, 201);
  assert.deepEqual(calls.releaseInput, { templateId: "tpl-devportfolio", templateVersion: "1.0.0", explicitConfirmation: true });
});
