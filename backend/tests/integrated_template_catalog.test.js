const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const ts = require("typescript");

if (!require.extensions[".ts"]) {
  require.extensions[".ts"] = (module, filename) => {
    const compiled = ts.transpileModule(fs.readFileSync(filename, "utf8"), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, esModuleInterop: true },
    });
    module._compile(compiled.outputText, filename);
  };
}

const { buildIntegratedTemplateCatalog, loadIntegratedTemplateCatalog } = require(path.resolve(__dirname, "../lib/integrated-template-catalog.ts"));
const { GET: getTemplateCatalog } = require(path.resolve(__dirname, "../app/api/templates/route.ts"));

test("central catalog follows verified registry entries without a pilot ID allowlist", () => {
  const registry = { templates: [
    { id: "tpl-devportfolio", name: "DevPortfolio", version: "1.0.0", integrationStatus: "READY_PILOT", license: { gateStatus: "VERIFIED_APPROVED", commercialUsePermitted: true } },
    { id: "tpl-new-approved", name: "New approved", version: "3.2.0", integrationStatus: "READY", license: { gateStatus: "VERIFIED_APPROVED", commercialUsePermitted: true } },
    { id: "tpl-not-ready", name: "Not ready", version: "1.0.0", integrationStatus: "IN_REVIEW", license: { gateStatus: "VERIFIED_APPROVED", commercialUsePermitted: true } },
  ], domainCatalog: {
    student: { approvedTemplates: ["tpl-devportfolio"] },
    professional: { approvedTemplates: ["tpl-new-approved"] },
  } };
  const manifests = {
    "tpl-devportfolio": { version: "1.0.0", framework: "Astro", supportedDomains: ["student", "freelancer"], sections: [{ id: "hero" }], license: { gateStatus: "VERIFIED_APPROVED", commercialUsePermitted: true } },
    "tpl-new-approved": { version: "3.2.0", framework: "React", supportedDomains: ["professional"], sections: [{ id: "work" }], license: { gateStatus: "VERIFIED_APPROVED", commercialUsePermitted: true } },
    "tpl-not-ready": { version: "1.0.0", framework: "React", supportedDomains: ["business"], sections: [], license: { gateStatus: "VERIFIED_APPROVED", commercialUsePermitted: true } },
  };
  const catalog = buildIntegratedTemplateCatalog(registry, {
    loadManifest: (id) => manifests[id],
    hasAdapter: (id) => Boolean(manifests[id]),
  });

  assert.equal(catalog.length, 3);
  assert.equal(catalog[0].selectable, true);
  assert.equal(catalog[0].renderMode, "oci-artifact");
  assert.deepEqual(catalog[0].approvedDomains, ["student"]);
  assert.equal(catalog[1].version, "3.2.0");
  assert.deepEqual(catalog[1].supportedDomains, ["professional"]);
  assert.deepEqual(catalog[1].approvedDomains, ["professional"]);
  assert.equal(catalog[2].selectable, false);
});

test("catalog fails closed when registry version and canonical manifest disagree", () => {
  const catalog = buildIntegratedTemplateCatalog({ templates: [
    { id: "tpl-version-drift", name: "Version drift", version: "1.0.0", integrationStatus: "READY", license: { gateStatus: "VERIFIED_APPROVED", commercialUsePermitted: true } },
  ] }, {
    loadManifest: () => ({ version: "1.0.1", supportedDomains: ["student"], sections: [], license: { gateStatus: "VERIFIED_APPROVED", commercialUsePermitted: true } }),
    hasAdapter: () => true,
  });
  assert.equal(catalog[0].integrationStatus, "unavailable");
  assert.equal(catalog[0].selectable, false);
});

