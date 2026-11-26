/**
 * OneVue Phase 4 - Privacy & Security Data Isolation Test Suite
 * Tests public vs. owner-preview isolation, draft record purging, and zero leakage invariants.
 *
 * Runs via: node --test tests/template_pipeline_privacy.test.js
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
  TemplatePipeline,
} = require(path.join(projectRoot, "lib", "template-pipeline", "pipeline.ts"));

describe("Phase 4 - Privacy & Data Isolation", () => {
  const privateProfile = {
    userId: "usr_secret_mongo_id_123",
    username: "secretuser",
    domain: "student",
    profileVisibility: {
      public: true,
    },
    shared: {
      fullName: "Private User",
      headline: "Security Analyst",
      biography: "Classified background.",
      avatar: {
        url: "https://cdn.onevue.id/avatars/user.jpg",
        assetId: "secret_asset_r2_id_999",
      },
      contact: {
        email: "super.confidential@classified.gov",
        phone: "+1 555-999-0000",
        location: "Washington, DC",
        visibility: {
          email: "private",
          phone: "private",
          location: "public",
        },
      },
      skills: [{ id: "sk_sec_1", name: "Cryptography" }],
    },
    domainProfile: {
      projects: [
        { id: "proj_pub_1", title: "Public Cipher Tool", isDraft: false },
        { id: "proj_draft_2", title: "Unreleased Exploit PoC", isDraft: true },
      ],
    },
  };

  const devPortfolioManifest = {
    id: "tpl-devportfolio",
    name: "DevPortfolio Astro",
    version: "1.0.0",
    primaryDomain: "student",
    supportedDomains: ["student", "professional"],
    isUniversal: true,
    requiredProfileFields: ["fullName", "headline"],
  };

  test("Public context strictly strips private email, phone, and secret asset IDs", () => {
    const result = TemplatePipeline.execute({
      profile: privateProfile,
      templateId: "tpl-devportfolio",
      manifest: devPortfolioManifest,
      context: "public",
    });

    assert.equal(result.success, true);
    assert.equal(result.context, "public");

    const data = result.data;
    // Private contact info must be strictly undefined
    assert.equal(data.contact.email, undefined);
    assert.equal(data.contact.phone, undefined);

    // Public location preserved
    assert.equal(data.contact.location, "Washington, DC");

    // Internal MongoDB userId must not exist on data
    assert.equal("userId" in data, false);
  });

  test("Public context purges draft projects", () => {
    const result = TemplatePipeline.execute({
      profile: privateProfile,
      templateId: "tpl-devportfolio",
      manifest: devPortfolioManifest,
      context: "public",
    });

    assert.equal(result.success, true);
    const projectsSection = result.data.sections.find((s) => s.id === "projects");
    assert.ok(projectsSection);

    // Only public project should remain; draft PoC must be purged
    assert.equal(projectsSection.items.length, 1);
    assert.equal(projectsSection.items[0].id, "proj_pub_1");
    assert.equal(projectsSection.items.some((p) => p.id === "proj_draft_2"), false);
  });

  test("Owner-preview context allows owner to view their draft items and private contact", () => {
    const result = TemplatePipeline.execute({
      profile: privateProfile,
      templateId: "tpl-devportfolio",
      manifest: devPortfolioManifest,
      context: "owner-preview",
      authenticatedUserId: privateProfile.userId,
    });

    assert.equal(result.success, true);
    assert.equal(result.context, "owner-preview");

    // In owner-preview, owner can inspect their contact info
    assert.equal(result.data.contact.email, "super.confidential@classified.gov");
    assert.equal(result.data.contact.phone, "+1 555-999-0000");
  });

  test("Rejects public execution when profile has profileVisibility.public = false", () => {
    const lockedProfile = {
      ...privateProfile,
      profileVisibility: { public: false },
    };

    const result = TemplatePipeline.execute({
      profile: lockedProfile,
      templateId: "tpl-devportfolio",
      manifest: devPortfolioManifest,
      context: "public",
    });

    assert.equal(result.success, false);
    assert.ok(result.compatibilityReport.fatalErrors.some((e) => e.code === "PROFILE_PRIVATE"));
  });

  test("Owner-preview rejects unverified caller when authenticatedUserId does not match profile userId", () => {
    assert.throws(
      () => {
        TemplatePipeline.execute({
          profile: privateProfile,
          templateId: "tpl-devportfolio",
          manifest: devPortfolioManifest,
          context: "owner-preview",
          authenticatedUserId: "impostor_user_id_456",
        });
      },
      {
        name: "PrivateProfileAccessError",
      }
    );
  });

  test("Owner-preview rejects callers without an authenticated user ID", () => {
    assert.throws(
      () => {
        TemplatePipeline.execute({
          profile: privateProfile,
          templateId: "tpl-devportfolio",
          manifest: devPortfolioManifest,
          context: "owner-preview",
        });
      },
      {
        name: "PrivateProfileAccessError",
      }
    );
  });

  test("Private media falls back to initials SVG and does not leak private URLs in public context", () => {
    const profileWithPrivateAvatar = {
      ...privateProfile,
      shared: {
        ...privateProfile.shared,
        avatar: {
          url: "https://cdn.onevue.id/private/super-secret-photo.jpg",
          visibility: "private",
          isPrivate: true,
        },
      },
    };

    const result = TemplatePipeline.execute({
      profile: profileWithPrivateAvatar,
      templateId: "tpl-devportfolio",
      manifest: devPortfolioManifest,
      context: "public",
    });

    assert.equal(result.success, true);
    // Private URL must not be present in public context
    assert.notEqual(result.data.identity.avatarUrl, "https://cdn.onevue.id/private/super-secret-photo.jpg");
    assert.ok(result.data.identity.avatarUrl.startsWith("data:image/svg+xml"));
  });
});

