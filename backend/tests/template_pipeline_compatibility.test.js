/**
 * OneVue Phase 4 - Template Compatibility Resolver Test Suite
 * Tests deterministic domain support, required/optional field validation, and alias normalization.
 *
 * Runs via: node --test tests/template_pipeline_compatibility.test.js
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
  TemplateCompatibilityResolver,
  normalizeDomain,
} = require(path.join(projectRoot, "lib", "template-pipeline", "compatibility.ts"));

describe("Phase 4 - Template Compatibility Resolver", () => {
  const baseProfile = {
    domain: "student",
    shared: {
      fullName: "Alex Student",
      headline: "Computer Science Major",
      biography: "Passionate about robotics and cloud architecture.",
      contact: {
        email: "alex@university.edu",
        location: { city: "Boston", country: "USA" },
      },
      skills: [{ id: "sk_1", name: "TypeScript" }],
    },
    domainProfile: {
      projects: [{ id: "proj_1", title: "Drone SLAM" }],
      education: [{ id: "edu_1", institution: "MIT" }],
    },
  };

  const devPortfolioManifest = {
    id: "tpl-devportfolio",
    name: "DevPortfolio Astro",
    version: "1.0.0",
    primaryDomain: "student",
    supportedDomains: ["student", "professional", "creator", "freelancer"],
    isUniversal: true,
    runtime: "static-html",
    requiredProfileFields: ["fullName", "headline", "shortBio", "contactEmail"],
    optionalProfileFields: ["location", "socialLinks", "skills", "projects"],
    capabilities: {
      imageUploads: { avatar: true },
    },
  };

  test("Normalizes canonical domains and legacy aliases accurately", () => {
    assert.equal(normalizeDomain("STUDENT"), "student");
    assert.equal(normalizeDomain("creative"), "creator");
    assert.equal(normalizeDomain("developer"), "professional");
    assert.equal(normalizeDomain("enterprise"), "business");
  });

  test("Evaluates compatible universal template with all required fields present", () => {
    const report = TemplateCompatibilityResolver.evaluate(baseProfile, devPortfolioManifest);

    assert.equal(report.isCompatible, true);
    assert.equal(report.templateId, "tpl-devportfolio");
    assert.equal(report.domain, "student");
    assert.equal(report.fatalErrors.length, 0);
    assert.equal(report.missingRequiredFields.length, 0);
    assert.ok(report.score >= 80);
  });

  test("Detects missing required fields and marks template as incompatible", () => {
    const incompleteProfile = {
      ...baseProfile,
      shared: {
        ...baseProfile.shared,
        fullName: "", // Missing required field!
      },
    };

    const report = TemplateCompatibilityResolver.evaluate(incompleteProfile, devPortfolioManifest);

    assert.equal(report.isCompatible, false);
    assert.ok(report.fatalErrors.length > 0);
    assert.ok(report.missingRequiredFields.includes("fullName"));
    assert.ok(report.score < 80);
  });

  test("Missing optional fields generate non-fatal warnings without failing compatibility", () => {
    const profileWithoutOptional = {
      ...baseProfile,
      shared: {
        ...baseProfile.shared,
        contact: {
          email: "alex@university.edu",
          // location is missing
        },
      },
    };

    const report = TemplateCompatibilityResolver.evaluate(profileWithoutOptional, devPortfolioManifest);

    assert.equal(report.isCompatible, true); // Still compatible!
    assert.ok(report.missingOptionalFields.includes("location"));
    assert.ok(report.warnings.some((w) => w.code === "OPTIONAL_FIELD_ABSENT"));
  });

  test("Rejects domain mismatch on non-universal template", () => {
    const specializedBusinessManifest = {
      id: "tpl-biz-only",
      name: "Enterprise Biz",
      version: "1.0.0",
      primaryDomain: "business",
      supportedDomains: ["business"],
      isUniversal: false,
      requiredProfileFields: ["fullName"],
    };

    const report = TemplateCompatibilityResolver.evaluate(baseProfile, specializedBusinessManifest);

    assert.equal(report.isCompatible, false);
    assert.ok(report.fatalErrors.some((e) => e.code === "UNSUPPORTED_DOMAIN"));
  });

  test("Handles legacy alias 'creative' declared in template manifest", () => {
    const legacyModularManifest = {
      id: "tpl-ryan-modular",
      name: "Multi-Locale Modular Portfolio",
      version: "2.0.3",
      primaryDomain: "freelancer",
      supportedDomains: ["freelancer", "student", "professional", "creative", "business"],
      isUniversal: true,
      requiredProfileFields: ["fullName", "headline", "contactEmail"],
    };

    const creatorProfile = {
      ...baseProfile,
      domain: "creator",
    };

    const report = TemplateCompatibilityResolver.evaluate(creatorProfile, legacyModularManifest);

    assert.equal(report.isCompatible, true);
    assert.ok(report.warnings.some((w) => w.code === "DOMAIN_ALIAS_NORMALIZED"));
  });

  test("Rejects completely unknown domains as fatal INVALID_PROFILE_DOMAIN", () => {
    const alienProfile = {
      ...baseProfile,
      domain: "spaceman",
    };

    const report = TemplateCompatibilityResolver.evaluate(alienProfile, devPortfolioManifest);

    assert.equal(report.isCompatible, false);
    assert.equal(report.score, 0);
    assert.ok(report.fatalErrors.some((e) => e.code === "INVALID_PROFILE_DOMAIN"));
  });
});

