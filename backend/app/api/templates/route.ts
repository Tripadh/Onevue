import { NextResponse } from "next/server";
import { applyCorsHeaders, preflightResponse } from "../../../lib/cors";
import { listTemplates } from "../../../lib/templates/registry";
import { loadIntegratedTemplateCatalog } from "../../../lib/integrated-template-catalog";

export function OPTIONS(req: Request) { return preflightResponse(req.headers.get("origin")); }

export async function GET(req: Request) {
  const existing = listTemplates();
  const integrated = loadIntegratedTemplateCatalog();
  const templatesById = new Map<string, any>();
  for (const template of existing) {
    if (template?.id && !templatesById.has(template.id)) templatesById.set(template.id, { ...template });
  }
  for (const template of integrated) {
    if (template?.id && !templatesById.has(template.id)) templatesById.set(template.id, template);
  }
  const templates = Array.from(templatesById.values());
  const response = NextResponse.json({ success: true, templates });
  response.headers.set("Cache-Control", "private, no-store, max-age=0");
  return applyCorsHeaders(response, req.headers.get("origin"));
}
