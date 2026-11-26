import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { PUBLIC_PROFILE_SCHEMA_VERSION } from "../public-profile-dto";
import { getDefaultStorageAdapter } from "../template-artifact-delivery";
import { loadCanonicalManifest } from "../template-pipeline/pipeline";
import { MayankViteInjector, RyanModularInjector } from "../template-integrations";
import { DEVPORTFOLIO_RUNTIME_CONTRACT } from "../template-integrations/devportfolio/runtime";
import { applyImageOverrides, applyTextOverrides, readImageSlotDefaults, readTextSlotDefaults, type EditorOverrides } from "../template-editor/overrides";
import { readOwnedAsset } from "../storage/asset-service";
import { isRenderableTemplate, previewRoot, type RenderableTemplateId, type StoredPreview } from "./engine";

export interface RuntimeFilesResult {
  files: Record<string, string>;
  dataRoot: string;
}

/** Serializes already-adapted Phase 5 native payloads; no profile mapping occurs here. */
export function serializeNativeRuntimeFiles(templateId: string, nativeData: any): RuntimeFilesResult {
  const files = templateId === "tpl-devportfolio"
    ? { "_onevue/profile.json": nativeData }
    : templateId === "tpl-mayank-vite"
    ? MayankViteInjector.runtimeFiles(nativeData)
    : templateId === "tpl-ryan-modular"
      ? RyanModularInjector.runtimeFiles(nativeData)
      : null;
  if (!files) throw new Error("This template does not yet have a verified runtime data adapter.");
  const serialized: Record<string, string> = {};
  let totalBytes = 0;
  for (const [relativePath, value] of Object.entries(files)) {
    if (!/^(?:(?:profile|data|_onevue)\/[a-z0-9_/-]+\.json)$/.test(relativePath) || relativePath.split("/").includes("..")) throw new Error("Native adapter produced an unsafe runtime data path.");
    const text = JSON.stringify(value);
    if (typeof text !== "string") throw new Error(`Native adapter returned non-serializable data for ${relativePath}.`);
    totalBytes += Buffer.byteLength(text);
    if (totalBytes > 2 * 1024 * 1024) throw new Error("Runtime profile data exceeds the preview size limit.");
    serialized[relativePath] = text;
  }
  return { files: serialized, dataRoot: templateId === "tpl-devportfolio" ? "_onevue/" : templateId === "tpl-mayank-vite" ? "profile/" : "data/" };
}

export function isRuntimeDataNamespace(templateId: string, relativePath: string): boolean {
  if (!relativePath || relativePath.includes("\\") || relativePath.includes("\0") || relativePath.split("/").some((part) => !part || part === "." || part === "..")) return false;
  if (templateId === "tpl-devportfolio") return relativePath === "_onevue/profile.json";
  if (templateId === "tpl-mayank-vite") return relativePath === "profile" || relativePath.startsWith("profile/");
  if (templateId === "tpl-ryan-modular") return relativePath === "data/profile.json" || relativePath === "data/sections.json" || relativePath.startsWith("data/sections/");
  return false;
}

