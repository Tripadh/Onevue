const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const ts = require("typescript");
if (!require.extensions[".ts"]) require.extensions[".ts"] = (module, filename) => {
  module._compile(ts.transpileModule(fs.readFileSync(filename, "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true } }).outputText, filename);
};
const { validateEditorOverrides, applyTextOverrides, applyImageOverrides, readTextSlotDefaults, readImageSlotDefaults } = require("../lib/template-editor/overrides.ts");
const { ownerEditorBridgeScript } = require("../lib/template-editor/preview-bridge.ts");

test("editor override validator accepts manifest declared text and palette", () => {
  const result = validateEditorOverrides("tpl-devportfolio", { text: { "hero-name": "Ada Example" }, palette: "violet" });
  assert.equal(result.valid, true);
  assert.deepEqual(result.value.text, { "hero-name": "Ada Example" });
});

test("editor override validator rejects undeclared keys, markup and excessive text", () => {
  assert.equal(validateEditorOverrides("tpl-devportfolio", { text: { unknown: "hello" } }).valid, false);
  assert.equal(validateEditorOverrides("tpl-devportfolio", { text: { "hero-name": "<script>bad</script>" } }).valid, false);
  assert.equal(validateEditorOverrides("tpl-devportfolio", { text: { "hero-name": "x".repeat(81) } }).valid, false);
  assert.equal(validateEditorOverrides("tpl-devportfolio", { arbitraryCss: "body{}" }).valid, false);
});

test("text overrides write only to manifest-approved native data paths", () => {
  const source = { name: "Original", title: "Engineer", unknown: "stable" };
  const output = applyTextOverrides("tpl-devportfolio", source, { text: { "hero-name": "Ada" } });
  assert.equal(output.name, "Ada");
  assert.equal(output.unknown, "stable");
  assert.equal(source.name, "Original");
});

test("all three pilot manifests resolve stable text slot ids to their native payload shapes", () => {
  const mayank = applyTextOverrides("tpl-mayank-vite", { home: { name: "Before" } }, { text: { "hero-name": "Mayank Edited" } });
  const ryan = applyTextOverrides("tpl-ryan-modular", { profile: { locales: { en: { localized_name: "Before" } } } }, { text: { "profile-name": "Ryan Edited" } });
  assert.equal(mayank.home.name, "Mayank Edited");
  assert.equal(ryan.profile.locales.en.localized_name, "Ryan Edited");
});

test("image replacement resolves only the manifest-declared native field", async () => {
  const source = { about: { imageSource: "profile.jpg" }, unrelated: "same" };
  const output = await applyImageOverrides("tpl-mayank-vite", source, { images: { avatar: { assetId: "ast_0123456789abcdef01234567" } } }, async (assetId, maxBytes) => {
    assert.equal(assetId, "ast_0123456789abcdef01234567");
    assert.equal(maxBytes, 1048576);
    return "data:image/png;base64,AA==";
  });
  assert.equal(output.about.imageSource, "data:image/png;base64,AA==");
  assert.equal(source.about.imageSource, "profile.jpg");
});

test("required sections cannot be hidden and section order must be complete", () => {
  assert.equal(validateEditorOverrides("tpl-devportfolio", { visibleSections: ["skills"] }).valid, false);
  assert.equal(validateEditorOverrides("tpl-devportfolio", { sectionOrder: ["hero", "about"] }).valid, false);
});

test("image crop and typography are constrained to declared manifest values", () => {
  const assetId = "ast_0123456789abcdef01234567";
  assert.equal(validateEditorOverrides("tpl-mayank-vite", { images: { avatar: { assetId, x: 0, y: 100, zoom: 3 } } }).valid, true);
  assert.equal(validateEditorOverrides("tpl-mayank-vite", { images: { avatar: { assetId, x: 101 } } }).valid, false);
  assert.equal(validateEditorOverrides("tpl-mayank-vite", { images: { avatar: { assetId, zoom: 99 } } }).valid, false);
  assert.equal(validateEditorOverrides("tpl-ryan-modular", { typography: { font: "system-sans", size: "comfortable", weight: "bold", alignment: "center" } }).valid, true);
  assert.equal(validateEditorOverrides("tpl-ryan-modular", { typography: { font: "url(javascript:alert(1))" } }).valid, false);
});

test("manifest data paths read native defaults without mutating profile adapter payloads", () => {
  const payload = { name: "Profile Name", home: { name: "Mayank Name" }, about: { imageSource: "profile.png" } };
  assert.equal(readTextSlotDefaults("tpl-devportfolio", payload)["hero-name"], "Profile Name");
  assert.equal(readImageSlotDefaults("tpl-mayank-vite", payload).avatar, "profile.png");
  assert.equal(payload.name, "Profile Name");
});

test("owner preview bridge is manifest scoped and origin checks incoming sync messages", () => {
  const script = ownerEditorBridgeScript("tpl-devportfolio", "https://onevue.example", { text: { "hero-name": "Ada" } }, { text: { "hero-name": "Profile" } });
  assert.match(script, /onevue:editor:select/);
  assert.match(script, /e\.source!==parent\|\|e\.origin!==C\.parentOrigin/);
  assert.match(script, /data-onevue-editor-slot/);
  assert.match(script, /Profile/);
  assert.doesNotMatch(script, /innerHTML/);
});
