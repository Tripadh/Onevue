/**
 * OneVue Phase 3 – Profile Data Architecture Test Suite
 * Validates types, schemas, repeatable record engine, sanitization,
 * domain adapters, versioning/migration, and completeness scoring.
 *
 * Runs via: node --test tests/profile_architecture.test.js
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

// Import Phase 3 modules
const {
  isValidEmail,
  isValidUrl,
  isValidDateString,
  validateSharedProfile,
  validateStudentProfile,
  validateProfessionalProfile,
  validateFreelancerProfile,
  validateCreatorProfile,
  validateBusinessProfile,
  validateCompleteProfile,
} = require(path.join(projectRoot, "lib", "profile-architecture", "schemas.ts"));

const {
  generateStableRecordId,
  isValidStableRecordId,
  ensureItemIds,
  updateItemInArray,
  deleteItemFromArray,
  reorderArrayByIds,
  appendRepeatableRecord,
  resolveCollectionArray,
  setCollectionArray,
} = require(path.join(projectRoot, "lib", "profile-architecture", "repeatable.ts"));

const {
  sanitizeProfileForPublic,
} = require(path.join(projectRoot, "lib", "profile-architecture", "sanitizer.ts"));

const {
  StudentProfileAdapter,
  ProfessionalProfileAdapter,
  FreelancerProfileAdapter,
  CreatorProfileAdapter,
  BusinessProfileAdapter,
  UniversalProfileAdapter,
} = require(path.join(projectRoot, "lib", "profile-architecture", "adapters.ts"));

const {
  migrateV1ToV2,
  calculateCompleteness,
} = require(path.join(projectRoot, "lib", "profile-architecture", "versioning.ts"));

// ============================================================================
// 1. PRIMITIVE VALIDATORS
// ============================================================================
describe("Phase 3 - Primitive Validators", () => {
  test("isValidEmail accepts valid formats and rejects invalid", () => {
    assert.equal(isValidEmail("user@example.com"), true);
    assert.equal(isValidEmail("alice.smith+tag@sub.domain.co.uk"), true);
    assert.equal(isValidEmail("not-an-email"), false);
    assert.equal(isValidEmail("@missing-user.com"), false);
    assert.equal(isValidEmail("missing-domain@"), false);
    assert.equal(isValidEmail(""), false);
    assert.equal(isValidEmail(null), false);
  });

  test("isValidUrl accepts valid HTTP/HTTPS URLs and rejects invalid", () => {
    assert.equal(isValidUrl("https://onevue.id"), true);
    assert.equal(isValidUrl("http://localhost:3000/demo"), true);
    assert.equal(isValidUrl("https://github.com/my-portfolio?tab=repositories"), true);
    assert.equal(isValidUrl("ftp://invalid-protocol.com"), false);
    assert.equal(isValidUrl("just-text"), false);
    assert.equal(isValidUrl(""), false);
    assert.equal(isValidUrl(undefined), false);
  });

  test("isValidDateString accepts valid year, year-month, and ISO strings", () => {
    assert.equal(isValidDateString("2024"), true);
    assert.equal(isValidDateString("2024-05"), true);
    assert.equal(isValidDateString("2024-05-15"), true);
    assert.equal(isValidDateString("2024-05-15T12:00:00Z"), true);
    assert.equal(isValidDateString("invalid-date"), false);
    assert.equal(isValidDateString("199"), false);
  });

  test("isValidStableRecordId correctly identifies valid stable UUIDs", () => {
    assert.equal(isValidStableRecordId("rec_a1b2c3d4e5f60718"), true);
    assert.equal(isValidStableRecordId("edu_1234567890abcdef"), true);
    assert.equal(isValidStableRecordId("short"), false);
    assert.equal(isValidStableRecordId(""), false);
  });
});

// ============================================================================
// 2. REPEATABLE RECORD ENGINE
// ============================================================================
describe("Phase 3 - Repeatable Record Engine", () => {
  test("generateStableRecordId creates unique IDs with given prefix", () => {
    const id1 = generateStableRecordId("rec");
    const id2 = generateStableRecordId("rec");
    const idEdu = generateStableRecordId("edu");

    assert.notEqual(id1, id2);
    assert.ok(id1.startsWith("rec_"));
    assert.ok(idEdu.startsWith("edu_"));
    assert.ok(isValidStableRecordId(id1));
  });

  test("ensureItemIds assigns stable IDs to missing or duplicate entries", () => {
    const rawItems = [
      { name: "Item A" },
      { id: "fixed_id_12345678", name: "Item B" },
      { id: "fixed_id_12345678", name: "Item C (duplicate ID)" },
    ];

    const processed = ensureItemIds(rawItems, "item");
    assert.equal(processed.length, 3);
    assert.ok(processed[0].id.startsWith("item_"));
    assert.equal(processed[1].id, "fixed_id_12345678");
    assert.notEqual(processed[2].id, "fixed_id_12345678");
    assert.ok(processed[2].id.startsWith("item_"));
  });

  test("updateItemInArray updates an existing record while preserving immutable ID", () => {
    const list = [
      { id: "rec_1", title: "Project Alpha", role: "Dev" },
      { id: "rec_2", title: "Project Beta", role: "Designer" },
    ];

    const { updatedArray, found } = updateItemInArray(list, "rec_1", {
      title: "Project Alpha Prime",
      id: "attempted_id_hack",
    });

    assert.equal(found, true);
    assert.equal(updatedArray[0].id, "rec_1"); // Preserved ID
    assert.equal(updatedArray[0].title, "Project Alpha Prime");
    assert.equal(updatedArray[0].role, "Dev");
  });

  test("deleteItemFromArray removes record matching ID", () => {
    const list = [
      { id: "rec_1", name: "A" },
      { id: "rec_2", name: "B" },
    ];

    const { updatedArray, deleted } = deleteItemFromArray(list, "rec_1");
    assert.equal(deleted, true);
    assert.equal(updatedArray.length, 1);
    assert.equal(updatedArray[0].id, "rec_2");

    const failed = deleteItemFromArray(updatedArray, "non_existent");
    assert.equal(failed.deleted, false);
    assert.equal(failed.updatedArray.length, 1);
  });

  test("reorderArrayByIds reorganizes items and preserves unmentioned items", () => {
    const list = [
      { id: "a", name: "First" },
      { id: "b", name: "Second" },
      { id: "c", name: "Third" },
    ];

    const reordered = reorderArrayByIds(list, ["c", "a"]);
    assert.deepEqual(
      reordered.map((x) => x.id),
      ["c", "a", "b"]
    );
  });

  test("appendRepeatableRecord and collection array resolution helpers", () => {
    const root = {
      domainProfile: {
        projects: [{ id: "proj_1", name: "Old" }],
      },
    };

    const resolved = resolveCollectionArray(root, "domainProfile.projects");
    assert.equal(resolved.length, 1);

    const { updatedList, newItem } = appendRepeatableRecord(resolved, { name: "New" }, "proj");
    assert.equal(updatedList.length, 2);
    assert.ok(newItem.id.startsWith("proj_"));

    setCollectionArray(root, "domainProfile.projects", updatedList);
    assert.equal(root.domainProfile.projects.length, 2);
  });
});

// ============================================================================
// 3. SHARED PROFILE VALIDATION
// ============================================================================
describe("Phase 3 - Shared Profile Schema", () => {
  test("validateSharedProfile succeeds for valid data", () => {
    const payload = {
      fullName: "Jane Doe",
      displayName: "Jane",
      headline: "Full Stack Engineer & Open Source Contributor",
      bio: "Passionate about building scalable distributed systems.",
      contact: {
        email: "jane@example.com",
        phone: "+1 555-0199",
        website: "https://janedoe.dev",
        location: { city: "San Francisco", state: "CA", country: "USA", remote: true },
        visibility: { email: "private", phone: "private", location: "public" },
      },
      skills: [
        { name: "TypeScript", proficiency: "expert", category: "Language" },
        { name: "React", proficiency: "advanced", category: "Frontend" },
      ],
      socialLinks: [
        { platform: "github", url: "https://github.com/janedoe", handle: "janedoe" },
      ],
      seo: {
        title: "Jane Doe - Portfolio",
        description: "Official portfolio of Jane Doe",
      },
    };

    const res = validateSharedProfile(payload);
    assert.equal(res.valid, true);
    assert.equal(res.errors.length, 0);
    assert.equal(res.sanitized.fullName, "Jane Doe");
    assert.equal(res.sanitized.skills.length, 2);
    assert.ok(res.sanitized.skills[0].id.startsWith("sk_"));
  });

  test("validateSharedProfile fails when required fields are missing", () => {
    const res = validateSharedProfile({
      fullName: "",
      headline: "",
      contact: {},
    });

    assert.equal(res.valid, false);
    assert.ok(res.errors.some((e) => e.field === "fullName"));
    assert.ok(res.errors.some((e) => e.field === "headline"));
    assert.ok(res.errors.some((e) => e.field.includes("email")));
  });
});

// ============================================================================
// 4. DOMAIN-SPECIFIC EXTENSION VALIDATIONS
// ============================================================================
describe("Phase 3 - Domain Extension Validations", () => {
  test("Student domain validator validates education, projects, certifications", () => {
    const studentData = {
      education: [
        {
          institution: "Stanford University",
          degree: "B.S. Computer Science",
          fieldOfStudy: "Computer Science",
          startDate: "2021-09",
          endDate: "2025-06",
          current: true,
          gpa: 3.9,
        },
      ],
      projects: [
        {
          title: "Autonomous Drone Navigation",
          description: "SLAM algorithm implementation on embedded hardware.",
          technologies: ["C++", "ROS", "OpenCV"],
        },
      ],
      certifications: [
        {
          name: "AWS Certified Cloud Practitioner",
          issuer: "Amazon Web Services",
          issueDate: "2023-08",
        },
      ],
    };

    const res = validateStudentProfile(studentData);
    assert.equal(res.valid, true);
    assert.equal(res.sanitized.education.length, 1);
    assert.ok(res.sanitized.education[0].id.startsWith("edu_"));
  });

  test("Professional domain validator validates experience and patents", () => {
    const profData = {
      experience: [
        {
          company: "Google",
          role: "Senior Staff Engineer",
          startDate: "2018-01",
          current: true,
          highlights: ["Led distributed cache team", "Reduced latency by 40%"],
        },
      ],
      projects: [{ title: "Global CDN Edge", role: "Lead Architect" }],
      skills: [{ name: "Distributed Systems", yearsOfExperience: 10 }],
    };

    const res = validateProfessionalProfile(profData);
    assert.equal(res.valid, true);
    assert.equal(res.sanitized.experience.length, 1);
    assert.ok(res.sanitized.experience[0].id.startsWith("exp_"));
  });

  test("Freelancer domain validator validates services, rate card, and reviews", () => {
    const freeData = {
      services: [
        {
          title: "Full-Stack Web Development",
          description: "Modern web applications with React & Next.js",
          pricing: { startingPrice: 3000, currency: "USD", model: "fixed" },
          deliverables: ["Responsive UI", "REST API", "Database setup"],
        },
      ],
      portfolio: [
        {
          title: "E-Commerce Re-platform",
          client: "Acme Retail",
          outcome: "Increased mobile conversion by 35%",
        },
      ],
      availability: {
        status: "available",
        hoursPerWeek: 30,
      },
    };

    const res = validateFreelancerProfile(freeData);
    assert.equal(res.valid, true);
    assert.equal(res.sanitized.services.length, 1);
    assert.ok(res.sanitized.services[0].id.startsWith("srv_"));
  });

  test("Creator domain validator validates channels and equipment", () => {
    const creatorData = {
      channels: [
        { platform: "youtube", url: "https://youtube.com/@techcraft", handle: "@techcraft", followers: 120000 },
      ],
      equipment: [
        { category: "Camera", name: "Sony A7S III" },
        { category: "Mic", name: "Shure SM7B" },
      ],
      pressKit: { bio: "Tech educator and reviewer with 10M+ views." },
    };

    const res = validateCreatorProfile(creatorData);
    assert.equal(res.valid, true);
    assert.equal(res.sanitized.channels.length, 1);
    assert.equal(res.sanitized.equipment.length, 2);
  });

  test("Business domain validator validates company info, products, team", () => {
    const bizData = {
      companyInfo: {
        legalName: "Acme Innovations Inc.",
        industry: "SaaS",
        companySize: "11-50",
        tagline: "Empowering developers everywhere",
      },
      products: [
        { name: "CloudSync", description: "Real-time sync engine", url: "https://cloudsync.io" },
      ],
      teamMembers: [
        { name: "Alice CEO", role: "Founder & CEO" },
      ],
    };

    const res = validateBusinessProfile(bizData);
    assert.equal(res.valid, true);
    assert.equal(res.sanitized.companyInfo.legalName, "Acme Innovations Inc.");
    assert.equal(res.sanitized.products.length, 1);
  });
});

// ============================================================================
// 5. COMPLETE PROFILE DISCRIMINATED UNION
// ============================================================================
describe("Phase 3 - Complete Profile Validation", () => {
  test("Validates complete profile with student domain", () => {
    const complete = {
      userId: "usr_12345",
      username: "studentjane",
      domain: "student",
      shared: {
        fullName: "Jane Student",
        headline: "Computer Science Undergraduate",
        contact: { email: "jane@university.edu" },
      },
      domainProfile: {
        education: [
          { institution: "MIT", degree: "B.S. CS" },
        ],
      },
    };

    const res = validateCompleteProfile(complete);
    assert.equal(res.valid, true);
    assert.equal(res.sanitized.schemaVersion, "2.0");
    assert.equal(res.sanitized.domain, "student");
  });

  test("Rejects complete profile with unsupported domain", () => {
    const complete = {
      userId: "usr_123",
      username: "testuser",
      domain: "unknown_domain",
      shared: { fullName: "Test", headline: "Dev", contact: { email: "a@b.com" } },
      domainProfile: {},
    };

    const res = validateCompleteProfile(complete);
    assert.equal(res.valid, false);
    assert.ok(res.errors.some((e) => e.field === "domain"));
  });
});

// ============================================================================
// 6. SANITIZER & PRIVACY SHIELD
// ============================================================================
describe("Phase 3 - Public Sanitization & Privacy Rules", () => {
  const mockProfile = {
    id: "64f1234567890abcdef12345",
    userId: "usr_secret_id_999",
    username: "johnpublic",
    schemaVersion: "2.0",
    domain: "student",
    shared: {
      fullName: "John Public",
      headline: "Aspiring Software Engineer",
      bio: "Learning and building.",
      photo: {
        url: "https://cdn.onevue.id/photos/john.jpg",
        key: "private/storage/s3/key_to_be_stripped.jpg",
      },
      contact: {
        email: "john.private@gmail.com",
        phone: "+1 555-0199",
        website: "https://john.dev",
        location: { city: "Austin", state: "TX", country: "USA", remote: true },
        visibility: {
          email: "private",
          phone: "private",
          location: "public",
        },
      },
      skills: [{ id: "sk_1", name: "JavaScript" }],
    },
    domainProfile: {
      education: [{ id: "edu_1", institution: "UT Austin" }],
    },
    profileVisibility: {
      public: true,
      searchIndexed: true,
      templateAccess: ["tpl-devportfolio"],
    },
    completenessScore: 85,
  };

  test("Strips private contact fields and internal identifiers", () => {
    const sanitized = sanitizeProfileForPublic(mockProfile);

    // Private email and phone must be stripped
    assert.equal(sanitized.shared.contact.email, undefined);
    assert.equal(sanitized.shared.contact.phone, undefined);

    // Public website and location must be preserved
    assert.equal(sanitized.shared.contact.website, "https://john.dev");
    assert.equal(sanitized.shared.contact.location?.city, "Austin");

    // Internal MongoDB and storage secret keys must be stripped
    assert.equal(sanitized.userId, undefined);
    assert.equal(sanitized.shared.photo?.key, undefined);
    assert.equal(sanitized.shared.photo?.url, "https://cdn.onevue.id/photos/john.jpg");

    // Public identifiers preserved
    assert.equal(sanitized.username, "johnpublic");
    assert.equal(sanitized.domain, "student");
  });

  test("Preserves email and phone when explicit visibility is public", () => {
    const publicContactProfile = {
      ...mockProfile,
      shared: {
        ...mockProfile.shared,
        contact: {
          ...mockProfile.shared.contact,
          visibility: {
            email: "public",
            phone: "public",
            location: "public",
          },
        },
      },
    };

    const sanitized = sanitizeProfileForPublic(publicContactProfile);
    assert.equal(sanitized.shared.contact.email, "john.private@gmail.com");
    assert.equal(sanitized.shared.contact.phone, "+1 555-0199");
  });
});

// ============================================================================
// 7. DOMAIN & UNIVERSAL ADAPTERS
// ============================================================================
describe("Phase 3 - Normalized Template Adapters", () => {
  test("StudentProfileAdapter transforms student data into TemplateData contract", () => {
    const studentProfile = {
      username: "studentalex",
      domain: "student",
      shared: {
        fullName: "Alex Rivera",
        headline: "Robotics Student",
        bio: "Building autonomous systems",
        contact: { email: "alex@edu.org", location: { city: "Boston", country: "USA" } },
        skills: [{ id: "s1", name: "Python", category: "Core" }],
        socialLinks: [{ id: "l1", platform: "github", url: "https://github.com/alex" }],
      },
      domainProfile: {
        education: [
          { id: "e1", institution: "MIT", degree: "B.S. MechE", startDate: "2020", endDate: "2024" },
        ],
        projects: [
          { id: "p1", title: "Micro-Rover", description: "Autonomous rover", technologies: ["ROS", "C++"] },
        ],
        certifications: [
          { id: "c1", name: "ROS Developer", issuer: "Open Robotics", issueDate: "2023" },
        ],
      },
    };

    const templateData = StudentProfileAdapter.adapt(studentProfile);

    assert.equal(templateData.domain, "student");
    assert.equal(templateData.hero.title, "Alex Rivera");
    assert.equal(templateData.hero.subtitle, "Robotics Student");
    assert.equal(templateData.skills.length, 1);
    assert.equal(templateData.projects.length, 1);
    assert.equal(templateData.projects[0].title, "Micro-Rover");
    assert.equal(templateData.timeline.length, 1);
    assert.equal(templateData.timeline[0].title, "B.S. MechE");
    assert.equal(templateData.timeline[0].organization, "MIT");
    assert.ok(templateData.sections.length >= 3);
  });

  test("UniversalProfileAdapter handles any domain seamlessly", () => {
    const freelancerProfile = {
      username: "sarahfree",
      domain: "freelancer",
      shared: {
        fullName: "Sarah Connor",
        headline: "Brand & UI Designer",
        contact: { website: "https://sarah.design" },
      },
      domainProfile: {
        services: [
          { id: "s1", title: "Brand Identity", description: "Full brand guidelines", pricing: { startingPrice: 2000 } },
        ],
        portfolio: [
          { id: "p1", title: "Fintech Rebrand", client: "NeoBank" },
        ],
      },
    };

    const templateData = UniversalProfileAdapter.adapt(freelancerProfile);

    assert.equal(templateData.domain, "freelancer");
    assert.equal(templateData.hero.title, "Sarah Connor");
    assert.equal(templateData.services.length, 1);
    assert.equal(templateData.services[0].title, "Brand Identity");
    assert.equal(templateData.projects.length, 1);
    assert.equal(templateData.projects[0].title, "Fintech Rebrand");
  });
});

// ============================================================================
// 8. VERSIONING & LAZY MIGRATION
// ============================================================================
describe("Phase 3 - Versioning and Lazy Migration", () => {
  test("migrateV1ToV2 upgrades legacy student profile to v2 CompleteProfile", () => {
    const legacyV1Student = {
      userId: "user_legacy_001",
      name: "Legacy User",
      email: "legacy@student.edu",
      phone: "+1 555-4321",
      bio: "Old bio from v1",
      institution: "State College",
      education: [
        { institution: "State College", degree: "Associate Degree" },
      ],
      projects: [
        { name: "Legacy Web App", summary: "Old project without stable id" },
      ],
      skills: ["HTML", "CSS", "JavaScript"],
    };

    const migrated = migrateV1ToV2(legacyV1Student, "student");

    assert.equal(migrated.schemaVersion, "2.0");
    assert.equal(migrated.domain, "student");
    assert.equal(migrated.shared.fullName, "Legacy User");
    assert.equal(migrated.shared.contact.email, "legacy@student.edu");
    assert.equal(migrated.shared.contact.visibility.email, "private"); // Safe default

    // Converted skills array of strings to Identifiable Skill records
    assert.equal(migrated.shared.skills.length, 3);
    assert.ok(migrated.shared.skills[0].id.startsWith("sk_"));
    assert.equal(migrated.shared.skills[0].name, "HTML");

    // Converted projects with stable IDs
    assert.equal(migrated.domainProfile.projects.length, 1);
    assert.ok(migrated.domainProfile.projects[0].id.startsWith("proj_"));
    assert.equal(migrated.domainProfile.projects[0].title, "Legacy Web App");
  });
});

// ============================================================================
// 9. PROFILE COMPLETENESS ENGINE
// ============================================================================
describe("Phase 3 - Completeness Scoring Engine", () => {
  test("calculateCompleteness reports accurate score and breakdown", () => {
    const partialProfile = {
      shared: {
        fullName: "Incomplete User",
        headline: "Developer",
        contact: { email: "dev@incomplete.com" },
      },
      domain: "student",
      domainProfile: {
        education: [{ institution: "University" }],
      },
    };

    const report = calculateCompleteness(partialProfile);

    assert.ok(report.score > 20 && report.score < 80);
    assert.ok(report.breakdown.identity > 0);
    assert.ok(report.missingFields.length > 0);
    assert.ok(report.missingFields.includes("shared.photo"));
    assert.ok(report.missingFields.includes("shared.skills"));
  });

  test("calculateCompleteness awards high score for fully populated profile", () => {
    const fullProfile = {
      shared: {
        fullName: "Complete User",
        headline: "Principal Engineer",
        bio: "Seasoned veteran of systems architecture.",
        photo: { url: "https://onevue.id/photo.jpg" },
        contact: { email: "eng@complete.com", website: "https://complete.dev" },
        skills: [{ id: "s1", name: "Architecture" }],
        socialLinks: [{ id: "l1", platform: "github", url: "https://github.com" }],
      },
      domain: "professional",
      domainProfile: {
        experience: [{ id: "e1", company: "Tech Giant", role: "Principal" }],
        projects: [{ id: "p1", title: "HyperScale DB" }],
        certifications: [{ id: "c1", name: "Cloud Architect" }],
      },
    };

    const report = calculateCompleteness(fullProfile);
    assert.ok(report.score >= 90);
    assert.equal(report.missingFields.length, 0);
  });
});
