/**
 * OneVue Phase 4 - Adapter Registry Test Suite
 * Tests adapter registration, universal adapter resolution, and contract output verification.
 *
 * Runs via: node --test tests/template_pipeline_registry.test.js
 */

const { test, describe, beforeEach } = require("node:test");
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
  AdapterRegistry,
  UniversalTemplateAdapter,
} = require(path.join(projectRoot, "lib", "template-pipeline", "registry.ts"));

describe("Phase 4 - Adapter Registry", () => {
  beforeEach(() => {
    AdapterRegistry.clear();
  });

  const sampleProfile = {
    domain: "student",
    shared: {
      fullName: "Marie Curie",
      headline: "Physics & Chemistry Researcher",
      biography: "Pioneering research on radioactivity.",
      contact: {
        email: "marie@curie.fr",
        location: { city: "Paris", country: "France" },
      },
      skills: [{ id: "sk_001", name: "Radiology" }],
    },
    domainProfile: {
      projects: [{ id: "proj_001", title: "Polonium Isolation" }],
    },
  };

  test("Registers, checks, and retrieves a specialized adapter", () => {
    const mockAdapter = {
      id: "mock-custom-adapter",
      templateId: "tpl-custom-special",
      version: "1.0.0",
      supportedDomains: ["student"],
      isCompatible: () => true,
      adapt: (profile) => ({ ...profile, customAdapted: true }),
    };

    assert.equal(AdapterRegistry.has("tpl-custom-special"), false);
    AdapterRegistry.register(mockAdapter);
    assert.equal(AdapterRegistry.has("tpl-custom-special"), true);

    const retrieved = AdapterRegistry.get("tpl-custom-special");
    assert.equal(retrieved.id, "mock-custom-adapter");
  });

  test("Falls back to UniversalTemplateAdapter when no specialized adapter is registered", () => {
    const adapter = AdapterRegistry.resolveAdapter("tpl-unregistered-template");

    assert.ok(adapter instanceof UniversalTemplateAdapter);
    assert.equal(adapter.templateId, "tpl-unregistered-template");
  });

  test("UniversalTemplateAdapter adapts profile into valid TemplateData contract", () => {
    const adapter = new UniversalTemplateAdapter("tpl-devportfolio");
    const result = adapter.adapt(sampleProfile, { context: "public" });

    assert.equal(result.version, "2.0");
    assert.equal(result.templateId, "tpl-devportfolio");
    assert.equal(result.identity.fullName, "Marie Curie");
    assert.ok(result.sections.length > 0);
    assert.ok(AdapterRegistry.validateAdapterOutput(result));
  });

  test("validateAdapterOutput rejects malformed data or items missing stable IDs", () => {
    const invalidDataMissingId = {
      version: "2.0",
      identity: { fullName: "Test", headline: "Lead" },
      sections: [
        {
          id: "projects",
          type: "projects",
          items: [{ title: "Item Without ID" }], // Missing stable ID!
        },
      ],
    };

    assert.equal(AdapterRegistry.validateAdapterOutput(invalidDataMissingId), false);

    const invalidDataMissingName = {
      version: "2.0",
      identity: { headline: "Lead" }, // Missing fullName!
      sections: [],
    };

    assert.equal(AdapterRegistry.validateAdapterOutput(invalidDataMissingName), false);
  });
});

