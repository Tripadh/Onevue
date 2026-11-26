const { test, describe } = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const fs = require("node:fs");
const projectRoot = path.resolve(__dirname, "..");
const ts = require(path.join(projectRoot, "node_modules", "typescript"));
if (!require.extensions[".ts"]) {
  require.extensions[".ts"] = function (module, filename) {
    const content = fs.readFileSync(filename, "utf8");
    const compiled = ts.transpileModule(content, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, esModuleInterop: true } });
    module._compile(compiled.outputText, filename);
  };
}
const mongoose = require(path.join(projectRoot, "node_modules", "mongoose"));
const imported = require(path.join(projectRoot, "models", "PersonalProfile.ts"));
const PersonalProfile = imported.default || imported;
const personalValidation = require(path.join(projectRoot, "lib", "domain-profile", "personal-validation.ts"));

describe("Personal profile model", () => {
  test("provider links accept official HTTPS hosts and reject impersonation or unsafe URLs", () => {
    assert.equal(personalValidation.isValidPersonalSocialLink({ provider: "github", url: "https://github.com/ada" }), true);
    assert.equal(personalValidation.isValidPersonalSocialLink({ provider: "x", url: "https://twitter.com/ada" }), true);
    assert.equal(personalValidation.isValidPersonalSocialLink({ provider: "github", url: "https://github.com.attacker.example/ada" }), false);
    assert.equal(personalValidation.isValidPersonalSocialLink({ provider: "instagram", url: "javascript:alert(1)" }), false);
    assert.equal(personalValidation.isValidPersonalSocialLink({ provider: "custom", url: "https://example.com" }), true);
    assert.equal(personalValidation.isValidPersonalSocialLink({ provider: "custom", url: "http://example.com" }), false);
  });

  test("media accepts bounded provider ids and rejects embed markup", () => {
    assert.equal(personalValidation.isValidPersonalMediaList([{ type: "youtube", providerId: "dQw4w9WgXcQ" }]), true);
    assert.equal(personalValidation.isValidPersonalMediaList([{ type: "spotify", providerId: "track:abc123" }]), true);
    assert.equal(personalValidation.isValidPersonalMediaList([{ type: "youtube", providerId: "<iframe>" }]), false);
    assert.equal(personalValidation.isValidPersonalMediaList(Array.from({ length: 41 }, () => ({ type: "image" }))), false);
  });

  test("validates supported records and gives each editable record a stable document id", async () => {
    const profile = new PersonalProfile({
      userId: new mongoose.Types.ObjectId(),
      displayName: "Ada",
      socialLinks: [{ id: "social_ada", provider: "github", label: "GitHub", url: "https://github.com/ada", order: 0 }],
      interests: [{ id: "interest_math", title: "Mathematics", order: 0 }],
      quotes: [{ id: "quote_1", text: "Stay curious", author: "Ada", order: 0 }],
      cards: [{ id: "card_1", type: "text", title: "Notes", description: "A short note" }],
      media: [{ id: "media_1", type: "youtube", providerId: "dQw4w9WgXcQ", caption: "Video" }],
    });
    assert.equal(await profile.validate(), undefined);
    for (const collection of [profile.socialLinks, profile.interests, profile.quotes, profile.cards, profile.media]) {
      assert.ok(collection[0]._id);
      assert.ok(collection[0].id);
    }
  });

  test("rejects unsupported social providers, unsafe record types, and oversized arrays", async () => {
    const invalidProvider = new PersonalProfile({ userId: new mongoose.Types.ObjectId(), socialLinks: [{ provider: "myspace", url: "https://example.com" }] });
    await assert.rejects(invalidProvider.validate(), (error) => Boolean(error.errors["socialLinks.0.provider"]));
    const invalidMedia = new PersonalProfile({ userId: new mongoose.Types.ObjectId(), media: [{ type: "html", providerId: "<script>" }] });
    await assert.rejects(invalidMedia.validate(), (error) => Boolean(error.errors["media.0.type"]));
    const tooMany = new PersonalProfile({ userId: new mongoose.Types.ObjectId(), interests: Array.from({ length: 41 }, (_, index) => ({ title: `Interest ${index}` })) });
    await assert.rejects(tooMany.validate(), (error) => Boolean(error.errors.interests));
  });
});