test("catalog fails closed on unverified licenses and excludes quarantined direct templates", () => {
  const registry = { templates: [
    { id: "tpl-unlicensed", version: "1.0.0", integrationStatus: "READY", license: { gateStatus: "LICENSE_REVIEW_REQUIRED", commercialUsePermitted: false } },
    { id: "tpl-direct", version: "1.0.0", renderMode: "nextjs-direct", integrationStatus: "READY", license: { gateStatus: "VERIFIED_APPROVED", commercialUsePermitted: true } },
  ], domainCatalog: { student: { approvedTemplates: ["tpl-unlicensed", "tpl-direct"] } } };
  const manifests = {
    "tpl-unlicensed": { version: "1.0.0", framework: "React", supportedDomains: ["student"], sections: [], license: { gateStatus: "LICENSE_REVIEW_REQUIRED", commercialUsePermitted: false } },
    "tpl-direct": { version: "1.0.0", framework: "Next.js", supportedDomains: ["student"], sections: [], renderMode: "nextjs-direct", license: { gateStatus: "VERIFIED_APPROVED", commercialUsePermitted: true } },
  };
  const catalog = buildIntegratedTemplateCatalog(registry, {
    loadManifest: (id) => manifests[id],
    hasAdapter: (id) => id === "tpl-unlicensed",
  });

  assert.equal(catalog[0].selectable, false);
  assert.equal(catalog[1].renderMode, "nextjs-direct");
  assert.equal(catalog[1].selectable, false, "direct rendering requires the registry runtime marker too");
});

test("live registry exposes the twelve approved OCI and direct templates", () => {
  const catalog = loadIntegratedTemplateCatalog();
  const selectable = catalog.filter((template) => template.selectable);
  const ids = selectable.map((template) => template.id).sort();

  const expectedIds = [
    "tpl-devfolio",
    "tpl-devportfolio",
    "tpl-magicui-core",
    "tpl-mayank-vite",
    "tpl-minimal-portfolio",
    "tpl-my-website",
    "tpl-portfolio-next",
    "tpl-ryan-modular",
    "tpl-said-dev",
    "tpl-soumya-particle",
    "tpl-yuji-mui",
    "tpl-lrc-portfolio",
  ].sort();

  assert.deepEqual(ids, expectedIds);
  assert.equal(new Set(ids).size, 12, "the shared catalog must not duplicate selectable IDs");
  assert.equal(selectable.filter((template) => template.renderMode === "oci-artifact").length, 3);
  assert.equal(selectable.filter((template) => template.renderMode === "nextjs-direct").length, 9);
  assert.equal(catalog.find((template) => template.id === "tpl-portfolio-next")?.selectable, true);
  assert.ok(catalog.find((template) => template.id === "tpl-my-website")?.approvedDomains.includes("student"));
});

test("template API returns the twelve selectable entries once with render metadata", async () => {
  const response = await getTemplateCatalog(new Request("http://localhost/api/templates"));
  const body = await response.json();
  const selectable = body.templates.filter((template) => template.selectable === true);
  const ids = selectable.map((template) => template.id).sort();

  const expectedIds = [
    "tpl-devfolio",
    "tpl-devportfolio",
    "tpl-magicui-core",
    "tpl-mayank-vite",
    "tpl-minimal-portfolio",
    "tpl-my-website",
    "tpl-portfolio-next",
    "tpl-ryan-modular",
    "tpl-said-dev",
    "tpl-soumya-particle",
    "tpl-yuji-mui",
    "tpl-lrc-portfolio",
  ].sort();

  assert.equal(response.status, 200);
  assert.match(response.headers.get("cache-control"), /no-store/);
  assert.deepEqual(ids, expectedIds);
  assert.equal(new Set(ids).size, 12);
  assert.equal(selectable.find((template) => template.id === "tpl-minimal-portfolio")?.renderMode, "nextjs-direct");
  assert.equal(selectable.find((template) => template.id === "tpl-devportfolio")?.renderMode, "oci-artifact");
  assert.equal(body.templates.find((template) => template.id === "tpl-portfolio-next")?.selectable, true);
});
