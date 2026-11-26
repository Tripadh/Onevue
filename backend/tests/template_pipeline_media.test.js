/**
 * OneVue Phase 4 - Media Resolution Test Suite
 * Tests asset URL extraction, deterministic initials SVG fallbacks, and non-destructive image handling.
 *
 * Runs via: node --test tests/template_pipeline_media.test.js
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
  MediaResolver,
  generateInitialsSvgDataUri,
} = require(path.join(projectRoot, "lib", "template-pipeline", "media-resolver.ts"));

describe("Phase 4 - Media Resolution Interface", () => {
  test("Resolves valid avatar URL correctly without fallback", () => {
    const rawAvatar = {
      url: "https://cdn.onevue.id/avatars/user123.jpg",
      altText: "Custom Avatar",
      width: 512,
      height: 512,
    };

    const resolved = MediaResolver.resolveAvatar(rawAvatar, "Alice Walker");
    assert.equal(resolved.url, "https://cdn.onevue.id/avatars/user123.jpg");
    assert.equal(resolved.isFallback, false);
    assert.equal(resolved.width, 512);
  });

  test("Generates deterministic initials SVG data URI when avatar is missing", () => {
    const resolved = MediaResolver.resolveAvatar(null, "Grace Hopper", { defaultAccentColor: "#059669" });

    assert.equal(resolved.isFallback, true);
    assert.equal(resolved.initials, "GH");
    assert.ok(resolved.url.startsWith("data:image/svg+xml"));
    assert.ok(resolved.url.includes("GH")); // Contains encoded initials
  });

  test("Resolves cover photo when present and returns undefined when absent", () => {
    const presentCover = { url: "https://cdn.onevue.id/covers/ocean.png" };
    const resolvedPresent = MediaResolver.resolveCoverPhoto(presentCover, "Test User");
    assert.equal(resolvedPresent.url, "https://cdn.onevue.id/covers/ocean.png");
    assert.equal(resolvedPresent.isFallback, false);

    const absentCover = null;
    const resolvedAbsent = MediaResolver.resolveCoverPhoto(absentCover, "Test User");
    assert.equal(resolvedAbsent, undefined); // Non-destructive
  });

  test("Filters out invalid or broken URLs in content galleries", () => {
    const galleryItems = [
      { url: "https://onevue.id/img1.jpg" },
      { url: "ftp://invalid-protocol.com" }, // Invalid!
      null, // Empty!
      { url: "https://onevue.id/img2.jpg" },
    ];

    const resolvedGallery = MediaResolver.resolveGallery(galleryItems, "Project");
    assert.equal(resolvedGallery.length, 2);
    assert.equal(resolvedGallery[0].url, "https://onevue.id/img1.jpg");
    assert.equal(resolvedGallery[1].url, "https://onevue.id/img2.jpg");
  });
});

