const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const ts = require("typescript");

if (!require.extensions[".ts"]) require.extensions[".ts"] = (module, filename) => {
  const compiled = ts.transpileModule(fs.readFileSync(filename, "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, esModuleInterop: true } });
  module._compile(compiled.outputText, filename);
};

const canonical = path.resolve(__dirname, "../../../templates/canonical/tpl-devportfolio");
const { prepareDevPortfolioRuntimeSource, DEVPORTFOLIO_RUNTIME_CONTRACT } = require(path.resolve(__dirname, "../lib/template-integrations/devportfolio/runtime.ts"));

test("DevPortfolio runtime adaptation operates on a release copy and emits no profile-specific source data", () => {
  const sourceFiles = [
    "src/config.ts", "src/pages/index.astro", "src/components/Hero.astro", "src/components/About.astro",
    "src/components/Projects.astro", "src/components/Experience.astro", "src/components/Education.astro", "src/components/Footer.astro",
  ];
  const originalHashes = new Map(sourceFiles.map((file) => [file, require("node:crypto").createHash("sha256").update(fs.readFileSync(path.join(canonical, file))).digest("hex")]));
  const temp = fs.mkdtempSync(path.join(__dirname, ".devportfolio-runtime-test-"));
  try {
    for (const file of sourceFiles) {
      const target = path.join(temp, file);
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.copyFileSync(path.join(canonical, file), target);
    }
    const contract = prepareDevPortfolioRuntimeSource(temp);
    assert.equal(contract, DEVPORTFOLIO_RUNTIME_CONTRACT);
    const config = fs.readFileSync(path.join(temp, "src/config.ts"), "utf8");
    assert.match(config, /Your Name/);
    assert.doesNotMatch(config, /Ryan Fitzgerald|your-email@example\.com|AI Dev Roundup/);
    assert.match(fs.readFileSync(path.join(temp, "src/components/Projects.astro"), "utf8"), /data-onevue-list="projects"/);
    assert.match(fs.readFileSync(path.join(temp, "src/components/Experience.astro"), "utf8"), /data-onevue-item="experience"/);
    assert.match(fs.readFileSync(path.join(temp, "src/components/Education.astro"), "utf8"), /data-onevue-item="education"/);
    assert.match(fs.readFileSync(path.join(temp, "src/pages/index.astro"), "utf8"), /_onevue\/runtime\.js/);
    assert.match(fs.readFileSync(path.join(temp, "public/_onevue/runtime.js"), "utf8"), /textContent/);
    for (const file of sourceFiles) {
      const current = require("node:crypto").createHash("sha256").update(fs.readFileSync(path.join(canonical, file))).digest("hex");
      assert.equal(current, originalHashes.get(file), `canonical file changed: ${file}`);
    }
  } finally {
    fs.rmSync(temp, { recursive: true, force: true });
  }
});
