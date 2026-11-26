const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

test("admin service initializes and verifies RBAC permissions accurately", async () => {
  let adminSession = null;
  const storage = {};

  const mockWindow = {
    OV_ENV: {
      API_MODE: "mock",
      API_BASE: "http://localhost:3000/api",
      STORAGE_PREFIX: "onevue:",
    },
    OV: {
      core: {
        db: {
          get: (key, fallback) => (key in storage ? storage[key] : fallback),
          set: (key, value) => { storage[key] = value; return value; },
          remove: (key) => { delete storage[key]; },
        },
        ServiceError: class ServiceError extends Error {
          constructor(code, message) {
            super(message);
            this.code = code;
          }
        },
      },
      services: {},
    },
    URLSearchParams,
    fetch: async () => ({ ok: true, json: async () => ({ success: true }) }),
  };

  const adminServiceCode = fs.readFileSync(path.join(__dirname, "../services/admin.js"), "utf8");
  vm.runInNewContext(adminServiceCode, {
    window: mockWindow,
    document: {},
    fetch: mockWindow.fetch,
    URLSearchParams,
    ServiceError: mockWindow.OV.core.ServiceError,
    console,
  });

  const adminService = mockWindow.OV.services.admin;
  assert.ok(adminService, "adminService should be attached to window.OV.services.admin");

  // 1. Without session, hasPermission returns false
  assert.equal(adminService.hasPermission("domain.users", "read"), false);

  // 2. Super admin has full permissions across all domains
  mockWindow.OV.core.db.set("admin_session", {
    token: "valid-admin-jwt",
    user: { id: "admin-1", role: "super_admin" },
  });
  assert.equal(adminService.hasPermission("domain.users", "delete"), true);
  assert.equal(adminService.hasPermission("domain.anything", "manage"), true);

  // 3. Moderator with limited permissions
  mockWindow.OV.core.db.set("admin_session", {
    token: "valid-admin-jwt",
    user: { id: "mod-1", role: "moderator" },
    roleConfig: {
      permissions: [
        { domainKey: "domain.users", actions: ["read"] },
        { domainKey: "domain.visiting_card", actions: ["read", "manage"] },
      ],
    },
  });
  assert.equal(adminService.hasPermission("domain.users", "read"), true);
  assert.equal(adminService.hasPermission("domain.users", "delete"), false);
  assert.equal(adminService.hasPermission("domain.visiting_card", "delete"), true); // manage includes delete
});

test("public auth service rejects administrative credentials and accounts", async () => {
  let session = null;
  const storage = {};

  const mockWindow = {
    OV_ENV: {
      API_MODE: "mock",
      API_BASE: "http://localhost:3000/api",
      STORAGE_PREFIX: "onevue:",
    },
    OV: {
      core: {
        db: {
          get: (key, fallback) => (key in storage ? storage[key] : fallback),
          set: (key, value) => { storage[key] = value; return value; },
          remove: (key) => { delete storage[key]; },
        },
        http: async () => {},
        latency: async () => {},
        uid: () => "uid",
        isLive: () => false,
        ServiceError: class ServiceError extends Error {
          constructor(code, message) {
            super(message);
            this.code = code;
          }
        },
      },
      services: {},
    },
    location: {
      hostname: "localhost",
      origin: "http://localhost:8080",
      search: "",
    },
    document: { cookie: "" },
    URL,
    URLSearchParams,
  };

  const authCode = fs.readFileSync(path.join(__dirname, "../services/auth.js"), "utf8");
  vm.runInNewContext(authCode, {
    window: mockWindow,
    document: mockWindow.document,
    fetch: async (_url, options) => {
      const body = JSON.parse(options.body);
      if (body.email === "superadmin@domain.com") {
        return {
          ok: true,
          json: async () => ({
            token: "jwt-token",
            user: { id: "admin-id", name: "Admin", email: body.email, role: "super_admin" },
          }),
        };
      }
      return {
        ok: true,
        json: async () => ({
          token: "jwt-token",
          user: { id: "user-id", name: "Normal User", email: body.email, role: "user" },
        }),
      };
    },
    URL,
    URLSearchParams,
    ServiceError: mockWindow.OV.core.ServiceError,
    console,
  });

  const auth = mockWindow.OV.services.auth;

  // 1. onevue@gmail.com is rejected immediately before network request
  await assert.rejects(
    () => auth.signIn({ email: "onevue@gmail.com", password: "Password123!" }),
    /Administrative accounts cannot sign in through the public portal/
  );

  // 2. super_admin account returned by API is rejected
  await assert.rejects(
    () => auth.signIn({ email: "superadmin@domain.com", password: "Password123!" }),
    /Administrative accounts cannot sign in through the public portal/
  );

  // 3. Regular user account succeeds
  const userSession = await auth.signIn({ email: "regular@domain.com", password: "Password123!" });
  assert.equal(userSession.user.email, "regular@domain.com");
});

test("index.html and app.jsx include all admin components and routes", () => {
  const indexHtml = fs.readFileSync(path.join(__dirname, "../index.html"), "utf8");
  const appJsx = fs.readFileSync(path.join(__dirname, "../components/core/app.jsx"), "utf8");

  assert.ok(indexHtml.includes("services/admin.js"), "index.html must load services/admin.js");
  assert.ok(indexHtml.includes("AdminLayout.jsx"), "index.html must load AdminLayout.jsx");
  assert.ok(indexHtml.includes("AdminLogin.jsx"), "index.html must load AdminLogin.jsx");
  assert.ok(indexHtml.includes("AdminOverview.jsx"), "index.html must load AdminOverview.jsx");
  assert.ok(indexHtml.includes("AdminUsersPage.jsx"), "index.html must load AdminUsersPage.jsx");

  assert.ok(appJsx.includes("/admin/login"), "app.jsx must define /admin/login route");
  assert.ok(appJsx.includes("/admin/overview"), "app.jsx must define /admin/overview route");
  assert.ok(appJsx.includes("/admin/users"), "app.jsx must define /admin/users route");
  assert.ok(appJsx.includes("/admin/appeals"), "app.jsx must define /admin/appeals route");
  assert.ok(appJsx.includes("/admin/compliance"), "app.jsx must define /admin/compliance route");
  assert.ok(appJsx.includes("/admin/sessions"), "app.jsx must define /admin/sessions route");
});

