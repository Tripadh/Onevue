import fs from "node:fs";
import path from "node:path";
import { loadCanonicalManifest } from "./template-pipeline/pipeline";
import { AdapterRegistry } from "./template-pipeline/registry";
import { normalizeDomain } from "./template-pipeline/compatibility";
import "./template-integrations/devportfolio/adapter";
import "./template-integrations/mayank-vite/adapter";
import "./template-integrations/ryan-modular/adapter";
import { registerNextJsDirectAdapters } from "./template-integrations/nextjs-direct/register";

export interface IntegratedTemplateCatalogItem {
  id: string;
  name: string;
  version: string;
  supportedDomains: string[];
  approvedDomains: string[];
  framework: string;
  renderMode: "oci-artifact" | "nextjs-direct";
  integrationStatus: "integrated" | "unavailable";
  previewAvailable: boolean;
  selectable: boolean;
  role: "integrated";
  supportedSections: string[];
  supportedFieldTypes: string[];
  hiddenFieldTypes: string[];
  identities: string[];
  presentation: Record<string, boolean>;
  media: Record<string, boolean>;
  limits: unknown[];
  description: string;
  thumbnail: string | null;
  editor: any;
}

function findRegistryPath(): string {
  let current = path.resolve(process.cwd());
  while (true) {
    const candidate = path.join(current, "templates", "registry.json");
    if (fs.existsSync(candidate)) return candidate;
    const parent = path.dirname(current);
    if (parent === current) break;
    current = parent;
  }
  throw new Error("The central template registry is unavailable.");
}

function availableThumbnail(value: unknown): string | null {
  if (typeof value !== "string" || !value.startsWith("/templates/previews/")) return null;
  const fileName = value.slice("/templates/previews/".length);
  if (!/^[a-zA-Z0-9_-]+\.(?:png|jpe?g|webp|avif)$/i.test(fileName)) return null;
  let current = path.resolve(process.cwd());
  while (true) {
    const publicRoot = path.join(current, "frontend", "public");
    const candidate = path.resolve(publicRoot, "templates", "previews", fileName);
    const relative = path.relative(publicRoot, candidate);
    if (!relative.startsWith("..") && !path.isAbsolute(relative) && fs.existsSync(candidate) && fs.statSync(candidate).isFile()) return value;
    const parent = path.dirname(current);
    if (parent === current) break;
    current = parent;
  }
  return null;
}

/** Maps registry entries through canonical manifests, Phase 5 adapters, or approved direct React runtimes. */
export function buildIntegratedTemplateCatalog(
  registry: any,
  dependencies: {
    loadManifest?: (id: string) => any;
    hasAdapter?: (id: string) => boolean;
  } = {}
): IntegratedTemplateCatalogItem[] {
  const loadManifest = dependencies.loadManifest || loadCanonicalManifest;
  const hasAdapter = dependencies.hasAdapter || AdapterRegistry.has.bind(AdapterRegistry);

  return (Array.isArray(registry?.templates) ? registry.templates : []).map((entry: any) => {
    const manifest = typeof entry?.id === "string" ? loadManifest(entry.id) : null;
    const versionMatches = Boolean(manifest && entry.version === manifest.version);
    const verifiedLicense = Boolean(
      manifest?.license?.gateStatus === "VERIFIED_APPROVED" &&
      manifest.license.commercialUsePermitted === true &&
      entry.license?.gateStatus === "VERIFIED_APPROVED" &&
      entry.license.commercialUsePermitted === true
    );
    const directRuntimeReady = Boolean(
      manifest?.renderMode === "nextjs-direct" &&
      entry.renderMode === "nextjs-direct" &&
      entry.runtime === "nextjs-direct" &&
      entry.integrationStatus === "READY" &&
      versionMatches &&
      verifiedLicense
    );
    const adapterRuntimeReady = Boolean(
      manifest && hasAdapter(entry.id) &&
      ["READY", "READY_PILOT"].includes(entry.integrationStatus) &&
      versionMatches
    );
    const sourceDomains = Array.isArray(manifest?.supportedDomains) ? manifest.supportedDomains : [];
    const supportedDomains = sourceDomains.map((domain: string) => normalizeDomain(domain)).filter(Boolean);
    const approvedDomains = Object.entries(registry?.domainCatalog || {})
      .filter(([, domain]: [string, any]) => Array.isArray(domain?.approvedTemplates) && domain.approvedTemplates.includes(entry.id))
      .map(([domain]) => normalizeDomain(domain))
      .filter((domain): domain is string => Boolean(domain));
    const integrated = verifiedLicense && (directRuntimeReady || adapterRuntimeReady);
    return {
      id: String(entry?.id || ""),
      name: String(entry?.name || entry?.id || "Template"),
      version: String(manifest?.version || entry?.version || ""),
      supportedDomains,
      approvedDomains,
      framework: String(manifest?.framework || entry?.framework || "unknown"),
      renderMode: entry?.renderMode === "nextjs-direct" ? "nextjs-direct" : "oci-artifact",
      integrationStatus: integrated ? "integrated" : "unavailable",
      previewAvailable: integrated,
      selectable: integrated && approvedDomains.some((domain) => supportedDomains.includes(domain)),
      role: "integrated",
      supportedSections: Array.isArray(manifest?.sections) ? manifest.sections.map((section: any) => section.id).filter(Boolean) : [],
      supportedFieldTypes: [],
      hiddenFieldTypes: [],
      identities: sourceDomains,
      presentation: { accentColor: true, themeMode: true, typography: false, sectionVisibility: true, sectionOrder: true, entryOrder: true },
      media: { images: true, galleries: false, videoFile: false, videoEmbed: false, externalVideoUrl: true, privateAssets: true },
      limits: [],
      description: String(manifest?.description || entry?.pilotRole || "Portfolio template"),
      thumbnail: availableThumbnail(manifest?.previewImage),
      editor: manifest?.editor?.enabled ? { ...manifest.editor, sections: manifest.sections || [] } : null,
    };
  }).filter((item: IntegratedTemplateCatalogItem) => item.id.length > 0);
}

export function loadIntegratedTemplateCatalog(): IntegratedTemplateCatalogItem[] {
  registerNextJsDirectAdapters();
  const registry = JSON.parse(fs.readFileSync(findRegistryPath(), "utf8"));
  return buildIntegratedTemplateCatalog(registry);
}

