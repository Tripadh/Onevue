/**
 * OneVue Phase 4 - End-to-End Template Pipeline Test Suite
 * Validates full pipeline execution across all 5 domains using realistic profile fixtures.
 *
 * Runs via: node --test tests/template_pipeline_e2e.test.js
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
  loadCanonicalManifest,
} = require(path.join(projectRoot, "lib", "template-pipeline", "pipeline.ts"));

// ============================================================================
// REALISTIC PROFILE FIXTURES ACROSS ALL 5 DOMAINS
// ============================================================================
const fixtures = {
  student: {
    domain: "student",
    username: "alexstudent",
    shared: {
      fullName: "Alex Rivera",
      headline: "Robotics & Embedded Systems Student",
      biography: "Undergraduate researcher at MIT Robotics Lab building autonomous micro-rovers.",
      avatar: { url: "https://cdn.onevue.id/photos/alex.jpg", altText: "Alex Rivera" },
      contact: {
        email: "alex@mit.edu",
        location: { city: "Cambridge", state: "MA", country: "USA" },
        website: "https://alexrivera.dev",
        socialLinks: [{ id: "soc_1", platform: "github", url: "https://github.com/alexrivera" }],
      },
      skills: [
        { id: "sk_1", name: "C++", category: "Languages" },
        { id: "sk_2", name: "ROS2", category: "Robotics" },
      ],
    },
    domainProfile: {
      education: [
        {
          id: "edu_1",
          institution: "MIT",
          degree: "B.S. Mechanical Engineering",
          fieldOfStudy: "Robotics",
          startYear: 2021,
          endYear: 2025,
          current: true,
          gpa: "3.92",
        },
      ],
      projects: [
        {
          id: "proj_1",
          title: "Micro-Rover Navigation",
          description: "Autonomous visual SLAM running on Raspberry Pi CM4.",
          tags: ["ROS2", "OpenCV", "C++"],
          liveUrl: "https://rover-demo.mit.edu",
          repoUrl: "https://github.com/alexrivera/micro-rover",
        },
      ],
      certifications: [
        { id: "cert_1", name: "ROS2 Fundamentals", issuer: "Open Robotics", issueYear: 2023 },
      ],
    },
  },

  professional: {
    domain: "professional",
    username: "janesenior",
    shared: {
      fullName: "Jane Doe",
      headline: "Principal Distributed Systems Engineer",
      biography: "12+ years architecting high-throughput financial and cloud infrastructure.",
      contact: {
        email: "jane@janedoe.net",
        location: "Seattle, WA",
        website: "https://janedoe.net",
      },
      skills: [{ id: "sk_p1", name: "Distributed Systems" }, { id: "sk_p2", name: "Go" }],
    },
    domainProfile: {
      experience: [
        {
          id: "exp_1",
          company: "CloudScale Inc.",
          role: "Principal Architect",
          startDate: "2019-03",
          current: true,
          highlights: ["Led architecture for 10M req/sec data pipeline", "Mentored 25 engineers"],
        },
      ],
      projects: [
        { id: "proj_p1", title: "Global Mesh Router", description: "Zero-copy eBPF network mesh." },
      ],
    },
  },

  freelancer: {
    domain: "freelancer",
    username: "marcusdesign",
    shared: {
      fullName: "Marcus Vance",
      headline: "Senior Product Designer & Brand Strategist",
      biography: "Crafting digital identities and conversion-focused web products.",
      contact: {
        email: "hello@marcusvance.studio",
        website: "https://marcusvance.studio",
      },
    },
    domainProfile: {
      services: [
        {
          id: "srv_1",
          title: "Design System Architecture",
          description: "End-to-end Figma to React design token pipeline.",
          pricing: { startingPrice: 4500, currency: "USD" },
          deliverables: ["Figma Token Library", "React UI Package"],
        },
      ],
      portfolio: [
        {
          id: "cs_1",
          title: "Fintech App Redesign",
          client: "Aura Payments",
          outcome: "+48% mobile activation rate",
        },
      ],
      clientReviews: [
        { id: "rev_1", clientName: "Sarah Chen", clientTitle: "VP of Product", quote: "Marcus delivered world-class results on time." },
      ],
    },
  },

  creator: {
    domain: "creator",
    username: "techcraft",
    shared: {
      fullName: "Leo Kraft",
      headline: "Tech Filmmaker & Educator",
      biography: "Creating deep-dive visual essays on the future of computing and AI.",
      contact: {
        email: "sponsor@leokraft.tv",
        website: "https://leokraft.tv",
      },
    },
    domainProfile: {
      channels: [
        { id: "ch_1", platform: "YouTube", url: "https://youtube.com/@techcraft", followers: 450000 },
      ],
      contentShowcase: [
        {
          id: "cnt_1",
          title: "How Quantum Computers Actually Calculate",
          platform: "YouTube",
          viewCount: 1200000,
          contentUrl: "https://youtube.com/watch?v=example",
        },
      ],
      equipment: [
        { id: "eq_1", category: "Camera", name: "RED Komodo 6K" },
      ],
    },
  },

  business: {
    domain: "business",
    username: "acmesoftware",
    shared: {
      fullName: "Acme Cloud Solutions",
      headline: "Enterprise Cloud Optimization Platform",
      biography: "Helping modern enterprises cut cloud infrastructure spend by 40%.",
      contact: {
        email: "contact@acmecloud.io",
        website: "https://acmecloud.io",
      },
    },
    domainProfile: {
      companyInfo: {
        legalName: "Acme Cloud Solutions Inc.",
        brandName: "Acme Cloud",
        industry: "Enterprise SaaS",
      },
      products: [
        {
          id: "prod_1",
          name: "CostOptimizer AI",
          description: "Autonomous Kubernetes rightsizing and node autoscaler.",
          url: "https://acmecloud.io/products/optimizer",
        },
      ],
      teamMembers: [
        { id: "tm_1", name: "David Miller", role: "CEO & Co-Founder" },
      ],
    },
  },
};

describe("Phase 4 - End-to-End Template Pipeline", () => {
  const universalManifest = {
    id: "tpl-devportfolio",
    name: "DevPortfolio Astro",
    version: "1.0.0",
    primaryDomain: "student",
    supportedDomains: ["student", "professional", "freelancer", "creator", "business"],
    isUniversal: true,
    requiredProfileFields: ["fullName", "headline", "shortBio", "contactEmail"],
    optionalProfileFields: ["location", "socialLinks", "skills", "projects"],
  };

  test("Adapts Student profile through full pipeline with section verification", () => {
    const result = TemplatePipeline.execute({
      profile: fixtures.student,
      templateId: "tpl-devportfolio",
      manifest: universalManifest,
      context: "public",
      accentColor: "#3b82f6",
      themeMode: "dark",
    });

    assert.equal(result.success, true);
    assert.equal(result.compatibilityReport.isCompatible, true);

    const data = result.data;
    assert.equal(data.version, "2.0");
    assert.equal(data.identity.fullName, "Alex Rivera");
    assert.equal(data.hero.title, "Alex Rivera");
    assert.equal(data.customization.accentColor, "#3b82f6");
    assert.equal(data.customization.themeMode, "dark");

    // Check sections
    const projects = data.sections.find((s) => s.id === "projects");
    assert.ok(projects);
    assert.equal(projects.items.length, 1);
    assert.equal(projects.items[0].id, "proj_1");
    assert.equal(projects.items[0].title, "Micro-Rover Navigation");

    const education = data.sections.find((s) => s.id === "education");
    assert.ok(education);
    assert.equal(education.items[0].id, "edu_1");
  });

  test("Adapts Professional profile through full pipeline", () => {
    const result = TemplatePipeline.execute({
      profile: fixtures.professional,
      templateId: "tpl-devportfolio",
      manifest: universalManifest,
      context: "public",
    });

    assert.equal(result.success, true);
    const data = result.data;
    assert.equal(data.identity.fullName, "Jane Doe");

    const experience = data.sections.find((s) => s.id === "experience");
    assert.ok(experience);
    assert.equal(experience.items[0].id, "exp_1");
    assert.equal(experience.items[0].title, "Principal Architect");
  });

  test("Adapts Freelancer profile through full pipeline", () => {
    const result = TemplatePipeline.execute({
      profile: fixtures.freelancer,
      templateId: "tpl-devportfolio",
      manifest: universalManifest,
      context: "public",
    });

    assert.equal(result.success, true);
    const data = result.data;
    assert.equal(data.identity.fullName, "Marcus Vance");

    const services = data.sections.find((s) => s.id === "services");
    assert.ok(services);
    assert.equal(services.items[0].id, "srv_1");
    assert.equal(services.items[0].title, "Design System Architecture");
  });

  test("Adapts Creator profile through full pipeline", () => {
    const result = TemplatePipeline.execute({
      profile: fixtures.creator,
      templateId: "tpl-devportfolio",
      manifest: universalManifest,
      context: "public",
    });

    assert.equal(result.success, true);
    const data = result.data;
    assert.equal(data.identity.fullName, "Leo Kraft");

    const content = data.sections.find((s) => s.id === "content");
    assert.ok(content);
    assert.equal(content.items[0].id, "cnt_1");
    assert.equal(content.items[0].title, "How Quantum Computers Actually Calculate");
  });

  test("Adapts Business profile through full pipeline", () => {
    const result = TemplatePipeline.execute({
      profile: fixtures.business,
      templateId: "tpl-devportfolio",
      manifest: universalManifest,
      context: "public",
    });

    assert.equal(result.success, true);
    const data = result.data;
    assert.equal(data.identity.fullName, "Acme Cloud Solutions");

    const products = data.sections.find((s) => s.id === "products");
    assert.ok(products);
    assert.equal(products.items[0].id, "prod_1");
    assert.equal(products.items[0].title, "CostOptimizer AI");
  });

  test("Negative case: Returns failure when required field is missing", () => {
    const badProfile = {
      domain: "student",
      shared: {
        fullName: "", // Missing!
        headline: "Student",
        biography: "Bio",
        contact: { email: "a@b.com" },
      },
    };

    const result = TemplatePipeline.execute({
      profile: badProfile,
      templateId: "tpl-devportfolio",
      manifest: universalManifest,
      context: "public",
    });

    assert.equal(result.success, false);
    assert.ok(result.compatibilityReport.missingRequiredFields.includes("fullName"));
  });
});

