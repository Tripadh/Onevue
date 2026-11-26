const { test, beforeEach, afterEach } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const ts = require("typescript");

if (!require.extensions[".ts"]) {
  require.extensions[".ts"] = (module, filename) => {
    const compiled = ts.transpileModule(fs.readFileSync(filename, "utf8"), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, esModuleInterop: true },
    });
    module._compile(compiled.outputText, filename);
  };
}

const { releaseIntegratedTemplateArtifact } = require(path.resolve(__dirname, "../lib/template-release.ts"));
const { LocalFilesystemStorageAdapter } = require(path.resolve(__dirname, "../lib/template-storage.ts"));

let root;
let source;
let storage;
let executorCalls;
const templateId = "tpl-mayank-vite";
const templateVersion = "1.0.0";
const centralEntry = { id: templateId, version: templateVersion, integrationStatus: "READY", license: { gateStatus: "VERIFIED_APPROVED", commercialUsePermitted: true } };
const canonicalManifest = { id: templateId, version: templateVersion };

function dependencies(executor) {
  return {
    getCentralEntry: () => centralEntry,
    resolveCanonicalDir: () => source,
    loadManifest: () => canonicalManifest,
    hasAdapter: () => true,
    storage,
    executor,
    getExecutor: async () => executor,
    getSourceCommit: () => "a".repeat(40),
    workRoot: root,
  };
}

beforeEach(() => {
  root = fs.mkdtempSync(path.join(__dirname, ".release-test-"));
  source = path.join(root, "source");
  fs.mkdirSync(path.join(source, "src", "constants"), { recursive: true });
  fs.writeFileSync(path.join(source, "package.json"), JSON.stringify({ scripts: { build: "vite build" } }));
  fs.writeFileSync(path.join(source, "template.json"), JSON.stringify(canonicalManifest));
  fs.writeFileSync(path.join(source, "vite.config.js"), "import { defineConfig } from 'vite';\nexport default defineConfig({ build: { outDir: 'dist' } });\n");
  fs.writeFileSync(path.join(source, "src", "App.jsx"), "export default function App(){ return <BrowserRouter></BrowserRouter> }\n");
  fs.writeFileSync(path.join(source, "src", "constants", "endpoints.js"), "export default { home: 'profile/home.json' };\n");
  fs.mkdirSync(path.join(source, "src", "hooks", "utils"), { recursive: true });
  fs.writeFileSync(path.join(source, "src", "hooks", "utils", "_file-utils.js"), 'const baseUrl = _fileUtils.BASE_URL || "";\n');
  storage = new LocalFilesystemStorageAdapter(path.join(root, "artifact-store"));
  executorCalls = 0;
});

afterEach(() => fs.rmSync(root, { recursive: true, force: true }));

function fakeExecutor() {
  return {
    async executeBuild({ sourceDir, outputDir }) {
      executorCalls += 1;
      assert.match(fs.readFileSync(path.join(sourceDir, "vite.config.js"), "utf8"), /api\/public\/template-artifact/);
      assert.doesNotMatch(fs.readFileSync(path.join(sourceDir, "src", "constants", "endpoints.js"), "utf8"), /private@example/);
      fs.mkdirSync(outputDir, { recursive: true });
      fs.writeFileSync(path.join(outputDir, "index.html"), "<!doctype html><html><body>neutral template shell</body></html>");
      return { success: true, outputDir };
    },
  };
}

test("admin release service builds one immutable shared artifact and reuses it on later requests", async () => {
  const deps = dependencies(fakeExecutor());
  const release = { templateId, templateVersion, explicitConfirmation: true };

  const first = await releaseIntegratedTemplateArtifact(release, deps);
  const second = await releaseIntegratedTemplateArtifact(release, deps);
  const stored = await storage.validateStoredArtifact(templateId, templateVersion);

  assert.equal(first.status, "BUILT");
  assert.equal(second.status, "ALREADY_RELEASED");
  assert.equal(executorCalls, 1);
  assert.equal(stored.success, true);
  assert.equal(stored.manifest.sourceCommitSha, "a".repeat(40));
  assert.equal(stored.manifest.sourceSnapshotSha256, undefined);
});

test("release rejects unconfirmed requests, version mismatches, and non-ready catalog entries before building", async () => {
  const deps = dependencies(fakeExecutor());
  await assert.rejects(releaseIntegratedTemplateArtifact({ templateId, templateVersion, explicitConfirmation: false }, deps), /Explicit release confirmation/);
  await assert.rejects(releaseIntegratedTemplateArtifact({ templateId, templateVersion: "9.9.9", explicitConfirmation: true }, deps), /version does not match/);
  const unreadyDeps = { ...deps, getCentralEntry: () => ({ ...centralEntry, integrationStatus: "REVIEW_REQUIRED" }) };
  await assert.rejects(releaseIntegratedTemplateArtifact({ templateId, templateVersion, explicitConfirmation: true }, unreadyDeps), /no verified, ready/);
  assert.equal(executorCalls, 0);
});

test("release refuses source symlinks", async (t) => {
  const deps = dependencies(fakeExecutor());
  try {
    fs.symlinkSync(path.join(source, "package.json"), path.join(source, "src", "bad-link"));
  } catch {
    t.skip("This Windows sandbox does not permit creating a source symlink.");
    return;
  }
  await assert.rejects(releaseIntegratedTemplateArtifact({ templateId, templateVersion, explicitConfirmation: true }, deps), /symbolic link/);
  assert.equal(executorCalls, 0);
});
