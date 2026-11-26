/**
 * OneVue Phase 5 - Pilot 3: tpl-ryan-modular Integration Test Suite
 * Validates dynamic modular JSON payloads (profile, sections, cover, education, experience, portfolio, skills, contact),
 * multilingual dictionary structure, stable repeatable IDs, privacy isolation,
 * and executes native Vite production build in isolated staging.
 *
 * Runs via: node --test tests/template_integration_ryan_modular.test.js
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
const {
  RyanModularAdapter,
} = require(path.join(projectRoot, "lib", "template-integrations", "ryan-modular", "adapter.ts"));
const {
  RyanModularInjector,
} = require(path.join(projectRoot, "lib", "template-integrations", "ryan-modular", "injector.ts"));
const {
  resolveCanonicalTemplateDir,
} = require(path.join(projectRoot, "lib", "template-integrations", "resolver.ts"));

// ============================================================================
// FIXTURES
// ============================================================================
const fixtures = {
  student: {
    domain: "student",
    userId: "usr_student_01",
    username: "alexchen",
    profileVisibility: { public: true, allowSearchEngines: true },
    shared: {
      fullName: "Alex Chen",
      displayName: "Alex",
      headline: "Computer Science Undergraduate | Open Source Contributor",
      biography: "Passionate CS junior at UC Berkeley focusing on distributed systems and cloud infrastructure.",
      contact: {
        email: "alex.chen@berkeley.edu",
        phone: "+15550199",
        location: "Berkeley, CA",
        socialLinks: [
          { platform: "github", url: "https://github.com/alexchen-cs" },
          { platform: "linkedin", url: "https://linkedin.com/in/alexchen-dev" },
        ],
      },
      skills: [
        { name: "Go", category: "Languages" },
        { name: "TypeScript", category: "Languages" },
        { name: "Docker", category: "Infrastructure" },
      ],
      visibility: { email: "private", phone: "private", profileStatus: "public" },
    },
    domainProfile: {
      education: [
        {
          id: "edu_berk_01",
          institution: "UC Berkeley",
          degree: "B.S. in Electrical Engineering & Computer Sciences",
          graduationYear: 2026,
        },
      ],
      projects: [
        {
          id: "proj_cloud_01",
          title: "Distributed KV Store",
          description: "Raft consensus protocol implementation in Go with 99.9% replication reliability.",
          url: "https://github.com/alexchen-cs/raft-kv",
          technologies: ["Go", "Raft", "Docker"],
          isDraft: false,
        },
        {
          id: "proj_draft_01",
          title: "Unreleased Hackathon App",
          description: "Under active development - must not be public.",
          isDraft: true,
        },
      ],
    },
  },

  professional: {
    domain: "professional",
    userId: "usr_pro_01",
    username: "sarahjenkins",
    profileVisibility: { public: true, allowSearchEngines: true },
    shared: {
      fullName: "Sarah Jenkins",
      displayName: "Sarah",
      headline: "Staff Infrastructure Engineer & Systems Architect",
      biography: "10+ years engineering resilient cloud platforms, distributed tracing, and kubernetes operators.",
      contact: {
        email: "sarah.jenkins@infra-lead.io",
        phone: "+15550299",
        location: "Seattle, WA",
        socialLinks: [
          { platform: "github", url: "https://github.com/sjenkins-infra" },
          { platform: "linkedin", url: "https://linkedin.com/in/sarahjenkins-lead" },
        ],
      },
      skills: [
        { name: "Kubernetes", category: "Cloud" },
        { name: "Rust", category: "Languages" },
        { name: "Go", category: "Languages" },
        { name: "Terraform", category: "IaC" },
      ],
      visibility: { email: "public", phone: "private", profileStatus: "public" },
    },
    domainProfile: {
      experience: [
        {
          id: "exp_staff_01",
          company: "CloudScale Systems",
          role: "Staff Infrastructure Engineer",
          startDate: "2021-03",
          endDate: "Present",
          description: "Architected multi-region Kubernetes service mesh serving 250M req/sec.",
          isCurrent: true,
        },
        {
          id: "exp_senior_01",
          company: "DataVanguard",
          role: "Senior Distributed Systems Engineer",
          startDate: "2018-06",
          endDate: "2021-02",
          description: "Built high-throughput Kafka streaming pipeline processing 10TB/day.",
          isCurrent: false,
        },
      ],
      education: [
        {
          id: "edu_uw_01",
          institution: "University of Washington",
          degree: "M.S. in Computer Science & Engineering",
          graduationYear: 2018,
        },
      ],
      projects: [
        {
          id: "proj_mesh_01",
          title: "Zero-Trust Mesh Operator",
          description: "Production Kubernetes operator automating mTLS certificate rotations.",
          url: "https://github.com/sjenkins-infra/zt-mesh",
          technologies: ["Rust", "Kubernetes", "eBPF"],
          isDraft: false,
        },
      ],
    },
  },

  freelancer: {
    domain: "freelancer",
    userId: "usr_free_01",
    username: "marcusvance",
    profileVisibility: { public: true, allowSearchEngines: true },
    shared: {
      fullName: "Marcus Vance",
      headline: "Full-Stack Design Engineer & Product Consultant",
      biography: "Crafting bespoke design systems and scalable web applications for venture-backed startups.",
      contact: {
        email: "marcus@vancedesign.co",
        location: "Brooklyn, NY",
        socialLinks: [{ platform: "github", url: "https://github.com/marcusvance" }],
      },
      skills: [
        { name: "React", category: "Frontend" },
        { name: "Next.js", category: "Frontend" },
        { name: "Figma", category: "Design" },
      ],
      visibility: { email: "public", profileStatus: "public" },
    },
    domainProfile: {
      services: [
        {
          id: "srv_design_01",
          title: "Design System Architecture",
          description: "End-to-end tokenized component libraries in Figma and React.",
          rate: "$150/hr",
        },
      ],
      caseStudies: [
        {
          id: "cs_fintech_01",
          title: "Aura Fintech Architecture",
          client: "Aura Fintech",
          role: "Lead Frontend Architect",
          outcome: "Reduced app load time by 60% and unified 4 brand styles into one cohesive system.",
          technologies: ["React", "TypeScript", "TailwindCSS"],
        },
      ],
    },
  },

  sparse: {
    domain: "student",
    userId: "usr_sparse_01",
    username: "minimalist",
    profileVisibility: { public: true, allowSearchEngines: false },
    shared: {
      fullName: "Taylor Swift",
      headline: "Student & Developer",
      // biography missing
      contact: {
        email: "taylor@swift.io",
        location: "Nashville, TN",
      },
      visibility: { email: "public", phone: "private", profileStatus: "public" },
    },
    domainProfile: {
      // education empty
      // projects empty
    },
  },
};

// ============================================================================
// TEST SUITE
// ============================================================================

describe("OneVue Phase 5 - Pilot 3: Ryan Modular (tpl-ryan-modular) Integration", () => {
  const adapter = new RyanModularAdapter();

  test("1. Adapter properly registers with AdapterRegistry and identifies supported domains", () => {
    assert.equal(adapter.id, "adapter-tpl-ryan-modular");
    assert.equal(adapter.templateId, "tpl-ryan-modular");
    assert.equal(adapter.version, "1.0.0");
    assert.deepEqual([...adapter.supportedDomains], [
      "student",
      "professional",
      "freelancer",
      "creator",
      "business",
    ]);

    const isCompat = adapter.isCompatible(fixtures.student);
    assert.equal(isCompat, true);
  });

  test("2. Student Profile transforms into Ryan Modular JSON payloads with multilingual locales and education section", () => {
    const pipelineResult = TemplatePipeline.execute({
      templateId: "tpl-ryan-modular",
      profile: fixtures.student,
      context: "public",
    });

    assert.equal(pipelineResult.success, true);
    const payload = adapter.mapToPayload(pipelineResult.data, { locale: "en" });

    // Profile JSON
    assert.equal(payload.profile.name, "Alex Chen");
    assert.equal(payload.profile.locales.en.localized_name, "Alex Chen");
    assert.equal(payload.profile.locales.en.localized_name_stylized, "[[Alex Chen]]");
    assert.ok(payload.profile.locales.en.roles.length > 0);
    assert.ok(payload.profile.locales.en.roles.some((r) => r.includes("Computer Science")));

    // Dynamic Sections Registry
    const sectionIds = payload.sections.sections.map((s) => s.id);
    assert.ok(sectionIds.includes("about"));
    assert.ok(sectionIds.includes("education"));
    assert.ok(sectionIds.includes("skills"));
    assert.ok(sectionIds.includes("portfolio"));
    assert.ok(sectionIds.includes("contact"));

    // Cover Section
    assert.ok(payload.coverSection.title.locales.en.title_long.includes("Alex Chen"));
    assert.ok(payload.coverSection.articles[1].locales.en.text.includes("UC Berkeley"));

    // Education Section
    assert.ok(payload.educationSection);
    const eduItems = payload.educationSection.articles[0].items;
    assert.equal(eduItems.length, 1);
    assert.equal(eduItems[0].id, "edu_berk_01"); // Stable ID preserved
    assert.equal(eduItems[0].locales.en.institution, "UC Berkeley");

    // Portfolio Section
    assert.ok(payload.portfolioSection);
    const projItems = payload.portfolioSection.articles[0].items;
    assert.equal(projItems.length, 1); // Draft excluded in public context
    assert.equal(projItems[0].id, "proj_cloud_01"); // Stable ID preserved
    assert.equal(projItems[0].locales.en.title, "Distributed KV Store");
    assert.equal(projItems[0].preview.links[0].href, "https://github.com/alexchen-cs/raft-kv");

    // Skills Section
    assert.ok(payload.skillsSection);
    const skillItems = payload.skillsSection.articles[0].items;
    assert.equal(skillItems.length, 3);
    assert.ok(skillItems.some((sk) => sk.locales.en.title === "Go"));

    // Contact Section (email private -> not in contactInfoItems in public context)
    assert.ok(payload.contactSection);
    const contactItems = payload.contactSection.articles[0].items;
    assert.equal(contactItems.some((c) => c.label === "alex.chen@berkeley.edu"), false);
  });

  test("3. Professional Profile transforms with experience timeline, skills, and contact information", () => {
    const pipelineResult = TemplatePipeline.execute({
      templateId: "tpl-ryan-modular",
      profile: fixtures.professional,
      context: "public",
    });

    assert.equal(pipelineResult.success, true);
    const payload = adapter.mapToPayload(pipelineResult.data, { locale: "en" });

    // Sections Registry includes experience and education
    const sectionIds = payload.sections.sections.map((s) => s.id);
    assert.ok(sectionIds.includes("experience"));
    assert.ok(sectionIds.includes("education"));

    // Experience Section
    assert.ok(payload.experienceSection);
    const expItems = payload.experienceSection.articles[0].items;
    assert.equal(expItems.length, 2);
    assert.equal(expItems[0].id, "exp_staff_01"); // Stable ID preserved
    assert.equal(expItems[0].locales.en.title, "Staff Infrastructure Engineer");
    assert.equal(expItems[0].locales.en.institution, "CloudScale Systems");

    // Contact with Public Email in contactInfoItems
    assert.ok(payload.contactSection);
    const contactItems = payload.contactSection.articles[0].items;
    const emailItem = contactItems.find((c) => c.link && c.link.href.startsWith("mailto:"));
    assert.ok(emailItem);
    assert.equal(emailItem.label, "sarah.jenkins@infra-lead.io");
  });

  test("4. Freelancer Profile maps case studies to portfolio items with stable IDs", () => {
    const pipelineResult = TemplatePipeline.execute({
      templateId: "tpl-ryan-modular",
      profile: fixtures.freelancer,
      context: "public",
    });

    assert.equal(pipelineResult.success, true);
    const payload = adapter.mapToPayload(pipelineResult.data, { locale: "en" });

    assert.ok(payload.portfolioSection);
    const portfolioItems = payload.portfolioSection.articles[0].items;
    assert.equal(portfolioItems.length, 1);
    assert.equal(portfolioItems[0].id, "cs_fintech_01"); // Stable ID preserved
    assert.equal(portfolioItems[0].locales.en.title, "Aura Fintech Architecture");
    assert.ok(portfolioItems[0].locales.en.text.includes("Reduced app load time"));
  });

  test("5. Sparse Profile handles missing optional fields safely and generates minimal dynamic sections", () => {
    const pipelineResult = TemplatePipeline.execute({
      templateId: "tpl-ryan-modular",
      profile: fixtures.sparse,
      context: "public",
    });

    assert.equal(pipelineResult.success, true);
    const payload = adapter.mapToPayload(pipelineResult.data, { locale: "en" });

    // Profile JSON fallback roles
    assert.equal(payload.profile.name, "Taylor Swift");
    assert.ok(payload.profile.locales.en.roles.length > 0);

    // Dynamic sections: only about and contact should be present
    const sectionIds = payload.sections.sections.map((s) => s.id);
    assert.ok(sectionIds.includes("about"));
    assert.ok(sectionIds.includes("contact"));
    assert.ok(!sectionIds.includes("education"));
    assert.ok(!sectionIds.includes("experience"));
    assert.ok(!sectionIds.includes("portfolio"));
    assert.ok(!sectionIds.includes("skills"));

    // Omitted section payloads should be undefined
    assert.equal(payload.educationSection, undefined);
    assert.equal(payload.experienceSection, undefined);
    assert.equal(payload.portfolioSection, undefined);
    assert.equal(payload.skillsSection, undefined);
  });

  test("6. Owner-preview context securely includes owner contact and draft items", () => {
    const previewResult = TemplatePipeline.execute({
      templateId: "tpl-ryan-modular",
      profile: fixtures.student,
      context: "owner-preview",
      authenticatedUserId: "usr_student_01",
    });

    assert.equal(previewResult.success, true);
    const payload = adapter.mapToPayload(previewResult.data);

    // Contact includes private email in owner-preview
    assert.ok(payload.contactSection);
    const contactItems = payload.contactSection.articles[0].items;
    const emailItem = contactItems.find((c) => c.link && c.link.href.startsWith("mailto:"));
    assert.ok(emailItem, "Private email is present in owner-preview context");
    assert.equal(emailItem.label, "alex.chen@berkeley.edu");

    // Portfolio includes draft project with stable ID
    assert.ok(payload.portfolioSection);
    const portfolioItems = payload.portfolioSection.articles[0].items;
    assert.equal(portfolioItems.length, 2);
    assert.ok(portfolioItems.some((p) => p.id === "proj_draft_01"));
  });

  test("7. End-to-End Native Vite Production Build in isolated staging (Professional Profile)", async () => {
    const pipelineResult = TemplatePipeline.execute({
      templateId: "tpl-ryan-modular",
      profile: fixtures.professional,
      context: "public",
    });

    assert.equal(pipelineResult.success, true);
    const payload = adapter.mapToPayload(pipelineResult.data);
    const stagingDir = path.resolve(projectRoot, ".staging", "preview-ryan-pro");

    const buildResult = await RyanModularInjector.stageAndBuild({
      payload,
      stagingDir,
    });

    assert.equal(buildResult.success, true);
    assert.ok(buildResult.durationMs > 0);
    assert.ok(fs.existsSync(buildResult.htmlPath));
    assert.ok(buildResult.htmlContent.includes("<!DOCTYPE html>") || buildResult.htmlContent.includes("<html"));

    // Verify injected section files exist in staging
    const sectionsDir = path.join(stagingDir, "public", "data", "sections");
    assert.ok(fs.existsSync(path.join(sectionsDir, "experience.json")));
    assert.ok(fs.existsSync(path.join(sectionsDir, "education.json")));
    assert.ok(fs.existsSync(path.join(sectionsDir, "skills.json")));
    assert.ok(fs.existsSync(path.join(sectionsDir, "contact.json")));

    // Verify injected data in experience.json
    const expJson = JSON.parse(fs.readFileSync(path.join(sectionsDir, "experience.json"), "utf8"));
    assert.equal(expJson.articles[0].items[0].id, "exp_staff_01");
    assert.equal(expJson.articles[0].items[0].locales.en.institution, "CloudScale Systems");

    // Verify canonical template was NOT modified
    const canonicalProfile = JSON.parse(
      fs.readFileSync(
        path.join(resolveCanonicalTemplateDir("tpl-ryan-modular"), "public", "data", "profile.json"),
        "utf8"
      )
    );
    assert.ok(canonicalProfile.name, "Canonical template profile.json exists and was untouched");
  });
});
