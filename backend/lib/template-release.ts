import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import type { BuildExecutor } from "./template-build";
import { verifyAndPackageArtifact } from "./template-build";
import { LocalFilesystemStorageAdapter, type TemplateStorageAdapter } from "./template-storage";
import { createConfiguredBuildExecutor } from "./template-build-runtime";
import { resolveCanonicalTemplateDir } from "./template-integrations/resolver";
import { loadCanonicalManifest } from "./template-pipeline/pipeline";
import { AdapterRegistry } from "./template-pipeline/registry";
import { PUBLIC_PROFILE_SCHEMA_VERSION } from "./public-profile-dto";
import { DEVPORTFOLIO_RUNTIME_CONTRACT, prepareDevPortfolioRuntimeSource } from "./template-integrations/devportfolio/runtime";

const SKIP_DIRS = new Set([".git", "node_modules", "dist", "build", ".astro", ".next", ".turbo", ".cache", ".vscode", ".cursor"]);
const SKIP_FILES = [/^\.env(?:\..*)?$/i, /\.(?:pem|key|p12|pfx)$/i, /(?:id_rsa|id_ed25519)/i];
const ID_RE = /^[a-z0-9][a-z0-9_-]{0,63}$/;
const VERSION_RE = /^(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)(?:-[a-zA-Z0-9.-]+)?(?:\+[a-zA-Z0-9.-]+)?$/;

type CentralEntry = {
  id: string;
  version: string;
  integrationStatus: string;
  license?: { gateStatus?: string; commercialUsePermitted?: boolean };
};

export interface TemplateReleaseResult {
  success: boolean;
  status: "BUILT" | "ALREADY_RELEASED";
  templateId: string;
  templateVersion: string;
  manifestSha256: string;
}

export interface TemplateReleaseDependencies {
  getCentralEntry(templateId: string): CentralEntry | undefined;
  resolveCanonicalDir(templateId: string): string;
  loadManifest(templateId: string): any;
  hasAdapter(templateId: string): boolean;
  storage: TemplateStorageAdapter & { root?: string };
  executor?: BuildExecutor;
  getSourceCommit(sourceDir: string): string;
  getExecutor(): Promise<BuildExecutor | undefined>;
  workRoot?: string;
}

function registryEntry(templateId: string): CentralEntry | undefined {
  let current = path.resolve(process.cwd());
  while (true) {
    const file = path.join(current, "templates", "registry.json");
    if (fs.existsSync(file)) {
      const registry = JSON.parse(fs.readFileSync(file, "utf8"));
      return registry.templates?.find((entry: CentralEntry) => entry.id === templateId);
    }
    const parent = path.dirname(current);
    if (parent === current) break;
    current = parent;
  }
  return undefined;
}

function copyCanonicalSource(source: string, destination: string) {
  let bytes = 0;
  const walk = (from: string, to: string) => {
    for (const entry of fs.readdirSync(from, { withFileTypes: true })) {
      if (from === source && SKIP_DIRS.has(entry.name)) continue;
      const src = path.join(from, entry.name);
      if (SKIP_FILES.some((pattern) => pattern.test(entry.name))) continue;
      const dest = path.join(to, entry.name);
      const stat = fs.lstatSync(src);
      if (stat.isSymbolicLink()) throw new Error(`Canonical source contains a symbolic link: ${entry.name}.`);
      if (stat.isDirectory()) {
        fs.mkdirSync(dest, { recursive: true, mode: 0o700 });
        walk(src, dest);
      } else if (stat.isFile()) {
        bytes += stat.size;
        if (bytes > 350 * 1024 * 1024) throw new Error("Canonical source exceeds the release size limit.");
        fs.copyFileSync(src, dest, fs.constants.COPYFILE_EXCL);
      } else {
        throw new Error(`Canonical source contains an unsupported filesystem entry: ${entry.name}.`);
      }
    }
  };
  walk(source, destination);
}

