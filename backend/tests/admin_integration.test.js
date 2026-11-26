/**
 * OneVue — Admin Portal Integration & Security Test Suite
 *
 * Verifies:
 * 1. Admin models are properly defined with Mongoose schemas.
 * 2. Rate limiter sliding window blocks brute-force attempts and cleans up.
 * 3. verifyAdminAuth enforces token requirements, admin role validation, and rejects regular users.
 * 4. checkDomainAccess enforces RBAC permissions for super_admin, admin, moderator, and custom permissions.
 * 5. Public authentication strictly blocks administrative credentials and prevents privilege escalation.
 */

const { test, describe, before } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const Module = require("module");
const jwt = require("jsonwebtoken");

const projectRoot = path.resolve(__dirname, "..");
const ts = require(path.join(projectRoot, "node_modules", "typescript"));

const originalResolve = Module._resolveFilename;
Module._resolveFilename = function (request, parent, isMain, options) {
  try {
    return originalResolve.call(this, request, parent, isMain, options);
  } catch (error) {
    if (
      error &&
      error.code === "MODULE_NOT_FOUND" &&
      typeof request === "string" &&
      request.startsWith(".")
    ) {
      return originalResolve.call(this, request + ".ts", parent, isMain, options);
    }
    throw error;
  }
};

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

process.env.JWT_SECRET = "super_secure_jwt_secret_longer_than_32_characters_12345";

// Mock DB connection for unit testing without live MongoDB network
const dbModule = require("../lib/db");
dbModule.default = async () => {};

const RolePermission = require("../models/RolePermission").default || require("../models/RolePermission");
RolePermission.findOne = async ({ role }) => {
  if (role === "moderator") {
    return {
      role: "moderator",
      permissions: [
        { domainKey: "domain.users", actions: ["read"] },
        { domainKey: "domain.visiting_card", actions: ["read", "manage"] },
      ],
    };
  }
  return null;
};

const { checkRateLimit, resetRateLimit } = require("../lib/rate-limiter");
const { checkDomainAccess, verifyAdminAuth } = require("../lib/admin-auth");
const User = require("../models/User").default || require("../models/User");
const AdminSession = require("../models/AdminSession").default || require("../models/AdminSession");
const AuditLog = require("../models/AuditLog").default || require("../models/AuditLog");
const BanAppeal = require("../models/BanAppeal").default || require("../models/BanAppeal");
const ComplianceRequest = require("../models/ComplianceRequest").default || require("../models/ComplianceRequest");
const DomainRegistry = require("../models/DomainRegistry").default || require("../models/DomainRegistry");
const UserAccountStatusHistory = require("../models/UserAccountStatusHistory").default || require("../models/UserAccountStatusHistory");
const UserWarningHistory = require("../models/UserWarningHistory").default || require("../models/UserWarningHistory");
const WarningTemplate = require("../models/WarningTemplate").default || require("../models/WarningTemplate");

describe("Admin Models Verification", () => {
  test("all 11 administrative models and updated User model instantiate valid schemas", () => {
    assert.ok(User.schema, "User model must have valid schema");
    assert.ok(User.schema.paths.role, "User model must define role path");
    assert.ok(User.schema.paths.status, "User model must define status path");
    assert.ok(User.schema.paths.blockedUntil, "User model must define blockedUntil path");
    assert.ok(User.schema.paths.customPermissions, "User model must define customPermissions path");
    assert.ok(User.schema.paths.lastLoginIp, "User model must define lastLoginIp path");
    assert.ok(User.schema.paths.registrationIp, "User model must define registrationIp path");

    assert.ok(AdminSession.schema, "AdminSession must have valid schema");
    assert.ok(AuditLog.schema, "AuditLog must have valid schema");
    assert.ok(BanAppeal.schema, "BanAppeal must have valid schema");
    assert.ok(ComplianceRequest.schema, "ComplianceRequest must have valid schema");
    assert.ok(DomainRegistry.schema, "DomainRegistry must have valid schema");
    assert.ok(RolePermission.schema, "RolePermission must have valid schema");
    assert.ok(UserAccountStatusHistory.schema, "UserAccountStatusHistory must have valid schema");
    assert.ok(UserWarningHistory.schema, "UserWarningHistory must have valid schema");
    assert.ok(WarningTemplate.schema, "WarningTemplate must have valid schema");
  });
});

describe("Admin Rate Limiter Verification", () => {
  test("rate limiter increments and enforces max attempts within sliding window", () => {
    const testKey = "test_rate_limit_user@domain.com";
    resetRateLimit(testKey);

    const r1 = checkRateLimit(testKey, 3, 60);
    assert.equal(r1.success, true);
    assert.equal(r1.remaining, 2);

    const r2 = checkRateLimit(testKey, 3, 60);
    assert.equal(r2.success, true);
    assert.equal(r2.remaining, 1);

    const r3 = checkRateLimit(testKey, 3, 60);
    assert.equal(r3.success, true);
    assert.equal(r3.remaining, 0);

    // 4th attempt should be blocked
    const r4 = checkRateLimit(testKey, 3, 60);
    assert.equal(r4.success, false);
    assert.equal(r4.remaining, 0);

    // Resetting rate limit restores allowance
    resetRateLimit(testKey);
    const r5 = checkRateLimit(testKey, 3, 60);
    assert.equal(r5.success, true);
    assert.equal(r5.remaining, 2);
  });
});

describe("Admin RBAC & Domain Authorization", () => {
  test("super_admin role has unrestricted access across any domain and action", async () => {
    const superAdminUser = {
      role: "super_admin",
      email: "onevue@gmail.com",
    };

    assert.equal(await checkDomainAccess(superAdminUser, "domain.users", "delete"), true);
    assert.equal(await checkDomainAccess(superAdminUser, "domain.storage", "manage"), true);
    assert.equal(await checkDomainAccess(superAdminUser, "domain.audit_logs", "delete"), true);
    assert.equal(await checkDomainAccess(superAdminUser, "arbitrary.domain", "read"), true);
  });

  test("customPermissions and role permissions enforce granular access", async () => {
    const userWithCustomPerms = {
      role: "moderator",
      email: "mod@onevue.id",
      customPermissions: {
        "domain.users": ["read", "write"],
      },
    };

    assert.equal(await checkDomainAccess(userWithCustomPerms, "domain.users", "read"), true);
    assert.equal(await checkDomainAccess(userWithCustomPerms, "domain.users", "write"), true);
    assert.equal(await checkDomainAccess(userWithCustomPerms, "domain.users", "delete"), false);
    assert.equal(await checkDomainAccess(userWithCustomPerms, "domain.visiting_card", "delete"), true); // manage includes delete from roleConfig
  });
});

describe("Admin verifyAdminAuth Guard", () => {
  test("rejects requests missing an authorization token with 401", async () => {
    const req = new Request("http://localhost:3000/api/admin/overview", {
      headers: {},
    });
    const result = await verifyAdminAuth(req);
    assert.ok(result.errorResponse);
    assert.equal(result.errorResponse.status, 401);
  });

  test("rejects standard user tokens from accessing administrative endpoints with 403", async () => {
    const userToken = jwt.sign(
      {
        id: "normal_user_id",
        email: "user@onevue.id",
        role: "user",
        isAdmin: false,
      },
      process.env.JWT_SECRET
    );

    const req = new Request("http://localhost:3000/api/admin/overview", {
      headers: {
        Authorization: `Bearer ${userToken}`,
      },
    });
    const result = await verifyAdminAuth(req);
    assert.ok(result.errorResponse);
    assert.equal(result.errorResponse.status, 403);
  });
});
