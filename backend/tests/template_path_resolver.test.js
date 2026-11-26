/**
 * OneVue Phase 5 - Canonical Template Path Resolver Test Suite
 * Verifies that canonical templates are resolved deterministically regardless
 * of whether tests/scripts are executed from repository root, backend, or subfolders.
 *
 * Runs via: node --test tests/template_path_resolver.test.js
 */

const { test, describe } = require("node:test");
const assert = require("node:assert/strict");
const path = require("path");
const fs = require("fs");

const projectRoot = path.resolve(__dirname, "..");
const ts = require(path.join(projectRoot, "node_modules", "typescript"));

if (!require.extensions[".ts"]) {
  require.extensions[".ts"] = function (module, filename) {
    const content = fs.readFileSync(filename, "utf8");
    const compiled = ts.transpileModule(content, {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2020,
        esModuleInterop: true,
      },
    });
    module._compile(compiled.outputText, filename);
  };
}

const {
  resolveCanonicalTemplateDir,
  resolveCanonicalTemplatesRoot,
} = require(path.join(projectRoot, "lib", "template-integrations", "resolver.ts"));
const {
  loadCanonicalManifest,
} = require(path.join(projectRoot, "lib", "template-pipeline", "pipeline.ts"));

describe("Canonical Template Path Resolver", () => {
  const originalCwd = process.cwd();

  test("1. Resolves canonical template root directory", () => {
    const rootDir = resolveCanonicalTemplatesRoot();
    assert.ok(fs.existsSync(rootDir), `Templates root exists at: ${rootDir}`);
    assert.ok(
      rootDir.toLowerCase().endsWith(path.join("templates", "canonical").toLowerCase()),
      `Templates root ends with templates/canonical: ${rootDir}`
    );
  });

  test("2. Resolves all three canonical pilot templates from current working directory", () => {
    const pilots = ["tpl-devportfolio", "tpl-mayank-vite", "tpl-ryan-modular"];
    for (const pilotId of pilots) {
      const templateDir = resolveCanonicalTemplateDir(pilotId);
      assert.ok(fs.existsSync(templateDir), `Directory exists for ${pilotId}: ${templateDir}`);
      assert.ok(
        fs.existsSync(path.join(templateDir, "template.json")),
        `template.json exists in ${templateDir}`
      );
    }
  });

  test("3. Resolves canonical templates when cwd is repository root (D:\\company)", () => {
    const repoRoot = path.resolve(projectRoot, "..", "..");
    const prevCwd = process.cwd();
    try {
      process.chdir(repoRoot);
      const devDir = resolveCanonicalTemplateDir("tpl-devportfolio");
      assert.ok(fs.existsSync(devDir));
      assert.ok(fs.existsSync(path.join(devDir, "template.json")));
    } finally {
      process.chdir(prevCwd);
    }
  });

  test("4. Resolves canonical templates when cwd is backend directory (Onevue\\backend)", () => {
    const backendDir = projectRoot;
    const prevCwd = process.cwd();
    try {
      process.chdir(backendDir);
      const mayankDir = resolveCanonicalTemplateDir("tpl-mayank-vite");
      assert.ok(fs.existsSync(mayankDir));
      assert.ok(fs.existsSync(path.join(mayankDir, "template.json")));
    } finally {
      process.chdir(prevCwd);
    }
  });

  test("5. Resolves canonical templates when cwd is nested in tests directory", () => {
    const testsDir = path.resolve(projectRoot, "tests");
    const prevCwd = process.cwd();
    try {
      process.chdir(testsDir);
      const ryanDir = resolveCanonicalTemplateDir("tpl-ryan-modular");
      assert.ok(fs.existsSync(ryanDir));
      assert.ok(fs.existsSync(path.join(ryanDir, "template.json")));
    } finally {
      process.chdir(prevCwd);
    }
  });

  test("6. Throws descriptive error for non-existent template ID", () => {
    assert.throws(
      () => resolveCanonicalTemplateDir("tpl-non-existent-99999"),
      /Canonical template directory not found for 'tpl-non-existent-99999'/
    );
  });

  test("7. loadCanonicalManifest successfully loads manifest for each pilot template", () => {
    const devManifest = loadCanonicalManifest("tpl-devportfolio");
    assert.ok(devManifest);
    assert.equal(devManifest.id, "tpl-devportfolio");

    const mayankManifest = loadCanonicalManifest("tpl-mayank-vite");
    assert.ok(mayankManifest);
    assert.equal(mayankManifest.id, "tpl-mayank-vite");

    const ryanManifest = loadCanonicalManifest("tpl-ryan-modular");
    assert.ok(ryanManifest);
    assert.equal(ryanManifest.id, "tpl-ryan-modular");
  });
});

