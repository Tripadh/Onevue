import { loadCanonicalManifest } from "../template-pipeline/pipeline";

export type EditorOverrides = {
  text?: Record<string, string>;
  images?: Record<string, { assetId: string; x?: number; y?: number; zoom?: number }>;
  typography?: { font?: string; size?: string; weight?: string; style?: string; alignment?: string };
  palette?: string;
  visibleSections?: string[];
  sectionOrder?: string[];
};

const EDITABLE_KEYS = new Set(["text", "images", "typography", "palette", "visibleSections", "sectionOrder"]);
const SAFE_ID = /^[a-z][a-z0-9_-]{0,63}$/;
const SAFE_ASSET = /^ast_[A-Za-z0-9_-]{12,80}$/;
type JsonRecord = Record<string, unknown>;

function isRecord(value: unknown): value is JsonRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function writeDataPath(root: unknown, dataPath: string, value: unknown): void {
  if (!/^[A-Za-z0-9_.]+$/.test(dataPath)) return;
  const parts = dataPath.split(".");
  let current: unknown = root;
  for (const part of parts.slice(0, -1)) {
    if (Array.isArray(current) && /^\d+$/.test(part)) current = current[Number(part)];
    else if (isRecord(current)) current = current[part];
    else return;
  }
  const key = parts.at(-1);
  if (!key) return;
  if (Array.isArray(current) && /^\d+$/.test(key) && Number(key) < current.length) current[Number(key)] = value;
  else if (isRecord(current) && Object.hasOwn(current, key)) current[key] = value;
}

export function readTextSlotDefaults(templateId: string, nativeData: unknown): Record<string, string> {
  const result: Record<string, string> = {};
  const slots = loadCanonicalManifest(templateId)?.editor?.textSlots || [];
  for (const slot of slots) {
    if (!slot.dataPath) continue;
    const parts = slot.dataPath.split(".");
    let current: unknown = nativeData;
    for (const part of parts) {
      if (Array.isArray(current) && /^\d+$/.test(part)) current = current[Number(part)];
      else if (isRecord(current)) current = current[part];
      else { current = undefined; break; }
    }
    if (typeof current === "string") result[slot.id] = current;
  }
  return result;
}

export function readImageSlotDefaults(templateId: string, nativeData: unknown): Record<string, string> {
  const result: Record<string, string> = {};
  const slots = loadCanonicalManifest(templateId)?.editor?.imageSlots || [];
  for (const slot of slots) {
    const parts = slot.dataPath.split(".");
    let current: unknown = nativeData;
    for (const part of parts) {
      if (Array.isArray(current) && /^\d+$/.test(part)) current = current[Number(part)];
      else if (isRecord(current)) current = current[part];
      else { current = undefined; break; }
    }
    if (typeof current === "string") result[slot.id] = current;
  }
  return result;
}

export async function applyImageOverrides<T>(templateId: string, nativeData: T, overrides?: EditorOverrides, resolveImage?: (assetId: string, maxBytes: number) => Promise<string | null>): Promise<T> {
  if (!overrides?.images || !resolveImage) return nativeData;
  const slots = new Map((loadCanonicalManifest(templateId)?.editor?.imageSlots || []).map((slot) => [slot.id, slot] as const));
  const copy = structuredClone(nativeData);
  for (const [id, override] of Object.entries(overrides.images)) {
    const slot = slots.get(id);
    if (!slot) continue;
    const url = await resolveImage(override.assetId, Math.min(slot.maxBytes, 1024 * 1024));
    if (!url) throw new Error(`A verified owned image is unavailable for '${id}'.`);
    writeDataPath(copy, slot.dataPath, url);
  }
  return copy;
}

