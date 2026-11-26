import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import type { TemplateData } from "../profile-architecture/types";
import type { BuildExecutor } from "../template-build";
import { createConfiguredBuildExecutor } from "../template-build-runtime";
import { resolveCanonicalTemplateDir } from "../template-integrations/resolver";
import { DevPortfolioInjector, MayankViteInjector, RyanModularInjector } from "../template-integrations";
import { loadCanonicalManifest } from "../template-pipeline/pipeline";
import { AdapterRegistry } from "../template-pipeline/registry";
import "../template-integrations";

export const TEMPLATE_RENDERERS = ["tpl-devportfolio", "tpl-mayank-vite", "tpl-ryan-modular"] as const;
export type RenderableTemplateId = (typeof TEMPLATE_RENDERERS)[number];
const PREVIEW_TTL_MS = 10 * 60 * 1000;
export const PREVIEW_ACTIVE_LEASE_MS = 45 * 60 * 1000;
const SKIP_DIRS = new Set([".git", "node_modules", "dist", "build", ".astro", ".next", ".turbo", ".cache", ".vscode", ".cursor", "docs", ".github"]);
const SKIP_FILES = [/^\.env(?:\..*)?$/i, /\.(?:pem|key|p12|pfx)$/i, /(?:id_rsa|id_ed25519)/i];
let activeBuilds = 0;
const MAX_CONCURRENT_PREVIEW_BUILDS = 2;
export function previewRoot(): string {
  return path.resolve(process.env.ONEVUE_TEMPLATE_PREVIEW_ROOT || path.join(process.cwd(), ".preview-artifacts"));
}

export interface StoredPreview {
  previewId: string;
  ownerId: string;
  templateId: RenderableTemplateId;
  templateVersion?: string;
  expiresAt: number;
  outputDir: string;
  artifactBacked?: boolean;
  runtimeFiles?: Record<string, string>;
  editorOverrides?: import("../template-editor/overrides").EditorOverrides;
  editorTextDefaults?: Record<string, string>;
  editorImageDefaults?: Record<string, string>;
  parentOrigin?: string;
}

export interface RenderingOptions {
  templateId: string;
  data: TemplateData;
  nativeData: any;
  ownerId: string;
  parentOrigin?: string;
  executor?: BuildExecutor;
  rootDir?: string;
  signal?: AbortSignal;
}

function inside(root: string, candidate: string): boolean {
  const relative = path.relative(root, candidate);
  return relative === "" || (!relative.startsWith(`..${path.sep}`) && relative !== ".." && !path.isAbsolute(relative));
}

function findRegistry(): string {
  let current = path.resolve(process.cwd());
  while (true) {
    const candidate = path.join(current, "templates", "registry.json");
    if (fs.existsSync(candidate)) return candidate;
    const parent = path.dirname(current);
    if (parent === current) break;
    current = parent;
  }
  throw new Error("The verified template registry is unavailable.");
}

export function isRenderableTemplate(templateId: string): templateId is RenderableTemplateId {
  return (TEMPLATE_RENDERERS as readonly string[]).includes(templateId) && AdapterRegistry.has(templateId);
}

function verifiedTemplate(templateId: string) {
  if (!isRenderableTemplate(templateId)) throw new Error("Template is not enabled for original frontend rendering.");
  const registry = JSON.parse(fs.readFileSync(findRegistry(), "utf8"));
  const entry = (registry.templates || []).find((item: any) => item.id === templateId);
  const manifest = loadCanonicalManifest(templateId);
  if (!entry || !manifest || entry.version !== manifest.version || !["READY", "READY_PILOT"].includes(entry.integrationStatus)) {
    throw new Error("Template registry and canonical manifest verification failed.");
  }
  if (entry.license?.gateStatus !== "VERIFIED_APPROVED" || entry.license?.commercialUsePermitted !== true) {
    throw new Error("Template does not have a verified license for rendering.");
  }
  const sourceDir = fs.realpathSync(resolveCanonicalTemplateDir(templateId));
  const packagePath = path.join(sourceDir, "package.json");
  const pkg = JSON.parse(fs.readFileSync(packagePath, "utf8"));
  const expectedBuild = templateId === "tpl-devportfolio" ? "astro build" : "vite build";
  if (pkg.scripts?.build !== expectedBuild) throw new Error("Canonical template build command is not approved.");
  return { manifest, sourceDir };
}

