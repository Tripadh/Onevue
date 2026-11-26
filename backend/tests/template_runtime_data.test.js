const { test, beforeEach, afterEach } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const ts = require("typescript");

if (!require.extensions[".ts"]) require.extensions[".ts"] = (module, filename) => {
  const compiled = ts.transpileModule(fs.readFileSync(filename, "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, esModuleInterop: true } });
  module._compile(compiled.outputText, filename);
};

const { verifyAndPackageArtifact } = require(path.resolve(__dirname, "../lib/template-build.ts"));
const { LocalFilesystemStorageAdapter } = require(path.resolve(__dirname, "../lib/template-storage.ts"));
const delivery = require(path.resolve(__dirname, "../lib/template-artifact-delivery.ts"));
const runtime = require(path.resolve(__dirname, "../lib/template-rendering/runtime-data.ts"));
const engine = require(path.resolve(__dirname, "../lib/template-rendering/engine.ts"));
const { DEVPORTFOLIO_RUNTIME_CONTRACT } = require(path.resolve(__dirname, "../lib/template-integrations/devportfolio/runtime.ts"));

const templateId = "tpl-mayank-vite";
const templateVersion = "1.0.0";
let root;
let storage;

beforeEach(async () => {
  root = fs.mkdtempSync(path.join(__dirname, ".runtime-data-test-"));
  storage = new LocalFilesystemStorageAdapter(path.join(root, "artifacts"));
  const output = path.join(root, "built-artifact");
  fs.mkdirSync(output, { recursive: true });
  fs.writeFileSync(path.join(output, "index.html"), "<!doctype html><html><head></head><body>shared frontend</body></html>");
  const packaged = verifyAndPackageArtifact(output, { templateId, templateVersion, sourceCommitSha: "c".repeat(40), sourceSnapshotSha256: "d".repeat(64), runtimeDataContract: DEVPORTFOLIO_RUNTIME_CONTRACT, supportedDtoVersions: ["1.0.0"] });
  assert.equal(packaged.valid, true);
  const stored = await storage.storeArtifact(templateId, templateVersion, output, packaged.manifest);
  assert.equal(stored.success, true);
  delivery.setDefaultStorageAdapter(storage);
});

afterEach(() => {
  delivery.setDefaultStorageAdapter(null);
  fs.rmSync(root, { recursive: true, force: true });
});

function payload(name) {
  return { navbar: { name }, routes: {}, home: { name }, social: {}, about: {}, skills: {}, education: {}, experiences: {}, projects: {} };
}

test("two authenticated owner sessions reuse one immutable artifact with isolated runtime profile files", async () => {
  const first = await runtime.createArtifactBackedOwnerPreview({ templateId, templateVersion, nativeData: payload("Owner One"), ownerId: "a".repeat(24), rootDir: path.join(root, "previews") });
  const second = await runtime.createArtifactBackedOwnerPreview({ templateId, templateVersion, nativeData: payload("Owner Two"), ownerId: "b".repeat(24), rootDir: path.join(root, "previews") });
  const storedFirst = engine.readStoredPreview(path.join(root, "previews"), first.previewId);
  const storedSecond = engine.readStoredPreview(path.join(root, "previews"), second.previewId);

  assert.equal(first.artifactBacked, true);
  assert.equal(first.outputDir, "");
  assert.notEqual(first.previewId, second.previewId);
  assert.equal(storedFirst.runtimeFiles["profile/home.json"], JSON.stringify({ name: "Owner One" }));
  assert.equal(storedSecond.runtimeFiles["profile/home.json"], JSON.stringify({ name: "Owner Two" }));
  assert.equal((await storage.validateStoredArtifact(templateId, templateVersion)).success, true);
});

test("runtime JSON routes are allowlisted and missing optional data does not fall back to demo files", async () => {
  const files = runtime.serializeNativeRuntimeFiles(templateId, payload("Owner"));
  assert.equal(files.files["profile/home.json"], JSON.stringify({ name: "Owner" }));
  assert.equal(runtime.isRuntimeDataNamespace(templateId, "profile/home.json"), true);
  assert.equal(runtime.isRuntimeDataNamespace(templateId, "profile/other.json"), true);
  assert.equal(runtime.isRuntimeDataNamespace(templateId, "profile/../../secret.json"), false);
  const preview = { previewId: "x", ownerId: "a".repeat(24), templateId, templateVersion, expiresAt: Date.now() + 10000, outputDir: "", artifactBacked: true, runtimeFiles: files.files };
  assert.deepEqual(runtime.storedRuntimeFile(preview, "profile/other.json"), { namespace: true });
  assert.deepEqual(runtime.storedRuntimeFile(preview, "../../secret.json"), { namespace: false });
});

test("DevPortfolio owner sessions bind runtime config to the same immutable Astro artifact", async () => {
  const devId = "tpl-devportfolio";
  const devVersion = "1.0.0";
  const output = path.join(root, "devportfolio-artifact");
  fs.mkdirSync(output, { recursive: true });
  fs.writeFileSync(path.join(output, "index.html"), "<!doctype html><html><head></head><body>shared Astro shell</body></html>");
  const packaged = verifyAndPackageArtifact(output, { templateId: devId, templateVersion: devVersion, sourceCommitSha: "e".repeat(40), sourceSnapshotSha256: "f".repeat(64), runtimeDataContract: DEVPORTFOLIO_RUNTIME_CONTRACT, supportedDtoVersions: ["1.0.0"] });
  assert.equal(packaged.valid, true);
  assert.equal((await storage.storeArtifact(devId, devVersion, output, packaged.manifest)).success, true);
  const nativeConfig = { name: "Owner Name", title: "Owner Headline", social: {}, aboutMe: "Owner Bio", skills: [], projects: [], experience: [], education: [] };
  const preview = await runtime.createArtifactBackedOwnerPreview({ templateId: devId, templateVersion: devVersion, nativeData: nativeConfig, ownerId: "c".repeat(24), rootDir: path.join(root, "previews") });
  const stored = engine.readStoredPreview(path.join(root, "previews"), preview.previewId);
  assert.equal(stored.runtimeFiles["_onevue/profile.json"], JSON.stringify(nativeConfig));
  assert.equal(runtime.storedRuntimeFile(stored, "_onevue/profile.json").namespace, true);
});

