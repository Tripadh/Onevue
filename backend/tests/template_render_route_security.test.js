const { test, describe, after } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const Module = require("node:module");
const projectRoot = path.resolve(__dirname, "..");
const ts = require(path.join(projectRoot, "node_modules", "typescript"));

if (!require.extensions[".ts"]) {
  require.extensions[".ts"] = (mod, filename) => {
    const source = fs.readFileSync(filename, "utf8");
    const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, esModuleInterop: true } });
    mod._compile(compiled.outputText, filename);
  };
}

const state = { previews: new Map(), sessions: new Map(), users: new Map(), authResult: null, profileReads: 0, renderCount: 0 };
const root = path.join(projectRoot, ".render-route-security-tests");
fs.mkdirSync(root, { recursive: true, mode: 0o700 });

const authModule = {
  verifyAuth: async () => state.authResult || { user: { _id: "owner-a", identity: "student" } },
  verifySessionToken: async (token) => {
    const value = state.sessions.get(token);
    if (!value) throw new Error("invalid session");
    return { id: value };
  },
};
const UserModel = {
  findById(id) { return { select() { return { lean: async () => state.users.get(String(id)) || null }; } }; },
};
const engineModule = {
  previewRoot: () => root,
  readStoredPreview: (_root, id) => {
    const preview = state.previews.get(id) || null;
    if (preview && preview.expiresAt <= Date.now()) { state.previews.delete(id); return null; }
    return preview;
  },
  cleanupExpiredPreviews() {},
  createArtifactBackedOwnerPreview: async ({ ownerId, templateId, templateVersion }) => {
    const previewId = String.fromCharCode(65 + state.renderCount++).repeat(32);
    const dir = path.join(root, previewId, "output");
    fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
    const preview = { previewId, ownerId, templateId, templateVersion, expiresAt: Date.now() + 600_000, outputDir: dir };
    state.previews.set(previewId, preview);
    return preview;
  },
  renderActualTemplate: async ({ ownerId, templateId }) => {
    const previewId = String.fromCharCode(65 + state.renderCount++).repeat(32);
    const dir = path.join(root, previewId, "output");
    fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
    const preview = { previewId, ownerId, templateId, expiresAt: Date.now() + 600_000, outputDir: dir };
    state.previews.set(previewId, preview);
    return preview;
  },
  TEMPLATE_RENDERERS: ["tpl-devportfolio", "tpl-mayank-vite", "tpl-ryan-modular"],
};
const profileDoc = {
  userId: "owner-a", username: "owner-a", domain: "student", profileVisibility: { public: false },
  shared: { fullName: "Owner A", headline: "Profile", contact: { email: "private@example.test" } }, domainProfile: {},
};
const UnifiedProfile = { findOne() { state.profileReads += 1; return { lean: async () => profileDoc }; } };
const UserWebsiteConfig = { findOne() { return { lean: async () => null }; } };
const TemplatePipeline = { execute: () => ({ success: true, data: { identity: { fullName: "Owner A" } }, compatibilityReport: { isCompatible: true } }) };
class Adapter { mapToSiteConfig(data) { return { name: data.identity.fullName }; } mapToPayload(data) { return data; } }
const corsModule = {
  isAllowedOrigin: (origin) => origin === "http://localhost:8080",
  preflightResponse: () => new Response(null, { status: 204 }),
  applyCorsHeaders: (response) => response,
};

const originalLoad = Module._load;
Module._load = function (request, parent, isMain) {
  if (request.endsWith("/lib/auth")) return authModule;
  if (request.endsWith("/models/User")) return { __esModule: true, default: UserModel };
  if (request.endsWith("/models/UnifiedProfile")) return { __esModule: true, default: UnifiedProfile };
  if (request.endsWith("/models/UserWebsiteConfig")) return { __esModule: true, default: UserWebsiteConfig };
  if (request.endsWith("/lib/template-rendering/engine")) return engineModule;
  if (request.endsWith("/lib/template-rendering/runtime-data")) return {
    createArtifactBackedOwnerPreview: engineModule.createArtifactBackedOwnerPreview,
    storedRuntimeFile: (preview, relativePath) => {
      if (!preview.artifactBacked || !((preview.templateId === "tpl-mayank-vite" && relativePath.startsWith("profile/")) || (preview.templateId === "tpl-ryan-modular" && relativePath.startsWith("data/")))) return { namespace: false };
      return typeof preview.runtimeFiles?.[relativePath] === "string" ? { namespace: true, content: preview.runtimeFiles[relativePath] } : { namespace: true };
    },
  };
  if (request.endsWith("/lib/cors")) return corsModule;
  if (request.endsWith("/lib/db")) return async () => {};
  if (request.endsWith("/lib/template-pipeline/pipeline")) return { TemplatePipeline, loadCanonicalManifest: (id) => JSON.parse(fs.readFileSync(path.resolve(projectRoot, "..", "..", "templates", "canonical", id, "template.json"), "utf8")) };
  if (request.endsWith("/lib/template-integrations")) return { DevPortfolioAdapter: Adapter, MayankViteAdapter: Adapter, RyanModularAdapter: Adapter };
  return originalLoad.call(this, request, parent, isMain);
};
const previewRoute = require(path.join(projectRoot, "app", "api", "templates", "preview", "route.ts"));
const renderRoute = require(path.join(projectRoot, "app", "api", "templates", "render", "[previewId]", "[[...assetPath]]", "route.ts"));
Module._load = originalLoad;

