const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const Module = require("node:module");
const ts = require("typescript");
if (!require.extensions[".ts"]) require.extensions[".ts"] = (mod, filename) => mod._compile(ts.transpileModule(fs.readFileSync(filename, "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true } }).outputText, filename);

const root = path.resolve(__dirname, "..");
const state = { auth: { user: { _id: "owner-a" } }, updated: null, config: { selectedTemplateId: "tpl-devportfolio", selectedTemplateVersion: "1.0.0", updatedAt: new Date("2026-01-01T00:00:00.000Z"), customization: {} } };
const auth = { verifyAuth: async () => state.auth };
const websiteConfig = {
  findOne: async () => state.config,
  findOneAndUpdate: async (filter, update) => { state.updated = { filter, update }; return { customization: { editorOverrides: update.$set["customization.editorOverrides"] }, updatedAt: new Date("2026-01-02T00:00:00.000Z") }; },
};
const originalLoad = Module._load;
Module._load = function (request, parent, isMain) {
  if (request.endsWith("/lib/auth")) return auth;
  if (request.endsWith("/lib/db")) return async () => {};
  if (request.endsWith("/models/UserWebsiteConfig")) return { __esModule: true, default: websiteConfig };
  if (request.endsWith("/lib/template-registry-extension")) return { validateEligibleTemplateSelection: async (id, version) => ({ valid: true, resolvedVersion: version }) };
  if (request.endsWith("/lib/storage/asset-service")) return { getOwnedAsset: async () => null };
  if (request.endsWith("/lib/public-profile-dto")) return { PUBLIC_PROFILE_SCHEMA_VERSION: "1.0.0" };
  return originalLoad.call(this, request, parent, isMain);
};
const route = require(path.join(root, "app/api/student/website/customization/route.ts"));
Module._load = originalLoad;

const call = (body) => route.PUT(new Request("http://localhost/api/student/website/customization", { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }));

test("customization save rejects unauthenticated callers", async () => {
  state.auth = { error: "Authentication required", status: 401 };
  const response = await call({ updatedAt: "2026-01-01T00:00:00.000Z", overrides: {} });
  assert.equal(response.status, 401);
  state.auth = { user: { _id: "owner-a" } };
});

test("customization save rejects unapproved properties before persistence", async () => {
  state.updated = null;
  const response = await call({ updatedAt: "2026-01-01T00:00:00.000Z", overrides: { html: "<script>" } });
  assert.equal(response.status, 400);
  assert.equal(state.updated, null);
});

test("owner save persists only manifest validated overrides with an optimistic update predicate", async () => {
  state.updated = null;
  const response = await call({ updatedAt: "2026-01-01T00:00:00.000Z", overrides: { text: { "hero-name": "Ada" } } });
  const body = await response.json();
  assert.equal(response.status, 200);
  assert.equal(body.overrides.text["hero-name"], "Ada");
  assert.equal(state.updated.filter.userId, "owner-a");
  assert.equal(state.updated.filter.selectedTemplateVersion, "1.0.0");
});
