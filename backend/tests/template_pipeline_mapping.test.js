/**
 * OneVue Phase 4 - Field Mapping Engine Test Suite
 * Tests declarative mapping, non-destructive optional handling, transforms, and stable ID preservation.
 *
 * Runs via: node --test tests/template_pipeline_mapping.test.js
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
  FieldMappingEngine,
  getNestedValue,
  setNestedValue,
  Transforms,
} = require(path.join(projectRoot, "lib", "template-pipeline", "field-mapping.ts"));

describe("Phase 4 - Field Mapping Engine", () => {
  const sampleProfile = {
    shared: {
      fullName: "Ada Lovelace",
      headline: "Computing Pioneer",
      contact: {
        email: "ada@analytical.org",
        location: {
          city: "London",
          country: "UK",
        },
      },
      skills: [{ id: "sk_1", name: "Mathematics" }, { id: "sk_2", name: "Algorithms" }],
    },
    domainProfile: {
      projects: [
        { id: "proj_stable_001", title: "Analytical Engine Code", tags: ["Math", "Babbage"] },
      ],
    },
  };

  test("getNestedValue and setNestedValue handle deep paths safely", () => {
    assert.equal(getNestedValue(sampleProfile, "shared.contact.location.city"), "London");
    assert.equal(getNestedValue(sampleProfile, "shared.missing.nested.path"), undefined);

    const target = {};
    setNestedValue(target, "profile.identity.fullName", "Ada Lovelace");
    assert.equal(target.profile.identity.fullName, "Ada Lovelace");
  });

  test("Direct and nested field mapping applies correctly", () => {
    const rules = [
      { sourcePath: "shared.fullName", targetPath: "identity.name" },
      { sourcePath: "shared.headline", targetPath: "identity.title" },
      { sourcePath: "shared.contact.location.city", targetPath: "identity.city" },
    ];

    const result = FieldMappingEngine.apply(sampleProfile, rules, { context: "public" });

    assert.equal(result.identity.name, "Ada Lovelace");
    assert.equal(result.identity.title, "Computing Pioneer");
    assert.equal(result.identity.city, "London");
  });

  test("Preserves undefined for missing optional fields without injecting blank strings", () => {
    const rules = [
      { sourcePath: "shared.fullName", targetPath: "identity.name" },
      { sourcePath: "shared.contact.phone", targetPath: "identity.phone" }, // Missing
    ];

    const result = FieldMappingEngine.apply(sampleProfile, rules, { context: "public" });

    assert.equal(result.identity.name, "Ada Lovelace");
    assert.equal(result.identity.phone, undefined);
    assert.equal("phone" in result.identity, false); // Property not polluted with ""
  });

  test("Injects explicit default value when defined and source is missing", () => {
    const rules = [
      {
        sourcePath: "shared.missingField",
        targetPath: "theme.mode",
        defaultValue: "dark",
      },
    ];

    const result = FieldMappingEngine.apply(sampleProfile, rules, { context: "public" });
    assert.equal(result.theme.mode, "dark");
  });

  test("Standard Transforms work as expected", () => {
    assert.equal(Transforms.trim("  hello world  "), "hello world");
    assert.equal(Transforms.initials("Ada Lovelace"), "AL");
    assert.equal(Transforms.initials("Ada"), "AD");
    assert.equal(Transforms.dateRange({ startDate: "2020", isCurrent: true }), "2020 - Present");
    assert.equal(Transforms.dateRange({ startDate: "2018", endDate: "2022" }), "2018 - 2022");
    assert.deepEqual(Transforms.tags(["react", "react", "next.js"]), ["react", "next.js"]);
    assert.equal(Transforms.urlOrUndefined("https://onevue.id"), "https://onevue.id");
    assert.equal(Transforms.urlOrUndefined("ftp://invalid"), undefined);
  });

  test("mapRepeatableArray preserves stable UUIDs and never uses array indices as IDs", () => {
    const items = [
      { id: "proj_stable_001", title: "Project Alpha", role: "Lead" },
      { id: "proj_stable_002", title: "Project Beta", role: "Contributor" },
    ];

    const mapped = FieldMappingEngine.mapRepeatableArray(items, (item) => ({
      heading: item.title,
      subheading: item.role,
    }));

    assert.equal(mapped.length, 2);
    assert.equal(mapped[0].id, "proj_stable_001");
    assert.equal(mapped[0].heading, "Project Alpha");
    assert.equal(mapped[1].id, "proj_stable_002");
    assert.equal(mapped[1].heading, "Project Beta");

    // Negative check: ensure ID is not a numeric string index
    assert.notEqual(mapped[0].id, "0");
    assert.notEqual(mapped[1].id, "1");
  });
});

