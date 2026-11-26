/**
 * OneVue Phase 5 - Pilot 1: tpl-devportfolio Integration Test Suite
 * Validates dynamic siteConfig mapping, stable IDs, privacy, empty section handling,
 * and executes native Astro production build in isolated staging.
 *
 * Runs via: node --test tests/template_integration_devportfolio.test.js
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
  DevPortfolioAdapter,
} = require(path.join(projectRoot, "lib", "template-integrations", "devportfolio", "adapter.ts"));
const {
  DevPortfolioInjector,
} = require(path.join(projectRoot, "lib", "template-integrations", "devportfolio", "injector.ts"));
const {
  resolveCanonicalTemplateDir,
} = require(path.join(projectRoot, "lib", "template-integrations", "resolver.ts"));

// ============================================================================
// REALISTIC PROFILE FIXTURES ACROSS SUPPORTED DOMAINS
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
      headline: "Computer Science Undergraduate & Open Source Contributor",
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
        { name: "Kubernetes", category: "Infrastructure" },
      ],
      visibility: { email: "private", phone: "private", profileStatus: "public" },
    },
    domainProfile: {
      education: [
        {
          id: "edu_berk_01",
          institution: "UC Berkeley",
          degree: "B.S. in Electrical Engineering & Computer Sciences",
          fieldOfStudy: "Computer Science",
          graduationYear: 2026,
          achievements: ["Dean's Honors List 2023-2024", "Regents Scholar"],
        },
      ],
      projects: [
        {
          id: "proj_cloud_01",
          title: "Distributed KV Store",
          description: "Raft consensus protocol implementation in Go with 99.9% replication reliability.",
          url: "https://github.com/alexchen-cs/raft-kv",
          technologies: ["Go", "Raft", "gRPC", "Docker"],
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
    userId: "usr_pro_02",
    username: "sarahjenkins",
    profileVisibility: { public: true, allowSearchEngines: true },
    shared: {
      fullName: "Sarah Jenkins",
      displayName: "Sarah Jenkins",
      headline: "Staff Cloud Systems Architect",
      biography: "12+ years building resilient microservices and distributed data platforms at enterprise scale.",
      contact: {
        email: "sarah.jenkins@cloudscale.io",
        phone: "+15550288",
        location: "Seattle, WA",
        socialLinks: [
          { platform: "github", url: "https://github.com/sjenkins-cloud" },
          { platform: "linkedin", url: "https://linkedin.com/in/sarahjenkins-staff" },
          { platform: "twitter", url: "https://x.com/sjenkins_cloud" },
        ],
      },
      skills: [
        { name: "Kubernetes", category: "Cloud" },
        { name: "Rust", category: "Languages" },
        { name: "Go", category: "Languages" },
        { name: "AWS", category: "Cloud" },
      ],
      visibility: { email: "public", phone: "private", profileStatus: "public" },
    },
    domainProfile: {
      experience: [
        {
          id: "exp_staff_01",
          title: "Staff Cloud Architect",
          company: "CloudScale Systems",
          startDate: "2021-03",
          current: true,
          responsibilities: [
            "Architected multi-region event mesh processing 2.5B events daily",
            "Reduced cloud infrastructure costs by $1.8M annually",
            "Mentored 14 senior engineers across 3 timezones",
          ],
        },
        {
          id: "exp_sr_02",
          title: "Senior Infrastructure Engineer",
          company: "Nexus Technologies",
          startDate: "2017-06",
          endDate: "2021-02",
          current: false,
          responsibilities: [
            "Designed automated zero-downtime deployment pipelines for 80+ microservices",
            "Improved 99th percentile API latency from 450ms to 65ms",
          ],
        },
      ],
      education: [
        {
          id: "edu_uw_01",
          institution: "University of Washington",
          degree: "M.S. in Computer Science & Engineering",
          graduationYear: 2016,
        },
      ],
      projects: [
        {
          id: "proj_mesh_01",
          title: "EventPulse Service Mesh",
          description: "High-throughput eBPF-powered network observability sidecar for Kubernetes.",
          url: "https://github.com/sjenkins-cloud/eventpulse",
          technologies: ["Rust", "eBPF", "Kubernetes", "gRPC"],
        },
      ],
    },
  },

  freelancer: {
    domain: "freelancer",
    userId: "usr_free_03",
    username: "marcusvance",
    profileVisibility: { public: true, allowSearchEngines: true },
    shared: {
      fullName: "Marcus Vance",
      displayName: "Marcus",
      headline: "Senior Full-Stack Product Consultant",
      biography: "Helping seed and Series-A startups design and ship high-converting web applications.",
      contact: {
        email: "marcus@vancestudios.design",
        socialLinks: [
          { platform: "github", url: "https://github.com/marcusvance" },
          { platform: "linkedin", url: "https://linkedin.com/in/marcusvance-consulting" },
        ],
      },
      skills: [
        { name: "React", category: "Frontend" },
        { name: "Next.js", category: "FullStack" },
        { name: "TypeScript", category: "Languages" },
      ],
      visibility: { email: "public", phone: "private", profileStatus: "public" },
    },
    domainProfile: {
      services: [
        {
          id: "srv_mvp_01",
          title: "Full-Stack MVP Development",
          description: "From concept to production launch in 4-6 weeks.",
          deliverables: ["Next.js Architecture", "Database Setup", "Stripe Integration"],
        },
      ],
      portfolio: [
        {
          id: "port_fintech_01",
          title: "FinFlow Analytics Dashboard",
          client: "FinFlow Technologies",
          description: "Real-time treasury management dashboard with instant settlement visualization.",
          url: "https://finflow-demo.vancestudios.design",
          tags: ["React", "TypeScript", "TailwindCSS"],
        },
      ],
    },
  },

  sparse: {
    domain: "student",
    userId: "usr_sparse_04",
    username: "minimalist",
    profileVisibility: { public: true },
    shared: {
      fullName: "Jordan Lee",
      displayName: "Jordan",
      headline: "Software Engineering Student",
      // Optional biography intentionally omitted
      contact: {
        email: "jordan@example.com",
      },
      visibility: { email: "private", phone: "private", profileStatus: "public" },
    },
    domainProfile: {
      education: [],
      projects: [],
      skills: [],
    },
  },
};

describe("OneVue Phase 5 - Pilot 1: DevPortfolio (tpl-devportfolio) Integration", () => {
  const adapter = new DevPortfolioAdapter();

  test("1. Adapter properly registers with AdapterRegistry and identifies supported domains", () => {
    assert.equal(adapter.templateId, "tpl-devportfolio");
    assert.equal(adapter.version, "1.0.0");
    assert.deepEqual(adapter.supportedDomains, ["student", "professional", "creator", "freelancer"]);
  });

  test("2. Student Profile transforms into valid DevPortfolio siteConfig with stable IDs", () => {
    const pipelineResult = TemplatePipeline.execute({
      templateId: "tpl-devportfolio",
      profile: fixtures.student,
      context: "public",
    });

    assert.equal(pipelineResult.success, true);
    assert.equal(pipelineResult.data.templateId, "tpl-devportfolio");

    const siteConfig = adapter.mapToSiteConfig(pipelineResult.data, { locale: "en" });

    // Header & Hero fields
    assert.equal(siteConfig.name, "Alex Chen");
    assert.equal(siteConfig.title, "Computer Science Undergraduate & Open Source Contributor");
    assert.equal(siteConfig.aboutMe, "Passionate CS junior at UC Berkeley focusing on distributed systems and cloud infrastructure.");
    assert.equal(siteConfig.locale, "en");

    // Social & Privacy (email is private in student fixture)
    assert.equal(siteConfig.social.email, undefined); // Private contact stripped in public mode!
    assert.equal(siteConfig.social.github, "https://github.com/alexchen-cs");
    assert.equal(siteConfig.social.linkedin, "https://linkedin.com/in/alexchen-dev");

    // Skills
    assert.deepEqual(siteConfig.skills, ["Go", "TypeScript", "Docker", "Kubernetes"]);

    // Projects & Stable Repeatable IDs
    assert.equal(siteConfig.projects.length, 1); // Draft project was purged!
    assert.equal(siteConfig.projects[0].id, "proj_cloud_01"); // Stable record ID preserved!
    assert.equal(siteConfig.projects[0].name, "Distributed KV Store");
    assert.equal(siteConfig.projects[0].link, "https://github.com/alexchen-cs/raft-kv");
    assert.deepEqual(siteConfig.projects[0].skills, ["Go", "Raft", "gRPC", "Docker"]);

    // Education & Stable Repeatable IDs
    assert.equal(siteConfig.education.length, 1);
    assert.equal(siteConfig.education[0].id, "edu_berk_01"); // Stable record ID preserved!
    assert.equal(siteConfig.education[0].school, "UC Berkeley");
    assert.equal(
      siteConfig.education[0].degree,
      "B.S. in Electrical Engineering & Computer Sciences in Computer Science"
    );

    // Empty Experience
    assert.deepEqual(siteConfig.experience, []);
  });

  test("3. Professional Profile transforms into valid siteConfig with experience timeline", () => {
    const pipelineResult = TemplatePipeline.execute({
      templateId: "tpl-devportfolio",
      profile: fixtures.professional,
      context: "public",
    });

    assert.equal(pipelineResult.success, true);

    const siteConfig = adapter.mapToSiteConfig(pipelineResult.data);

    assert.equal(siteConfig.name, "Sarah Jenkins");
    assert.equal(siteConfig.title, "Staff Cloud Systems Architect");
    assert.equal(siteConfig.social.email, "sarah.jenkins@cloudscale.io"); // Public email preserved
    assert.equal(siteConfig.social.twitter, "https://x.com/sjenkins_cloud");
    assert.equal(siteConfig.social.github, "https://github.com/sjenkins-cloud");

    // Experience entries
    assert.equal(siteConfig.experience.length, 2);
    assert.equal(siteConfig.experience[0].id, "exp_staff_01"); // Stable ID preserved
    assert.equal(siteConfig.experience[0].company, "CloudScale Systems");
    assert.equal(siteConfig.experience[0].title, "Staff Cloud Architect");
    assert.ok(siteConfig.experience[0].bullets.length >= 1);

    assert.equal(siteConfig.experience[1].id, "exp_sr_02");
    assert.equal(siteConfig.experience[1].company, "Nexus Technologies");

    // Education entry
    assert.equal(siteConfig.education.length, 1);
    assert.equal(siteConfig.education[0].id, "edu_uw_01");
    assert.equal(siteConfig.education[0].school, "University of Washington");
  });

  test("4. Freelancer Profile maps case studies to projects section with stable IDs", () => {
    const pipelineResult = TemplatePipeline.execute({
      templateId: "tpl-devportfolio",
      profile: fixtures.freelancer,
      context: "public",
    });

    assert.equal(pipelineResult.success, true);
    const siteConfig = adapter.mapToSiteConfig(pipelineResult.data);

    assert.equal(siteConfig.name, "Marcus Vance");
    assert.equal(siteConfig.projects.length, 1);
    assert.equal(siteConfig.projects[0].id, "port_fintech_01"); // Stable ID preserved
    assert.equal(siteConfig.projects[0].name, "FinFlow Analytics Dashboard");
    assert.equal(siteConfig.projects[0].link, "https://finflow-demo.vancestudios.design");
  });

  test("5. Sparse Profile handles missing optional biography, projects, experience, and education safely", () => {
    // Tests direct adapter transformation with omitted optional fields
    const sparseData = {
      version: "2.0",
      domain: "student",
      templateId: "tpl-devportfolio",
      identity: {
        username: "minimalist",
        fullName: "Jordan Lee",
        displayName: "Jordan",
        headline: "Software Engineering Student",
        // Optional biography intentionally omitted
      },
      contact: {
        socialLinks: [],
      },
      skills: [],
      languages: [],
      sections: [],
      customization: {
        accentColor: "#1d4ed8",
        themeMode: "light",
        fontFamily: "IBM Plex Mono",
        visibleSectionIds: [],
        sectionOrder: [],
      },
      seo: {
        title: "Jordan Lee",
        description: "Software Engineering Student",
      },
    };

    const siteConfig = adapter.mapToSiteConfig(sparseData);

    // Mandatory Correction 1: Preserves undefined for missing optional bio, never empty string
    assert.equal(siteConfig.aboutMe, undefined);
    assert.deepEqual(siteConfig.projects, []);
    assert.deepEqual(siteConfig.experience, []);
    assert.deepEqual(siteConfig.education, []);
    assert.deepEqual(siteConfig.skills, []);
  });

  test("6. Owner-preview context securely includes owner contact and draft items", () => {
    const pipelineResult = TemplatePipeline.execute({
      templateId: "tpl-devportfolio",
      profile: fixtures.student,
      context: "owner-preview",
      authenticatedUserId: "usr_student_01",
    });

    assert.equal(pipelineResult.success, true);
    const siteConfig = adapter.mapToSiteConfig(pipelineResult.data);

    // In owner-preview, owner can preview their private email and draft projects
    assert.equal(siteConfig.social.email, "alex.chen@berkeley.edu");
    assert.equal(siteConfig.projects.length, 2); // Includes draft project for owner!
    assert.ok(siteConfig.projects.some((p) => p.id === "proj_draft_01"));
  });

  test("7. End-to-End Native Astro Production Build in isolated staging (Student Profile)", async () => {
    const stagingDir = path.resolve(projectRoot, ".staging", "preview-devportfolio-student");

    // Clean previous run if present
    if (fs.existsSync(stagingDir)) {
      fs.rmSync(stagingDir, { recursive: true, force: true });
    }

    const pipelineResult = TemplatePipeline.execute({
      templateId: "tpl-devportfolio",
      profile: fixtures.student,
      context: "public",
    });

    const siteConfig = adapter.mapToSiteConfig(pipelineResult.data);

    const buildResult = await DevPortfolioInjector.stageAndBuild({
      config: siteConfig,
      stagingDir,
    });

    assert.equal(buildResult.success, true);
    assert.ok(fs.existsSync(buildResult.htmlPath));

    // Verify dynamic content reached the rendered HTML DOM
    const html = buildResult.htmlContent;
    assert.ok(html.includes("Alex Chen"), "Rendered HTML contains dynamic name");
    assert.ok(
      html.includes("Computer Science Undergraduate"),
      "Rendered HTML contains dynamic headline"
    );
    assert.ok(
      html.includes("Passionate CS junior at UC Berkeley"),
      "Rendered HTML contains dynamic biography"
    );
    assert.ok(
      html.includes("Distributed KV Store"),
      "Rendered HTML contains dynamic project title"
    );
    assert.ok(
      html.includes("UC Berkeley"),
      "Rendered HTML contains dynamic education institution"
    );

    // Verify empty experience section collapsed
    assert.ok(
      !html.includes('id="experience"'),
      "Experience section cleanly collapsed when items empty"
    );

    // Verify canonical template was NOT modified
    const canonicalConfig = fs.readFileSync(
      path.join(resolveCanonicalTemplateDir("tpl-devportfolio"), "src", "config.ts"),
      "utf8"
    );
    assert.ok(
      canonicalConfig.includes("Ryan Fitzgerald"),
      "Canonical template source config remained completely untouched!"
    );
  });

  test("8. End-to-End Native Astro Production Build in isolated staging (Professional Profile)", async () => {
    const stagingDir = path.resolve(projectRoot, ".staging", "preview-devportfolio-pro");

    if (fs.existsSync(stagingDir)) {
      fs.rmSync(stagingDir, { recursive: true, force: true });
    }

    const pipelineResult = TemplatePipeline.execute({
      templateId: "tpl-devportfolio",
      profile: fixtures.professional,
      context: "public",
    });

    const siteConfig = adapter.mapToSiteConfig(pipelineResult.data);

    const buildResult = await DevPortfolioInjector.stageAndBuild({
      config: siteConfig,
      stagingDir,
    });

    assert.equal(buildResult.success, true);
    assert.ok(fs.existsSync(buildResult.htmlPath));

    const html = buildResult.htmlContent;
    assert.ok(html.includes("Sarah Jenkins"), "Rendered HTML contains pro name");
    assert.ok(html.includes("Staff Cloud Systems Architect"), "Rendered HTML contains pro headline");
    assert.ok(html.includes("CloudScale Systems"), "Rendered HTML contains pro company");
    assert.ok(html.includes("EventPulse Service Mesh"), "Rendered HTML contains pro project");
    assert.ok(html.includes('id="experience"'), "Experience section is rendered for pro");
  });
});