/** Validate overrides against the selected immutable manifest's editor declarations. */
export function validateEditorOverrides(templateId: string, input: unknown): { valid: true; value: EditorOverrides } | { valid: false; error: string } {
  if (!isRecord(input)) return { valid: false, error: "Overrides must be an object." };
  const manifest = loadCanonicalManifest(templateId);
  const editor = manifest?.editor;
  if (!editor?.enabled) return { valid: false, error: "This template has no verified editor declarations." };
  if (Object.keys(input).some((key) => !EDITABLE_KEYS.has(key))) return { valid: false, error: "Override contains an unsupported property." };
  const result: EditorOverrides = {};
  if (input.text !== undefined) {
    if (!isRecord(input.text)) return { valid: false, error: "Text overrides must be an object." };
    const allowed = new Map((editor.textSlots || []).map((slot) => [slot.id, slot] as const));
    const entries = Object.entries(input.text);
    if (entries.length > allowed.size) return { valid: false, error: "Too many text overrides." };
    const values: Record<string, string> = {};
    for (const [id, value] of entries) {
      const slot = allowed.get(id);
      if (!SAFE_ID.test(id) || !slot || typeof value !== "string" || value.length > slot.maxLength || /[<>]/.test(value) || /[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(value)) return { valid: false, error: `Invalid text value for '${id}'.` };
      values[id] = value.trim();
    }
    result.text = values;
  }
  if (input.images !== undefined) {
    if (!isRecord(input.images)) return { valid: false, error: "Image overrides must be an object." };
    const allowed = new Map((editor.imageSlots || []).map((slot) => [slot.id, slot] as const));
    const values: NonNullable<EditorOverrides["images"]> = {};
    for (const [id, raw] of Object.entries(input.images)) {
      if (!SAFE_ID.test(id) || !allowed.has(id) || !isRecord(raw) || Object.keys(raw).some((key) => !["assetId", "x", "y", "zoom"].includes(key)) || typeof raw.assetId !== "string" || !SAFE_ASSET.test(raw.assetId)) return { valid: false, error: `Invalid image value for '${id}'.` };
      const x = raw.x ?? 50, y = raw.y ?? 50, zoom = raw.zoom ?? 1;
      const maxZoom = allowed.get(id)?.maxZoom || 3;
      if (![x, y, zoom].every((value) => typeof value === "number" && Number.isFinite(value)) || (x as number) < 0 || (x as number) > 100 || (y as number) < 0 || (y as number) > 100 || (zoom as number) < 1 || (zoom as number) > maxZoom) return { valid: false, error: `Invalid crop for '${id}'.` };
      values[id] = { assetId: raw.assetId, x: x as number, y: y as number, zoom: zoom as number };
    }
    result.images = values;
  }
  if (input.typography !== undefined) {
    if (!isRecord(input.typography) || Object.keys(input.typography).some((key) => !["font", "size", "weight", "style", "alignment"].includes(key))) return { valid: false, error: "Invalid typography override." };
    const font = input.typography.font;
    const size = input.typography.size;
    const weight = input.typography.weight;
    const style = input.typography.style;
    const alignment = input.typography.alignment;
    const allowedValue = (value: unknown, values: Array<{ id: string }>) => value === undefined || (typeof value === "string" && values.some((entry) => entry.id === value));
    const invalidTypography = !allowedValue(font, editor.typography?.fonts || []) || !allowedValue(size, editor.typography?.sizes || []) || !allowedValue(weight, editor.typography?.weights || []) || !allowedValue(style, editor.typography?.styles || []) || !allowedValue(alignment, editor.typography?.alignments || []);
    if (invalidTypography) return { valid: false, error: "Typography choice is not supported by this template." };
    result.typography = {
      ...(typeof font === "string" ? { font } : {}), ...(typeof size === "string" ? { size } : {}),
      ...(typeof weight === "string" ? { weight } : {}), ...(typeof style === "string" ? { style } : {}),
      ...(typeof alignment === "string" ? { alignment } : {}),
    };
  }
  if (input.palette !== undefined) {
    if (typeof input.palette !== "string" || !(editor.palettes || []).some((item) => item.id === input.palette)) return { valid: false, error: "Color palette is not supported by this template." };
    result.palette = input.palette;
  }
  const sections = (manifest?.sections || []).map((section) => section.id);
  const required = new Set((manifest?.sections || []).filter((section) => section.required).map((section) => section.id));
  if (input.visibleSections !== undefined) {
    const visibleIds = Array.isArray(input.visibleSections) ? input.visibleSections : [];
    if (!Array.isArray(input.visibleSections) || visibleIds.some((id) => typeof id !== "string" || !sections.includes(id)) || [...required].some((id) => !visibleIds.includes(id))) return { valid: false, error: "Section visibility is invalid or hides a required section." };
    result.visibleSections = [...new Set(visibleIds as string[])];
  }
  if (input.sectionOrder !== undefined) {
    const order = Array.isArray(input.sectionOrder) ? input.sectionOrder : [];
    if (!Array.isArray(input.sectionOrder) || order.some((id) => typeof id !== "string" || !sections.includes(id)) || new Set(order).size !== sections.length || sections.some((id) => !order.includes(id))) return { valid: false, error: "Section order must contain every supported section exactly once." };
    result.sectionOrder = order as string[];
  }
  return { valid: true, value: result };
}

/** Applies manifest-whitelisted text data paths to an already adapted native payload. */
export function applyTextOverrides<T>(templateId: string, nativeData: T, overrides?: EditorOverrides): T {
  if (!overrides?.text) return nativeData;
  const slots = new Map((loadCanonicalManifest(templateId)?.editor?.textSlots || []).map((slot) => [slot.id, slot] as const));
  const copy = structuredClone(nativeData);
  for (const [id, value] of Object.entries(overrides.text)) {
    const slot = slots.get(id);
    if (slot?.dataPath) writeDataPath(copy, slot.dataPath, value);
  }
  return copy;
}
