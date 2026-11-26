/**
 * OneVue Phase 5 - Pilot 2: tpl-mayank-vite Integration Test Suite
 * Validates dynamic JSON payloads (9 files), dynamic routes, stable IDs, privacy,
 * and executes native Vite production build in isolated staging.
 *
 * Runs via: node --test tests/template_integration_mayank_vite.test.js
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
  MayankViteAdapter,
} = require(path.join(projectRoot, "lib", "template-integrations", "mayank-vite", "adapter.ts"));
const {
  MayankViteInjector,
} = require(path.join(projectRoot, "lib", "template-integrations", "mayank-vite", "injector.ts"));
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
    userId: "usr_pro_02",
    username: "sarahjenkins",
    profileVisibility: { public: true, allowSearchEngines: true },
    shared: {
      fullName: "Sarah Jenkins",
      displayName: "Sarah Jenkins",
      headline: "Staff Cloud Systems Architect | Infrastructure Lead",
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
          technologies: ["Rust", "Kubernetes"],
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
          deliverables: ["Next.js Architecture", "Database Setup"],
        },
      ],
      portfolio: [
        {
          id: "port_fintech_01",
          title: "FinFlow Analytics Dashboard",
          client: "FinFlow Technologies",
          description: "Real-time treasury management dashboard.",
          url: "https://finflow-demo.vancestudios.design",
          tags: ["React", "TypeScript"],
        },
      ],
    },
  },
};

describe("OneVue Phase 5 - Pilot 2: Mayank Vite (tpl-mayank-vite) Integration", () => {
  const adapter = new MayankViteAdapter();

  test("1. Adapter properly registers with AdapterRegistry and identifies supported domains", () => {
    assert.equal(adapter.templateId, "tpl-mayank-vite");
    assert.equal(adapter.version, "1.0.0");
    assert.deepEqual(adapter.supportedDomains, ["student", "professional", "freelancer"]);
  });

  test("2. Student Profile transforms into all 9 Mayank JSON payloads with dynamic routes", () => {
    const pipelineResult = TemplatePipeline.execute({
      templateId: "tpl-mayank-vite",
      profile: fixtures.student,
      context: "public",
    });

    assert.equal(pipelineResult.success, true);
    const payload = adapter.mapToPayload(pipelineResult.data);

    // 1. Home
    assert.equal(payload.home.name, "Alex Chen");
    assert.deepEqual(payload.home.roles, [
      "Computer Science Undergraduate",
      "Open Source Contributor",
    ]);

    // 2. About
    assert.ok(payload.about.about.includes("Passionate CS junior at UC Berkeley"));
    assert.ok(payload.about.imageSource); // Avatar resolved

    // 3. Social & Privacy (Student email is private -> stripped)
    assert.equal(payload.social.social.some((s) => s.network === "email"), false);
    assert.ok(payload.social.social.some((s) => s.network === "github"));
    assert.ok(payload.social.social.some((s) => s.network === "linkedin"));

    // 4. Skills
    assert.ok(payload.skills.skills.length >= 1);
    assert.ok(payload.skills.skills.some((g) => g.items.some((i) => i.title === "Go")));

    // 5. Education & Stable IDs
    assert.equal(payload.education.education.length, 1);
    assert.equal(payload.education.education[0].id, "edu_berk_01");
    assert.equal(payload.education.education[0].cardSubtitle, "UC Berkeley");

    // 6. Experience (empty for student fixture)
    assert.deepEqual(payload.experiences.experiences, []);

    // 7. Projects & Stable IDs (draft project purged)
    assert.equal(payload.projects.projects.length, 1);
    assert.equal(payload.projects.projects[0].id, "proj_cloud_01");
    assert.equal(payload.projects.projects[0].title, "Distributed KV Store");

    // 8. Dynamic Navigation & Routes (Experience route omitted because experiences is empty!)
    const routeComponents = payload.routes.sections.map((r) => r.component);
    assert.ok(routeComponents.includes("About"));
    assert.ok(routeComponents.includes("Skills"));
    assert.ok(routeComponents.includes("Education"));
    assert.ok(routeComponents.includes("Projects"));
    assert.equal(routeComponents.includes("Experience"), false, "Empty experience has no route!");

    const navTitles = payload.navbar.sections.map((n) => n.title);
    assert.ok(navTitles.includes("Home"));
    assert.ok(navTitles.includes("About"));
    assert.ok(navTitles.includes("Education"));
    assert.ok(navTitles.includes("Projects"));
    assert.equal(navTitles.includes("Experience"), false, "Empty experience has no navbar tab!");
  });

  test("3. Professional Profile transforms with experience timeline and public email", () => {
    const pipelineResult = TemplatePipeline.execute({
      templateId: "tpl-mayank-vite",
      profile: fixtures.professional,
      context: "public",
    });

    assert.equal(pipelineResult.success, true);
    const payload = adapter.mapToPayload(pipelineResult.data);

    assert.equal(payload.home.name, "Sarah Jenkins");
    // Public email is included in social.json
    assert.ok(payload.social.social.some((s) => s.network === "email" && s.href.includes("sarah.jenkins")));

    // Experience entries
    assert.equal(payload.experiences.experiences.length, 1);
    assert.equal(payload.experiences.experiences[0].id, "exp_staff_01"); // Stable ID
    assert.equal(payload.experiences.experiences[0].subtitle, "CloudScale Systems");
    assert.ok(payload.experiences.experiences[0].workDescription.length >= 1);

    // Routes include Experience
    const routeComponents = payload.routes.sections.map((r) => r.component);
    assert.ok(routeComponents.includes("Experience"));
  });

  test("4. Freelancer Profile maps case studies to projects section with stable IDs", () => {
    const pipelineResult = TemplatePipeline.execute({
      templateId: "tpl-mayank-vite",
      profile: fixtures.freelancer,
      context: "public",
    });

    assert.equal(pipelineResult.success, true);
    const payload = adapter.mapToPayload(pipelineResult.data);

    assert.equal(payload.home.name, "Marcus Vance");
    assert.equal(payload.projects.projects.length, 1);
    assert.equal(payload.projects.projects[0].id, "port_fintech_01"); // Stable ID
    assert.equal(payload.projects.projects[0].title, "FinFlow Analytics Dashboard");
    assert.equal(payload.projects.projects[0].links[0].href, "https://finflow-demo.vancestudios.design");
  });

  test("5. Sparse Profile handles missing optional fields safely and generates minimal routes", () => {
    const sparseData = {
      version: "2.0",
      domain: "student",
      templateId: "tpl-mayank-vite",
      identity: {
        username: "minimalist",
        fullName: "Jordan Lee",
        displayName: "Jordan",
        headline: "Student",
        // No biography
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
        fontFamily: "Inter",
        visibleSectionIds: [],
        sectionOrder: [],
      },
      seo: {
        title: "Jordan Lee",
        description: "Student",
      },
    };

    const payload = adapter.mapToPayload(sparseData);

    assert.equal(payload.about.about, undefined);
    assert.deepEqual(payload.projects.projects, []);
    assert.deepEqual(payload.education.education, []);
    assert.deepEqual(payload.experiences.experiences, []);
    assert.deepEqual(payload.skills.skills, []);

    // Routes are completely empty because no optional sections have items!
    assert.deepEqual(payload.routes.sections, []);
    // Navbar only contains Home!
    assert.deepEqual(payload.navbar.sections, [{ title: "Home", href: "/" }]);
  });

  test("6. Owner-preview context securely includes owner contact and draft items", () => {
    const pipelineResult = TemplatePipeline.execute({
      templateId: "tpl-mayank-vite",
      profile: fixtures.student,
      context: "owner-preview",
      authenticatedUserId: "usr_student_01",
    });

    assert.equal(pipelineResult.success, true);
    const payload = adapter.mapToPayload(pipelineResult.data);

    // Private email visible to owner
    assert.ok(payload.social.social.some((s) => s.network === "email" && s.href.includes("alex.chen@berkeley.edu")));
    // Draft project visible to owner
    assert.equal(payload.projects.projects.length, 2);
    assert.ok(payload.projects.projects.some((p) => p.id === "proj_draft_01"));
  });

  test("7. End-to-End Native Vite Production Build in isolated staging (Student Profile)", async () => {
    const stagingDir = path.resolve(projectRoot, ".staging", "preview-mayank-student");

    if (fs.existsSync(stagingDir)) {
      fs.rmSync(stagingDir, { recursive: true, force: true });
    }

    const pipelineResult = TemplatePipeline.execute({
      templateId: "tpl-mayank-vite",
      profile: fixtures.student,
      context: "public",
    });

    const payload = adapter.mapToPayload(pipelineResult.data);

    const buildResult = await MayankViteInjector.stageAndBuild({
      payload,
      stagingDir,
    });

    assert.equal(buildResult.success, true);
    assert.ok(fs.existsSync(buildResult.htmlPath));

    // Verify written JSON files exist in staging public/profile/
    const stagedHome = JSON.parse(
      fs.readFileSync(path.join(stagingDir, "public", "profile", "home.json"), "utf8")
    );
    assert.equal(stagedHome.name, "Alex Chen");

    const stagedProjects = JSON.parse(
      fs.readFileSync(path.join(stagingDir, "public", "profile", "projects.json"), "utf8")
    );
    assert.equal(stagedProjects.projects[0].title, "Distributed KV Store");
    assert.equal(stagedProjects.projects[0].id, "proj_cloud_01");

    // Canonical source verification
    const canonicalHome = JSON.parse(
      fs.readFileSync(
        path.join(resolveCanonicalTemplateDir("tpl-mayank-vite"), "public", "profile", "home.json"),
        "utf8"
      )
    );
    assert.equal(
      canonicalHome.name,
      "Your Name",
      "Canonical template home.json was NOT modified!"
    );
  });
});