function copyVerifiedTree(source: string, target: string) {
  let count = 0;
  let totalBytes = 0;
  const visit = (from: string, to: string) => {
    for (const entry of fs.readdirSync(from, { withFileTypes: true })) {
      if (entry.isDirectory() && SKIP_DIRS.has(entry.name)) continue;
      if (SKIP_FILES.some((pattern) => pattern.test(entry.name))) continue;
      const src = path.join(from, entry.name);
      const dest = path.join(to, entry.name);
      const stat = fs.lstatSync(src);
      if (stat.isSymbolicLink() || (!stat.isDirectory() && !stat.isFile())) throw new Error(`Unsafe canonical source entry '${entry.name}'.`);
      if (stat.isDirectory()) {
        fs.mkdirSync(dest, { recursive: true, mode: 0o700 });
        visit(src, dest);
      } else {
        count += 1;
        totalBytes += stat.size;
        if (count > 15000 || totalBytes > 350 * 1024 * 1024) throw new Error("Template source exceeds preview staging limits.");
        fs.copyFileSync(src, dest, fs.constants.COPYFILE_EXCL);
        try { fs.chmodSync(dest, 0o600); } catch { /* Windows ACLs are inherited from the private preview directory. */ }
      }
    }
  };
  visit(source, target);
}

