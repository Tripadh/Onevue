import { NextResponse } from "next/server";
import { applyCorsHeaders, isAllowedOrigin, preflightResponse } from "../../../../lib/cors";
import connectToDatabase from "../../../../lib/db";
import { verifyAuth } from "../../../../lib/auth";
import { loadOwnerCompleteProfile } from "../../../../lib/profile-architecture/owner-profile";
import UserWebsiteConfig from "../../../../models/UserWebsiteConfig";
import { loadCanonicalManifest } from "../../../../lib/template-pipeline/pipeline";
import { TemplateCompatibilityResolver } from "../../../../lib/template-pipeline/compatibility";
import { loadIntegratedTemplateCatalog } from "../../../../lib/integrated-template-catalog";

function json(req: Request, body: unknown, init?: { status?: number }) {
  return applyCorsHeaders(NextResponse.json(body, init), req.headers.get("origin"));
}

export function OPTIONS(req: Request) {
  return preflightResponse(req.headers.get("origin"));
}

export async function PUT(req: Request) {
  const origin = req.headers.get("origin");
  if (origin && !isAllowedOrigin(origin)) {
    return NextResponse.json({ message: "Template selection must come from the OneVue application." }, { status: 403 });
  }
  const auth = await verifyAuth(req);
  if ("error" in auth) return json(req, { message: auth.error }, { status: auth.status });
  const { templateId, templateVersion } = await req.json().catch(() => ({}));
  if (typeof templateId !== "string" || !templateId.trim()) return json(req, { message: "Template ID is required." }, { status: 400 });
  const registeredTemplate = loadIntegratedTemplateCatalog().find((template) => template.id === templateId && template.selectable);
  if (!registeredTemplate) return json(req, { message: "Template is not selectable." }, { status: 400 });
  if (templateVersion != null && templateVersion !== registeredTemplate.version) {
    return json(req, { message: "The requested template version is unavailable. Refresh the template library and select a released version.", currentVersion: registeredTemplate.version }, { status: 409 });
  }
  await connectToDatabase();
  const profile = await loadOwnerCompleteProfile(auth.user);
  if (!profile) return json(req, { message: "Complete your profile before selecting a template." }, { status: 404 });
  const manifest = loadCanonicalManifest(templateId);
  if (!manifest) return json(req, { message: "Template manifest is unavailable." }, { status: 404 });
  const report = TemplateCompatibilityResolver.evaluate(profile, manifest);
  if (!report.isCompatible) return json(req, { message: `This template does not support the ${profile.domain} domain.`, compatibility: report }, { status: 422 });
  const existing = await UserWebsiteConfig.findOne({ userId: auth.user._id });
  const username = existing?.username || profile.username;
  const usernameClaim = await UserWebsiteConfig.findOne({ username, userId: { $ne: auth.user._id } }).select("_id").lean();
  if (usernameClaim) return json(req, { message: "The profile username is already claimed by another account." }, { status: 409 });
  const config = await UserWebsiteConfig.findOneAndUpdate(
    { userId: auth.user._id },
    { $set: { selectedTemplateId: templateId, selectedTemplateVersion: registeredTemplate.version, ...(existing && (existing.selectedTemplateId !== templateId || existing.selectedTemplateVersion !== registeredTemplate.version) ? { "customization.editorOverrides": {} } : {}), ...(username ? { username } : {}) }, $setOnInsert: { userId: auth.user._id, status: "draft" } },
    { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
  );
  return json(req, { success: true, config: { selectedTemplateId: config.selectedTemplateId, selectedTemplateVersion: config.selectedTemplateVersion } });
}