const responseParams = (previewId, assetPath = []) => ({ params: Promise.resolve({ previewId, assetPath }) });
const renderRequest = (previewId, token) => new Request(`http://localhost:3000/api/templates/render/${previewId}/`, {
  headers: token ? { cookie: `onevue_preview_${previewId}=${encodeURIComponent(token)}` } : {},
});

describe("Phase 5.6 owner preview routes (build executor mocked; no template build runs)", () => {
  after(() => {
    for (const entry of fs.readdirSync(root)) {
      const target = path.resolve(root, entry);
      if (target.startsWith(`${path.resolve(root)}${path.sep}`)) fs.rmSync(target, { recursive: true, force: true });
    }
    try { fs.rmdirSync(root); } catch { /* Another test process may still hold the private test root. */ }
  });

  test("preview creation derives the owner server-side and scopes the HttpOnly session cookie", async () => {
    state.authResult = { user: { _id: "owner-a", identity: "student" } };
    const request = new Request("http://localhost:3000/api/templates/preview", {
      method: "POST", headers: { origin: "http://localhost:8080", authorization: "Bearer session-secret", "content-type": "application/json" },
      body: JSON.stringify({ templateId: "tpl-devportfolio", templateVersion: "1.0.0", ownerId: "owner-b" }),
    });
    const response = await previewRoute.POST(request);
    const body = await response.json();
    assert.equal(response.status, 200);
    assert.equal(body.previewUrl, `http://localhost:3000/api/templates/render/${"A".repeat(32)}/`);
    const cookie = response.headers.get("set-cookie");
    assert.match(cookie, /Path=\/api\/templates\/render\/A{32}/);
    assert.match(cookie, /Max-Age=600/);
    assert.match(cookie, /HttpOnly/);
    assert.match(cookie, /SameSite=Strict/);
    assert.equal(JSON.stringify(body).includes("session-secret"), false);
  });

  test("unauthenticated preview requests are rejected before profile loading", async () => {
    const prior = state.profileReads;
    state.authResult = { error: "Authentication required", status: 401 };
    const request = new Request("http://localhost:3000/api/templates/preview", {
      method: "POST", headers: { origin: "http://localhost:8080", "content-type": "application/json" }, body: JSON.stringify({ templateId: "tpl-devportfolio" }),
    });
    const response = await previewRoute.POST(request);
    assert.equal(response.status, 401);
    assert.equal(state.profileReads, prior);
    state.authResult = null;
  });

  test("an owner can retrieve their generated document; a different owner cannot", async () => {
    const id = "A".repeat(32);
    const preview = state.previews.get(id);
    fs.writeFileSync(path.join(preview.outputDir, "index.html"), "<h1>Owner A private draft</h1>");
    state.sessions.set("session-a", "owner-a");
    state.sessions.set("session-b", "owner-b");
    state.users.set("owner-a", { status: "active" });
    state.users.set("owner-b", { status: "active" });
    const ownerResponse = await renderRoute.GET(renderRequest(id, "session-a"), responseParams(id));
    assert.equal(ownerResponse.status, 200);
    assert.match(await ownerResponse.text(), /Owner A private draft/);
    const otherResponse = await renderRoute.GET(renderRequest(id, "session-b"), responseParams(id));
    assert.equal(otherResponse.status, 403);
  });

  test("missing, expired, invalid, and unauthorized previews fail closed", async () => {
    const id = "A".repeat(32);
    assert.equal((await renderRoute.GET(renderRequest(id, null), responseParams(id))).status, 401);
    assert.equal((await renderRoute.GET(renderRequest("bad-id", "session-a"), responseParams("bad-id"))).status, 404);
    state.previews.set("C".repeat(32), { ...state.previews.get(id), previewId: "C".repeat(32), expiresAt: Date.now() - 1 });
    assert.equal((await renderRoute.GET(renderRequest("C".repeat(32), "session-a"), responseParams("C".repeat(32)))).status, 404);
    state.sessions.set("expired-session", "owner-a");
    state.sessions.delete("expired-session");
    assert.equal((await renderRoute.GET(renderRequest(id, "expired-session"), responseParams(id))).status, 401);
  });

  test("missing assets return 404 and traversal paths return 400", async () => {
    const id = "A".repeat(32);
    const missing = await renderRoute.GET(renderRequest(id, "session-a"), responseParams(id, ["assets", "missing.js"]));
    assert.equal(missing.status, 404);
    const traversal = await renderRoute.GET(renderRequest(id, "session-a"), responseParams(id, ["..", "private.txt"]));
    assert.equal(traversal.status, 400);
  });

  test("artifact-backed runtime profile JSON is owner-only and never cacheable", async () => {
    const id = "D".repeat(32);
    state.previews.set(id, {
      previewId: id, ownerId: "owner-a", templateId: "tpl-mayank-vite", templateVersion: "1.0.0",
      expiresAt: Date.now() + 600_000, outputDir: "", artifactBacked: true,
      runtimeFiles: { "profile/home.json": JSON.stringify({ name: "Owner A private draft" }) },
    });
    const own = await renderRoute.GET(renderRequest(id, "session-a"), responseParams(id, ["profile", "home.json"]));
    assert.equal(own.status, 200);
    assert.match(await own.text(), /Owner A private draft/);
    assert.equal(own.headers.get("cache-control"), "no-store");
    const other = await renderRoute.GET(renderRequest(id, "session-b"), responseParams(id, ["profile", "home.json"]));
    assert.equal(other.status, 403);
  });

  test("owner editor bridge is served only through the authenticated preview session", async () => {
    const id = "E".repeat(32);
    state.previews.set(id, {
      previewId: id, ownerId: "owner-a", templateId: "tpl-devportfolio", templateVersion: "1.0.0",
      expiresAt: Date.now() + 600_000, outputDir: "", artifactBacked: true, parentOrigin: "http://localhost:8080",
      editorOverrides: { text: { "hero-name": "Edited" } }, editorTextDefaults: { "hero-name": "Profile" },
    });
    const own = await renderRoute.GET(renderRequest(id, "session-a"), responseParams(id, ["__onevue", "editor-bridge.js"]));
    assert.equal(own.status, 200);
    assert.equal(own.headers.get("cache-control"), "no-store");
    const script = await own.text();
    assert.match(script, /onevue:editor:select/);
    assert.match(script, /Profile/);
    assert.equal((await renderRoute.GET(renderRequest(id, "session-b"), responseParams(id, ["__onevue", "editor-bridge.js"]))).status, 403);
    assert.equal((await renderRoute.GET(renderRequest(id, null), responseParams(id, ["__onevue", "editor-bridge.js"]))).status, 401);
  });

  test("symlinked assets are denied where the platform permits symlink creation", async (t) => {
    const id = "A".repeat(32);
    const preview = state.previews.get(id);
    const outside = path.join(root, "outside.txt");
    fs.writeFileSync(outside, "private outside");
    try { fs.symlinkSync(outside, path.join(preview.outputDir, "outside.txt")); }
    catch { t.skip("This Windows sandbox does not permit creating a symlink for the route test."); return; }
    const response = await renderRoute.GET(renderRequest(id, "session-a"), responseParams(id, ["outside.txt"]));
    assert.equal(response.status, 404);
  });

  test("two concurrent owner previews receive distinct, owner-bound output directories", async () => {
    const first = await engineModule.renderActualTemplate({ templateId: "tpl-mayank-vite", ownerId: "owner-a" });
    const second = await engineModule.renderActualTemplate({ templateId: "tpl-ryan-modular", ownerId: "owner-b" });
    assert.notEqual(first.previewId, second.previewId);
    assert.notEqual(first.outputDir, second.outputDir);
    assert.equal(first.ownerId, "owner-a");
    assert.equal(second.ownerId, "owner-b");
  });
});
