const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const Module = require("node:module");
const ts = require("typescript");

if (!require.extensions[".ts"]) {
  require.extensions[".ts"] = (mod, filename) => mod._compile(ts.transpileModule(fs.readFileSync(filename, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
  }).outputText, filename);
}

const root = path.resolve(__dirname, "..");
const state = { linkUserId: null, existingAccount: null, sameEmailUser: null, owner: { _id: "owner-1" }, accountCreates: [], sessionCreates: 0, linkAuthError: null, stateCookieWritten: false };
const User = {
  findOne: async () => state.sameEmailUser,
  findById: async (id) => String(id) === String(state.owner?._id) ? state.owner : null,
  create: async (value) => ({ _id: "new-user", ...value }),
  updateOne: async () => ({}),
  deleteOne: async () => ({}),
};
const AuthAccount = {
  findOne: async () => state.existingAccount,
  create: async (account) => { state.accountCreates.push(account); return account; },
};
const oauth = {
  clearGoogleStateCookie() {},
  getGoogleCallbackState: () => ({ state: "expected-state", nonce: "nonce", verifier: "verifier", ...(state.linkUserId ? { linkUserId: state.linkUserId } : {}) }),
  resolveGoogleConfig: () => ({}),
  exchangeGoogleCode: async () => "mock-id-token",
  verifyGoogleIdToken: async () => ({ subject: "google-subject", email: "owner@example.test", name: "Owner", emailVerified: true }),
  googleStateFromRequest: (_request, userId) => ({ state: "link-state", nonce: "nonce", verifier: "verifier", linkUserId: userId }),
  createGoogleAuthorizationUrl: (_config, value) => `https://accounts.google.com/mock?state=${value.state}`,
  setGoogleStateCookie: () => { state.stateCookieWritten = true; },
  frontendOAuthRedirect(status, reason) {
    const url = new URL("http://localhost:8080/");
    url.searchParams.set("oauth", status);
    if (reason) url.searchParams.set("reason", reason);
    return url;
  },
};
const session = {
  createSession: async () => { state.sessionCreates += 1; return { refreshToken: "refresh", csrfToken: "csrf" }; },
  issueSessionCookie() {},
};
const originalLoad = Module._load;
Module._load = function (request, parent, isMain) {
  if (request.endsWith("/lib/db")) return { __esModule: true, default: async () => {} };
  if (request.endsWith("/models/User")) return { __esModule: true, default: User };
  if (request.endsWith("/models/AuthAccount")) return { __esModule: true, default: AuthAccount };
  if (request.endsWith("/lib/google-oauth")) return oauth;
  if (request.endsWith("/lib/session")) return session;
  return originalLoad.call(this, request, parent, isMain);
};
const callback = require(path.join(root, "app/api/auth/google/callback/route.ts"));
Module._load = originalLoad;
const { NextRequest } = require("next/server");
const originalLoadForLink = Module._load;
Module._load = function (request, parent, isMain) {
  if (request.endsWith("/lib/auth")) return { verifyAuth: async () => state.linkAuthError || { user: { _id: "owner-1" } } };
  if (request.endsWith("/lib/google-oauth")) return oauth;
  return originalLoadForLink.call(this, request, parent, isMain);
};
const linkStart = require(path.join(root, "app/api/auth/google/link/start/route.ts"));
Module._load = originalLoadForLink;

function makeRequest() {
  return new NextRequest("http://localhost:3000/api/auth/google/callback?code=mock-code&state=expected-state");
}

test("verified Google email conflict gives a clear explicit-link path without changing accounts", async () => {
  state.linkUserId = null;
  state.existingAccount = null;
  state.sameEmailUser = { _id: "owner-1", email: "owner@example.test" };
  state.accountCreates = [];
  const response = await callback.GET(makeRequest());
  const destination = new URL(response.headers.get("location"));
  assert.equal(response.status, 307);
  assert.equal(destination.searchParams.get("reason"), "google_callback_account_conflict");
  assert.equal(state.accountCreates.length, 0);
});

test("authenticated explicit linking attaches the Google subject to the existing owner and returns a linked success", async () => {
  state.linkUserId = "owner-1";
  state.existingAccount = null;
  state.sameEmailUser = null;
  state.accountCreates = [];
  const response = await callback.GET(makeRequest());
  const destination = new URL(response.headers.get("location"));
  assert.equal(response.status, 307);
  assert.equal(destination.searchParams.get("oauth"), "success");
  assert.equal(destination.searchParams.get("reason"), "google_linked");
  assert.equal(state.accountCreates.length, 1);
  assert.equal(String(state.accountCreates[0].userId), "owner-1");
  assert.equal(state.accountCreates[0].provider, "google");
  assert.equal(state.accountCreates[0].providerSubject, "google-subject");
});

test("Google link start requires authentication and signs link state for the authenticated owner", async () => {
  state.linkAuthError = { error: "Authentication required", status: 401 };
  state.stateCookieWritten = false;
  const options = await linkStart.OPTIONS(new NextRequest("http://localhost:3000/api/auth/google/link/start", { method: "OPTIONS", headers: { origin: "http://localhost:8080" } }));
  assert.equal(options.status, 204);
  assert.equal(options.headers.get("access-control-allow-origin"), "http://localhost:8080");

  const disallowed = await linkStart.POST(new NextRequest("http://localhost:3000/api/auth/google/link/start", { method: "POST", headers: { origin: "https://attacker.example" } }));
  assert.equal(disallowed.status, 403);

  const unauthorized = await linkStart.POST(new NextRequest("http://localhost:3000/api/auth/google/link/start", { method: "POST", headers: { origin: "http://localhost:8080" } }));
  assert.equal(unauthorized.status, 401);
  assert.equal(state.stateCookieWritten, false);

  state.linkAuthError = null;
  const response = await linkStart.POST(new NextRequest("http://localhost:3000/api/auth/google/link/start", { method: "POST", headers: { origin: "http://localhost:8080" } }));
  const body = await response.json();
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("access-control-allow-origin"), "http://localhost:8080");
  assert.equal(body.authorizationUrl, "https://accounts.google.com/mock?state=link-state");
  assert.equal(state.stateCookieWritten, true);
});