function configureArtifactBase(templateId: string, version: string, sourceDir: string) {
  const base = `/api/public/template-artifact/${templateId}/${version}/`;
  const manifest = JSON.parse(fs.readFileSync(path.join(sourceDir, "template.json"), "utf8"));
  if (templateId === "tpl-devportfolio") {
    prepareDevPortfolioRuntimeSource(sourceDir);
    const file = path.join(sourceDir, "astro.config.mjs");
    let code = fs.readFileSync(file, "utf8");
    code = code.replace(/defineConfig\s*\(\s*\{/, (match) => `${match}\n  base: ${JSON.stringify(base.slice(0, -1))},`);
    fs.writeFileSync(file, code, "utf8");
  } else {
    const file = path.join(sourceDir, "vite.config.js");
    let code = fs.readFileSync(file, "utf8");
    if (/\bbase\s*:\s*["'][^"']*["']/.test(code)) code = code.replace(/\bbase\s*:\s*["'][^"']*["']/, `base: ${JSON.stringify(base)}`);
    else code = code.replace(/defineConfig\s*\(\s*\{/, (match) => `${match}\n  base: ${JSON.stringify(base)},`);
    fs.writeFileSync(file, code, "utf8");
    if (templateId === "tpl-mayank-vite") {
      const appFile = path.join(sourceDir, "src", "App.jsx");
      let app = fs.readFileSync(appFile, "utf8");
      if (app.includes("<BrowserRouter>")) app = app.replace("<BrowserRouter>", "<BrowserRouter basename={new URL('.', document.baseURI).pathname.replace(/\\/+$/, '') || '/'}>");
      fs.writeFileSync(appFile, app, "utf8");
      const endpointsFile = path.join(sourceDir, "src", "constants", "endpoints.js");
      // Keep native profile JSON URLs relative to the document so the OneVue
      // owner/public route can bind them to the correct profile revision.
      const endpoints = fs.readFileSync(endpointsFile, "utf8");
      if (!/profile\/home\.json/.test(endpoints)) throw new Error("Mayank runtime JSON endpoint contract changed; release requires review.");
    } else {
      const fileUtils = path.join(sourceDir, "src", "hooks", "utils", "_file-utils.js");
      let source = fs.readFileSync(fileUtils, "utf8");
      const original = "const baseUrl = _fileUtils.BASE_URL || \"\"";
      if (!source.includes(original)) throw new Error("Ryan Modular runtime data loader contract changed; release requires review.");
      source = source.replace(original, "const baseUrl = document.querySelector('base')?.getAttribute('href') || _fileUtils.BASE_URL || \"\"");
      const originalResolvedPath = "const fullPath = baseUrl + path";
      if (!source.includes(originalResolvedPath)) throw new Error("Ryan Modular runtime path resolver contract changed; release requires review.");
      source = source.replace(originalResolvedPath, 'const fullPath = path.startsWith("/api/public/template-artifact/") ? path : baseUrl + path');
      fs.writeFileSync(fileUtils, source, "utf8");
    }
  }
  return { manifest, runtimeDataContract: DEVPORTFOLIO_RUNTIME_CONTRACT };
}

function rewriteArtifactRootAssets(outputDir: string, templateId: string, version: string) {
  const base = `/api/public/template-artifact/${templateId}/${version}/`;
  const visit = (dir: string) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) { visit(full); continue; }
      if (!/\.(?:html|js|css|mjs)$/.test(entry.name)) continue;
      let content = fs.readFileSync(full, "utf8");
      content = content.replace(/(["'(])\/(images|media|fonts|assets|profile|_onevue)\//g, `$1${base}$2/`);
      content = content.replace(/(["'(])\/data\/(?!(?:profile\.json|sections(?:\.json|\/)))/g, `$1${base}data/`);
      content = content.replace(/(["'(])\/(favicon\.svg|favicon\.ico|manifest\.json)/g, `$1${base}$2`);
      fs.writeFileSync(full, content, "utf8");
    }
  };
  visit(outputDir);
}

function gitCommit(sourceDir: string): string {
  try {
    return execFileSync("git", ["-C", sourceDir, "rev-parse", "HEAD"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
  } catch {
    return "";
  }
}

function defaults(): TemplateReleaseDependencies {
  return {
    getCentralEntry: registryEntry,
    resolveCanonicalDir: resolveCanonicalTemplateDir,
    loadManifest: loadCanonicalManifest,
    hasAdapter: (templateId) => AdapterRegistry.has(templateId),
    storage: new LocalFilesystemStorageAdapter(),
    getSourceCommit: gitCommit,
    async getExecutor() {
      const configured = await createConfiguredBuildExecutor();
      return configured.executor;
    },
  };
}

function assertReleaseable(entry: CentralEntry | undefined, manifest: any, hasAdapter: boolean, requestedVersion?: string) {
  if (!entry || !manifest || (requestedVersion && (entry.version !== requestedVersion || manifest.version !== requestedVersion)) || entry.version !== manifest.version) {
    throw new Error("Template version does not match the central registry and canonical manifest.");
  }
  if (!hasAdapter || !["READY", "READY_PILOT"].includes(entry.integrationStatus)) throw new Error("Template has no verified, ready Phase 5 adapter.");
  if (entry.license?.gateStatus !== "VERIFIED_APPROVED" || entry.license.commercialUsePermitted !== true) throw new Error("Template license is not approved for release.");
}

export async function releaseIntegratedTemplateArtifact(input: {
  templateId: string;
  templateVersion: string;
  explicitConfirmation: boolean;
}, overrides: Partial<TemplateReleaseDependencies> = {}): Promise<TemplateReleaseResult> {
  const deps = { ...defaults(), ...overrides };
  const { templateId, templateVersion } = input;
  if (!ID_RE.test(templateId) || !VERSION_RE.test(templateVersion)) throw new Error("Invalid template identity or version.");
  if (input.explicitConfirmation !== true) throw new Error("Explicit release confirmation is required.");

  const entry = deps.getCentralEntry(templateId);
  const manifest = deps.loadManifest(templateId);
  assertReleaseable(entry, manifest, deps.hasAdapter(templateId), templateVersion);

  const canonicalDir = fs.realpathSync(deps.resolveCanonicalDir(templateId));
  const packageJson = JSON.parse(fs.readFileSync(path.join(canonicalDir, "package.json"), "utf8"));
  const expectedScript = templateId === "tpl-devportfolio" ? "astro build" : "vite build";
  if (packageJson.scripts?.build !== expectedScript) throw new Error("Canonical build script is not approved.");
  const sourceCommitSha = deps.getSourceCommit(canonicalDir);
  if (!/^[a-f0-9]{40}$/.test(sourceCommitSha)) throw new Error("Canonical template source has no verifiable Git commit.");

  const storage = deps.storage;
  if (!storage.root) throw new Error("This release workflow requires the configured immutable filesystem artifact store to provide an exclusive release lock.");
  const lockPath = path.join(storage.root, `.release-${templateId}-${templateVersion}.lock`);
  let lockFd: number;
  try { lockFd = fs.openSync(lockPath, "wx", 0o600); }
  catch { throw new Error("A release for this template version is already active or its previous lock needs administrator review."); }
  let workDir = "";
  try {
    fs.writeFileSync(lockFd, JSON.stringify({ templateId, templateVersion, sourceCommitSha, startedAt: new Date().toISOString(), pid: process.pid }));
    const workRoot = deps.workRoot || os.tmpdir();
    workDir = fs.mkdtempSync(path.join(workRoot, "onevue-template-release-"));
    const existing = await storage.validateStoredArtifact(templateId, templateVersion);
    if (existing.success && existing.manifest) {
      if (existing.manifest.sourceCommitSha !== sourceCommitSha) throw new Error("An immutable artifact already exists for this version but was built from a different source commit.");
      return { success: true, status: "ALREADY_RELEASED", templateId, templateVersion, manifestSha256: existing.manifest.manifestSha256 || "" };
    }
    if (await storage.checkVersionExists(templateId, templateVersion)) throw new Error("An invalid or incomplete artifact already occupies this immutable version.");

    const executor = deps.executor || await deps.getExecutor();
    if (!executor) throw new Error("Secure template build runtime unavailable; OCI preflight failed or is not configured.");
    const sourceStage = path.join(workDir, "source");
    const outputDir = path.join(workDir, "output");
    fs.mkdirSync(sourceStage, { recursive: true, mode: 0o700 });
    copyCanonicalSource(canonicalDir, sourceStage);
    const adapted = configureArtifactBase(templateId, templateVersion, sourceStage);

    const built = await executor.executeBuild({ sourceDir: sourceStage, outputDir, buildScript: "npm run build" });
    if (!built.success || !built.outputDir) throw new Error(built.error || "OCI template build failed.");
    rewriteArtifactRootAssets(built.outputDir, templateId, templateVersion);
    const packaged = verifyAndPackageArtifact(built.outputDir, {
      templateId,
      templateVersion,
      sourceCommitSha,
      runtimeDataContract: adapted.runtimeDataContract,
      supportedDtoVersions: [PUBLIC_PROFILE_SCHEMA_VERSION],
    });
    if (!packaged.valid || !packaged.manifest) throw new Error(packaged.error || "Built artifact failed integrity packaging.");
    const stored = await storage.storeArtifact(templateId, templateVersion, built.outputDir, packaged.manifest);
    if (!stored.success) throw new Error(stored.error || "Immutable artifact storage rejected the release.");
    const verified = await storage.validateStoredArtifact(templateId, templateVersion);
    if (!verified.success || !verified.manifest || verified.manifest.manifestSha256 !== packaged.manifestSha256) throw new Error("Stored release failed post-write artifact validation.");
    return { success: true, status: "BUILT", templateId, templateVersion, manifestSha256: packaged.manifestSha256 || "" };
  } finally {
    try { fs.closeSync(lockFd); } catch {}
    try { fs.rmSync(lockPath, { force: true }); } catch {}
    if (workDir) try { fs.rmSync(workDir, { recursive: true, force: true }); } catch {}
  }
}