function viteBase(sourceDir: string, base: string) {
  const configPath = path.join(sourceDir, "vite.config.js");
  let config = fs.readFileSync(configPath, "utf8");
  if (/\bbase\s*:\s*["'][^"']*["']/.test(config)) {
    config = config.replace(/\bbase\s*:\s*["'][^"']*["']/, `base: ${JSON.stringify(base)}`);
  } else {
    config = config.replace(/defineConfig\s*\(\s*\{/, (match) => `${match}\n  base: ${JSON.stringify(base)},`);
  }
  fs.writeFileSync(configPath, config, "utf8");
}

function prepareTemplate(templateId: RenderableTemplateId, sourceDir: string, nativeData: any, base: string) {
  if (templateId === "tpl-devportfolio") {
    DevPortfolioInjector.injectSiteConfig(sourceDir, nativeData);
    const astroConfig = path.join(sourceDir, "astro.config.mjs");
    let text = fs.readFileSync(astroConfig, "utf8");
    text = text.replace(/defineConfig\s*\(\s*\{/, (match) => `${match}\n  base: ${JSON.stringify(base.slice(0, -1))},`);
    fs.writeFileSync(astroConfig, text, "utf8");
    return;
  }

  viteBase(sourceDir, base);
  if (templateId === "tpl-mayank-vite") {
    const appPath = path.join(sourceDir, "src", "App.jsx");
    const app = fs.readFileSync(appPath, "utf8");
    if (!app.includes("<BrowserRouter basename={import.meta.env.BASE_URL}>")) {
      fs.writeFileSync(appPath, app.replace("<BrowserRouter>", "<BrowserRouter basename={import.meta.env.BASE_URL}>"), "utf8");
    }
    MayankViteInjector.injectPayload(sourceDir, nativeData);
    const endpointsPath = path.join(sourceDir, "src", "constants", "endpoints.js");
    let endpoints = fs.readFileSync(endpointsPath, "utf8");
    endpoints = endpoints.replace(/:\s*(['"])profile\//g, `: ${JSON.stringify(base)} + 'profile/`);
    fs.writeFileSync(endpointsPath, endpoints, "utf8");
    return;
  }

  RyanModularInjector.injectPayload(sourceDir, nativeData);
}

function rewriteKnownRootAssets(outputDir: string, base: string) {
  const visit = (dir: string) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) { visit(full); continue; }
      if (!/\.(?:html|js|css)$/.test(entry.name)) continue;
      let content = fs.readFileSync(full, "utf8");
      content = content.replace(/(["'(])\/(images|media|fonts|assets|profile|data)\//g, `$1${base}$2/`);
      content = content.replace(/(["'(])\/(manifest\.json|favicon\.ico|favicon\.svg)/g, `$1${base}$2`);
      fs.writeFileSync(full, content, "utf8");
    }
  };
  visit(outputDir);
}

function validateRenderedOutput(outputDir: string) {
  let fileCount = 0;
  let totalBytes = 0;
  const visit = (dir: string) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const absolute = path.join(dir, entry.name);
      const stat = fs.lstatSync(absolute);
      if (stat.isSymbolicLink() || (!stat.isDirectory() && !stat.isFile())) throw new Error("Rendered output contains an unsafe filesystem entry.");
      if (stat.isDirectory()) { visit(absolute); continue; }
      const relative = path.relative(outputDir, absolute).replace(/\\/g, "/");
      if (SKIP_FILES.some((pattern) => pattern.test(relative))) throw new Error("Rendered output contains a prohibited secret file.");
      fileCount += 1; totalBytes += stat.size;
      if (fileCount > 10000 || totalBytes > 256 * 1024 * 1024) throw new Error("Rendered output exceeds preview delivery limits.");
    }
  };
  visit(outputDir);
  if (!fs.existsSync(path.join(outputDir, "index.html"))) throw new Error("Rendered frontend has no index.html entrypoint.");
}

export async function renderActualTemplate(options: RenderingOptions): Promise<StoredPreview> {
  if (activeBuilds >= MAX_CONCURRENT_PREVIEW_BUILDS) throw new Error("PREVIEW_BUILD_CAPACITY: Preview build capacity is busy. Retry shortly.");
  activeBuilds += 1;
  try {
    return await renderActualTemplateWithinLimit(options);
  } finally {
    activeBuilds = Math.max(0, activeBuilds - 1);
  }
}

async function renderActualTemplateWithinLimit(options: RenderingOptions): Promise<StoredPreview> {
  const templateId = options.templateId;
  if (!isRenderableTemplate(templateId)) throw new Error("Template is not available for rendering.");
  const { sourceDir: canonical } = verifiedTemplate(templateId);
  const { executor: configuredExecutor, resolution } = options.executor
    ? { executor: options.executor, resolution: null }
    : await createConfiguredBuildExecutor();
  const executor = options.executor || configuredExecutor;
  if (!executor) throw new Error(`Secure template build runtime unavailable: ${resolution?.status.reason || "configure an approved isolated build runtime"}`);

  const previewId = crypto.randomBytes(24).toString("base64url");
  const root = path.resolve(options.rootDir || previewRoot());
  const sessionDir = path.resolve(root, previewId);
  if (!inside(root, sessionDir) || sessionDir === root) throw new Error("Invalid preview workspace path.");
  const sourceStaging = path.join(sessionDir, "source");
  const outputDir = path.join(sessionDir, "output");
  fs.mkdirSync(root, { recursive: true, mode: 0o700 });
  fs.mkdirSync(sessionDir, { mode: 0o700 });
  fs.mkdirSync(sourceStaging, { mode: 0o700 });
  try { fs.chmodSync(root, 0o700); fs.chmodSync(sessionDir, 0o700); } catch { /* Windows ACLs are inherited from the private application directory. */ }
  const activeLeasePath = path.join(sessionDir, ".active-lease");
  fs.writeFileSync(activeLeasePath, "active", { mode: 0o600 });
  const heartbeat = setInterval(() => {
    try { const now = new Date(); fs.utimesSync(activeLeasePath, now, now); } catch { /* The renderer's cleanup path owns failures. */ }
  }, 30_000);
  heartbeat.unref?.();
  try {
    copyVerifiedTree(canonical, sourceStaging);
    const base = `/api/templates/render/${previewId}/`;
    prepareTemplate(templateId, sourceStaging, options.nativeData, base);
    const built = await executor.executeBuild({ sourceDir: sourceStaging, outputDir, buildScript: "npm run build", signal: options.signal });
    if (!built.success || !built.outputDir) throw new Error(built.error || "Isolated frontend build failed.");
    const indexPath = path.join(outputDir, "index.html");
    validateRenderedOutput(outputDir);
    rewriteKnownRootAssets(outputDir, base);
    fs.rmSync(sourceStaging, { recursive: true, force: true });
    const expiresAt = Date.now() + PREVIEW_TTL_MS;
    const meta = { ownerId: options.ownerId, templateId, expiresAt, parentOrigin: options.parentOrigin || "" };
    fs.writeFileSync(path.join(sessionDir, "preview-meta.json"), JSON.stringify(meta), { mode: 0o600 });
    fs.rmSync(activeLeasePath, { force: true });
    return { previewId, ownerId: options.ownerId, templateId, expiresAt, outputDir, parentOrigin: options.parentOrigin };
  } catch (error) {
    fs.rmSync(sessionDir, { recursive: true, force: true });
    throw error;
  } finally {
    clearInterval(heartbeat);
  }
}

export function readStoredPreview(root: string, previewId: string): StoredPreview | null {
  if (!/^[A-Za-z0-9_-]{32}$/.test(previewId)) return null;
  const base = path.resolve(root);
  const sessionDir = path.resolve(base, previewId);
  if (!inside(base, sessionDir) || sessionDir === base) return null;
  try {
    const directoryStat = fs.lstatSync(sessionDir);
    const metadataPath = path.join(sessionDir, "preview-meta.json");
    const metadataStat = fs.lstatSync(metadataPath);
    if (!directoryStat.isDirectory() || directoryStat.isSymbolicLink() || !metadataStat.isFile() || metadataStat.isSymbolicLink() || metadataStat.size > 2 * 1024 * 1024) return null;
    const meta = JSON.parse(fs.readFileSync(metadataPath, "utf8"));
    if (typeof meta.ownerId !== "string" || typeof meta.expiresAt !== "number" || !TEMPLATE_RENDERERS.includes(meta.templateId)) return null;
    if (meta.artifactBacked === true) {
      if (typeof meta.templateVersion !== "string" || !meta.runtimeFiles || typeof meta.runtimeFiles !== "object" || Array.isArray(meta.runtimeFiles)) return null;
      let runtimeBytes = 0;
      for (const [relative, content] of Object.entries(meta.runtimeFiles)) {
        if (!/^(?:profile|data|_onevue)\/[a-z0-9_/-]+\.json$/.test(relative) || relative.split("/").includes("..") || typeof content !== "string") return null;
        runtimeBytes += Buffer.byteLength(content);
        if (runtimeBytes > 2 * 1024 * 1024) return null;
      }
    }
    if (meta.expiresAt <= Date.now()) {
      fs.rmSync(sessionDir, { recursive: true, force: true });
      return null;
    }
    return { previewId, ownerId: meta.ownerId, templateId: meta.templateId, templateVersion: typeof meta.templateVersion === "string" ? meta.templateVersion : undefined, expiresAt: meta.expiresAt, outputDir: path.join(sessionDir, "output"), artifactBacked: meta.artifactBacked === true, runtimeFiles: meta.artifactBacked === true ? meta.runtimeFiles : undefined, editorOverrides: meta.artifactBacked === true ? meta.editorOverrides : undefined, editorTextDefaults: meta.artifactBacked === true ? meta.editorTextDefaults : undefined, editorImageDefaults: meta.artifactBacked === true ? meta.editorImageDefaults : undefined, parentOrigin: typeof meta.parentOrigin === "string" ? meta.parentOrigin : "" };
  } catch { return null; }
}

export function cleanupExpiredPreviews(root: string) {
  try {
    for (const name of fs.readdirSync(root)) {
      if (!/^[A-Za-z0-9_-]{32}$/.test(name)) continue;
      const dir = path.resolve(root, name);
      if (!inside(path.resolve(root), dir) || dir === path.resolve(root)) continue;
      const leasePath = path.join(dir, ".active-lease");
      try {
        if (Date.now() - fs.statSync(leasePath).mtimeMs <= PREVIEW_ACTIVE_LEASE_MS) continue;
      } catch { /* No active build lease exists. */ }
      try {
        const meta = JSON.parse(fs.readFileSync(path.join(dir, "preview-meta.json"), "utf8"));
        if (typeof meta.expiresAt !== "number" || meta.expiresAt <= Date.now()) fs.rmSync(dir, { recursive: true, force: true });
      } catch {
        try {
          if (Date.now() - fs.statSync(dir).mtimeMs > PREVIEW_TTL_MS * 12) fs.rmSync(dir, { recursive: true, force: true });
        } catch { /* Ignore entries concurrently removed by another cleanup request. */ }
      }
    }
  } catch { /* Root does not exist yet. */ }
}

const cleanupTimer = setInterval(() => cleanupExpiredPreviews(previewRoot()), 60_000);
cleanupTimer.unref?.();