/** Creates a short-lived owner session over a previously released shared artifact. */
export async function createArtifactBackedOwnerPreview(options: {
  templateId: string;
  templateVersion: string;
  nativeData: any;
  ownerId: string;
  parentOrigin?: string;
  editorOverrides?: EditorOverrides;
  rootDir?: string;
}): Promise<StoredPreview> {
  if (!isRenderableTemplate(options.templateId)) throw new Error("Template is not enabled for original frontend rendering.");
  if (typeof options.ownerId !== "string" || !options.ownerId.trim() || options.ownerId.length > 128) throw new Error("Authenticated owner identity is invalid.");
  const templateId = options.templateId as RenderableTemplateId;
  const manifest = loadCanonicalManifest(templateId);
  if (!manifest || manifest.version !== options.templateVersion) throw new Error("Selected template version does not match its canonical manifest.");
  const artifact = await getDefaultStorageAdapter().validateStoredArtifact(templateId, options.templateVersion);
  if (!artifact.success || !artifact.manifest || artifact.manifest.templateId !== templateId || artifact.manifest.templateVersion !== options.templateVersion) {
    throw new Error("A validated immutable shared template artifact is not available for this version.");
  }
  if (artifact.manifest.runtimeDataContract !== DEVPORTFOLIO_RUNTIME_CONTRACT) throw new Error("Shared artifact has no verified OneVue runtime profile data contract.");
  const editorTextDefaults = readTextSlotDefaults(templateId, options.nativeData);
  const editorImageDefaults = readImageSlotDefaults(templateId, options.nativeData);
  const textAppliedData = applyTextOverrides(templateId, options.nativeData, options.editorOverrides);
  const nativeData = await applyImageOverrides(templateId, textAppliedData, options.editorOverrides, async (assetId, maxBytes) => {
    if (maxBytes < 1) return null;
    const result = await readOwnedAsset(options.ownerId, assetId);
    if (!result || result.asset.purpose !== "portfolio-image" || result.body.length > maxBytes) return null;
    return `data:${result.contentType};base64,${result.body.toString("base64")}`;
  });
  const runtimeFiles = serializeNativeRuntimeFiles(templateId, nativeData);
  if (!artifact.manifest.supportedDtoVersions.includes(PUBLIC_PROFILE_SCHEMA_VERSION)) throw new Error("Shared artifact does not support the public profile schema version.");

  const root = path.resolve(options.rootDir || previewRoot());
  const previewId = crypto.randomBytes(24).toString("base64url");
  const sessionDir = path.resolve(root, previewId);
  const relative = path.relative(root, sessionDir);
  if (relative === "" || relative.startsWith(`..${path.sep}`) || path.isAbsolute(relative)) throw new Error("Invalid preview workspace path.");
  fs.mkdirSync(root, { recursive: true, mode: 0o700 });
  fs.mkdirSync(sessionDir, { mode: 0o700 });
  try { fs.chmodSync(root, 0o700); fs.chmodSync(sessionDir, 0o700); } catch { /* Windows uses inherited ACLs for this private directory. */ }
  const expiresAt = Date.now() + 10 * 60 * 1000;
  const meta = {
    ownerId: options.ownerId,
    templateId,
    templateVersion: options.templateVersion,
    expiresAt,
    parentOrigin: options.parentOrigin || "",
    artifactBacked: true,
    runtimeFiles: runtimeFiles.files,
    runtimeDataRoot: runtimeFiles.dataRoot,
    editorOverrides: options.editorOverrides || {},
    editorTextDefaults,
    editorImageDefaults,
  };
  const serializedMeta = JSON.stringify(meta);
  if (Buffer.byteLength(serializedMeta) > 2 * 1024 * 1024) {
    fs.rmSync(sessionDir, { recursive: true, force: true });
    throw new Error("Owner preview metadata exceeds the storage limit.");
  }
  fs.writeFileSync(path.join(sessionDir, "preview-meta.json"), serializedMeta, { mode: 0o600 });
  return {
    previewId,
    ownerId: options.ownerId,
    templateId,
    templateVersion: options.templateVersion,
    expiresAt,
    outputDir: "",
    artifactBacked: true,
    runtimeFiles: runtimeFiles.files,
    editorOverrides: options.editorOverrides || {},
    editorTextDefaults,
    editorImageDefaults,
    parentOrigin: options.parentOrigin,
  };
}

export function storedRuntimeFile(preview: StoredPreview, relativePath: string): { namespace: boolean; content?: string } {
  if (!preview.artifactBacked || !isRuntimeDataNamespace(preview.templateId, relativePath)) return { namespace: false };
  const content = preview.runtimeFiles?.[relativePath];
  return typeof content === "string" ? { namespace: true, content } : { namespace: true };
}
