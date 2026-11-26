const { test, describe } = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const fs = require("node:fs");

const projectRoot = path.resolve(__dirname, "..");
const ts = require(path.join(projectRoot, "node_modules", "typescript"));
if (!require.extensions[".ts"]) {
  require.extensions[".ts"] = (module, filename) => {
    const source = fs.readFileSync(filename, "utf8");
    const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, esModuleInterop: true } });
    module._compile(compiled.outputText, filename);
  };
}

const engine = require(path.join(projectRoot, "lib", "template-rendering", "engine.ts"));

class InspectingBuildExecutor {
  constructor(templateId, value) { this.templateId = templateId; this.value = value; }
  async executeBuild({ sourceDir, outputDir }) {
    if (this.templateId === "tpl-devportfolio") {
      assert.match(fs.readFileSync(path.join(sourceDir, "src", "config.ts"), "utf8"), new RegExp(this.value));
      assert.match(fs.readFileSync(path.join(sourceDir, "astro.config.mjs"), "utf8"), /\/api\/templates\/render\//);
    } else if (this.templateId === "tpl-mayank-vite") {
      assert.match(fs.readFileSync(path.join(sourceDir, "public", "profile", "home.json"), "utf8"), new RegExp(this.value));
      assert.match(fs.readFileSync(path.join(sourceDir, "src", "constants", "endpoints.js"), "utf8"), /\/api\/templates\/render\//);
      assert.match(fs.readFileSync(path.join(sourceDir, "src", "App.jsx"), "utf8"), /basename=\{import\.meta\.env\.BASE_URL\}/);
    } else {
      assert.match(fs.readFileSync(path.join(sourceDir, "public", "data", "profile.json"), "utf8"), new RegExp(this.value));
      assert.match(fs.readFileSync(path.join(sourceDir, "vite.config.js"), "utf8"), /\/api\/templates\/render\//);
    }
    fs.mkdirSync(path.join(outputDir, "assets"), { recursive: true });
    fs.writeFileSync(path.join(outputDir, "index.html"), '<!doctype html><html><head></head><body><img src="/images/profile.png"><script src="/assets/app.js"></script></body></html>');
    fs.writeFileSync(path.join(outputDir, "assets", "app.js"), "window.originalTemplateLoaded = true;");
    fs.writeFileSync(path.join(outputDir, "images"), "unused");
    return { success: true, outputDir };
  }
}

describe("Phase 5.6 shared actual-template render engine contract", () => {
  const cases = [
    ["tpl-devportfolio", { name: "Asha Example", title: "Designer", description: "Profile", accentColor: "#123456", social: {}, aboutMe: "Dynamic Asha Example", skills: [], projects: [], experience: [], education: [] }, "Asha Example"],
    ["tpl-mayank-vite", { navbar: {}, routes: {}, home: { name: "Bala Example" }, social: {}, about: {}, skills: {}, education: {}, experiences: {}, projects: {} }, "Bala Example"],
    ["tpl-ryan-modular", { profile: { name: "Chandra Example" }, sections: [], coverSection: {}, contactSection: {}, educationSection: null, experienceSection: null, portfolioSection: null, skillsSection: null }, "Chandra Example"],
  ];

  for (const [templateId, nativeData, expectedValue] of cases) {
    test(`${templateId} stages only its verified source and injects dynamic native data`, async () => {
      assert.equal(engine.isRenderableTemplate(templateId), true);
      const testRoot = path.join(projectRoot, ".rendering-engine-tests");
      const preview = await engine.renderActualTemplate({
        templateId,
        data: {},
        nativeData,
        ownerId: "test-owner",
        parentOrigin: "http://localhost:8080",
        rootDir: testRoot,
        executor: new InspectingBuildExecutor(templateId, expectedValue),
      });
      try {
        const html = fs.readFileSync(path.join(preview.outputDir, "index.html"), "utf8");
        assert.match(html, new RegExp(`/api/templates/render/${preview.previewId}/images/profile\\.png`));
        assert.equal(engine.readStoredPreview(testRoot, preview.previewId).ownerId, "test-owner");
        const metaPath = path.join(testRoot, preview.previewId, "preview-meta.json");
        fs.writeFileSync(metaPath, JSON.stringify({ ownerId: "test-owner", templateId, expiresAt: Date.now() - 1, parentOrigin: "http://localhost:8080" }));
        engine.cleanupExpiredPreviews(testRoot);
        assert.equal(engine.readStoredPreview(testRoot, preview.previewId), null);
      } finally {
        const sessionDir = path.join(testRoot, preview.previewId);
        if (path.resolve(sessionDir).startsWith(`${path.resolve(testRoot)}${path.sep}`)) fs.rmSync(sessionDir, { recursive: true, force: true });
      }
    });
  }

  test("unknown and non-integrated templates fail the allowlist", () => {
    assert.equal(engine.isRenderableTemplate("tpl-not-real"), false);
    assert.equal(engine.isRenderableTemplate("tpl-yuji-mui"), false);
  });

  test("the application host is never used as a build fallback", async () => {
    const prior = process.env.ENABLE_ISOLATED_BUILD_EXECUTION;
    process.env.ENABLE_ISOLATED_BUILD_EXECUTION = "false";
    try {
      await assert.rejects(
        engine.renderActualTemplate({ templateId: "tpl-devportfolio", data: {}, nativeData: {}, ownerId: "test-owner" }),
        /Secure template build runtime unavailable/
      );
    } finally {
      if (prior === undefined) delete process.env.ENABLE_ISOLATED_BUILD_EXECUTION;
      else process.env.ENABLE_ISOLATED_BUILD_EXECUTION = prior;
    }
  });

  test("scheduled cleanup preserves an active build lease and removes it after the lease expires", () => {
    const testRoot = path.join(projectRoot, ".rendering-engine-tests");
    const sessionDir = path.join(testRoot, "D".repeat(32));
    fs.mkdirSync(sessionDir, { recursive: true });
    const lease = path.join(sessionDir, ".active-lease");
    fs.writeFileSync(lease, "active");
    fs.writeFileSync(path.join(sessionDir, "preview-meta.json"), JSON.stringify({ ownerId: "test-owner", templateId: "tpl-devportfolio", expiresAt: Date.now() - 1 }));
    engine.cleanupExpiredPreviews(testRoot);
    assert.equal(fs.existsSync(sessionDir), true);
    const stale = new Date(Date.now() - engine.PREVIEW_ACTIVE_LEASE_MS - 1000);
    fs.utimesSync(lease, stale, stale);
    engine.cleanupExpiredPreviews(testRoot);
    assert.equal(fs.existsSync(sessionDir), false);
  });
});
