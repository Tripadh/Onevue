import { NextResponse } from "next/server";
import { applyCorsHeaders, isAllowedOrigin, preflightResponse } from "../../../../lib/cors";
import { verifyAuth } from "../../../../lib/auth";
import connectToDatabase from "../../../../lib/db";
import { loadOwnerCompleteProfile } from "../../../../lib/profile-architecture/owner-profile";
import { TemplatePipeline, loadCanonicalManifest } from "../../../../lib/template-pipeline/pipeline";
import {
  DevPortfolioAdapter,
  MayankViteAdapter,
  RyanModularAdapter,
  MinimalPortfolioAdapter,
  MyWebsiteAdapter,
  PortfolioNextAdapter,
  SaidDevAdapter,
  MagicUiCoreAdapter,
  YujiMuiAdapter,
  SoumyaParticleAdapter,
  DevfolioAdapter,
  LrcPortfolioAdapter,
} from "../../../../lib/template-integrations";
import { cleanupExpiredPreviews, TEMPLATE_RENDERERS } from "../../../../lib/template-rendering/engine";
import { createArtifactBackedOwnerPreview } from "../../../../lib/template-rendering/runtime-data";
import { applyImageOverrides, applyTextOverrides } from "../../../../lib/template-editor/overrides";
import { readOwnedAsset } from "../../../../lib/storage/asset-service";
import { loadIntegratedTemplateCatalog } from "../../../../lib/integrated-template-catalog";
import { registerNextJsDirectAdapters } from "../../../../lib/template-integrations/nextjs-direct/register";
import UserWebsiteConfig from "../../../../models/UserWebsiteConfig";
import type { IWebsiteCustomization } from "../../../../models/UserWebsiteConfig";
import { validateEditorOverrides } from "../../../../lib/template-editor/overrides";

export const maxDuration = 180;

registerNextJsDirectAdapters();

const NEXTJS_DIRECT_TEMPLATE_IDS = new Set([
  "tpl-minimal-portfolio",
  "tpl-my-website",
  "tpl-portfolio-next",
  "tpl-said-dev",
  "tpl-magicui-core",
  "tpl-yuji-mui",
  "tpl-soumya-particle",
  "tpl-devfolio",
  "tpl-lrc-portfolio",
]);

function isEnabledNextJsDirectTemplate(templateId: string) {
  if (!NEXTJS_DIRECT_TEMPLATE_IDS.has(templateId)) return false;
  const manifest = loadCanonicalManifest(templateId);
  const catalogItem = loadIntegratedTemplateCatalog().find((item) => item.id === templateId);
  return Boolean(
    manifest?.renderMode === "nextjs-direct" &&
    manifest.license?.gateStatus === "VERIFIED_APPROVED" &&
    manifest.license.commercialUsePermitted === true &&
    catalogItem?.selectable === true
  );
}

export function OPTIONS(req: Request) { return preflightResponse(req.headers.get("origin")); }

export async function POST(req: Request) {
  const origin = req.headers.get("origin");
  if (!isAllowedOrigin(origin)) return NextResponse.json({ message: "Preview requests must come from the OneVue application." }, { status: 403 });
  const auth = await verifyAuth(req);
  if ("error" in auth) return applyCorsHeaders(NextResponse.json({ message: auth.error }, { status: auth.status }), origin);
  const authorization = req.headers.get("authorization") || "";
  const sessionToken = authorization.startsWith("Bearer ") ? authorization.slice(7) : "";
  if (!sessionToken) return applyCorsHeaders(NextResponse.json({ message: "Authenticated session is required." }, { status: 401 }), origin);

  const apiOrigin = new URL(req.url).origin;
  if (origin === apiOrigin) {
    return applyCorsHeaders(NextResponse.json({ code: "PREVIEW_ORIGIN_NOT_ISOLATED", message: "Template previews require a separate OneVue application origin so the original frontend can be sandboxed safely." }, { status: 409 }), origin);
  }

  const body = await req.json().catch(() => null);
  const templateId = body && typeof body.templateId === "string" ? body.templateId : "";
  const nextJsDirect = isEnabledNextJsDirectTemplate(templateId);
  if (!nextJsDirect && !TEMPLATE_RENDERERS.some((allowedId) => allowedId === templateId)) return applyCorsHeaders(NextResponse.json({ message: "Template is not enabled for original frontend rendering." }, { status: 404 }), origin);
  const templateVersion = body && typeof body.templateVersion === "string" ? body.templateVersion : "";

  try {
    await connectToDatabase();
    const websiteConfig = await UserWebsiteConfig.findOne({ userId: String(auth.user._id) }).lean();
    const selectedRequest = websiteConfig?.selectedTemplateId === templateId && websiteConfig?.selectedTemplateVersion === templateVersion;
    const customization = websiteConfig?.customization as IWebsiteCustomization | undefined;
    const requestedOverrides = body?.editorOverrides;
    const storedOverrides = selectedRequest ? customization?.editorOverrides || {} : {};
    const overrideCheck = validateEditorOverrides(templateId, requestedOverrides === undefined ? storedOverrides : requestedOverrides);
    if (!overrideCheck.valid) return applyCorsHeaders(NextResponse.json({ message: overrideCheck.error }, { status: 400 }), origin);
    const profile = await loadOwnerCompleteProfile(auth.user, websiteConfig?.username);
    if (!profile) return applyCorsHeaders(NextResponse.json({ message: "Complete your profile before previewing a template." }, { status: 404 }), origin);
    const palette = loadCanonicalManifest(templateId)?.editor?.palettes?.find((item) => item.id === overrideCheck.value.palette);
    const visible = overrideCheck.value.visibleSections || (selectedRequest ? customization?.visibleSections : undefined);
    const order = overrideCheck.value.sectionOrder || (selectedRequest ? customization?.sectionOrder : undefined);
    const transformed = TemplatePipeline.execute({ templateId, profile, context: "owner-preview", authenticatedUserId: String(auth.user._id), accentColor: palette?.accentColor || (selectedRequest ? customization?.accentColor : undefined), themeMode: selectedRequest ? customization?.themeMode : undefined, visibleSectionIds: visible, sectionOrder: order });
    if (!transformed.success || !transformed.data) {
      return applyCorsHeaders(NextResponse.json({ message: transformed.error || "Profile is incompatible with this template.", compatibility: transformed.compatibilityReport }, { status: 422 }), origin);
    }

    if (nextJsDirect) {
      const manifest = loadCanonicalManifest(templateId);
      if (!manifest || (templateVersion && templateVersion !== manifest.version)) {
        return applyCorsHeaders(NextResponse.json({ message: "Selected template version does not match its canonical manifest." }, { status: 409 }), origin);
      }
      const mappedProfile = templateId === "tpl-minimal-portfolio"
        ? new MinimalPortfolioAdapter().mapToMinimalPortfolio(transformed.data)
        : templateId === "tpl-my-website"
          ? new MyWebsiteAdapter().mapToMyWebsite(transformed.data)
          : templateId === "tpl-portfolio-next"
            ? new PortfolioNextAdapter().mapToPortfolioNext(transformed.data)
            : templateId === "tpl-said-dev"
              ? new SaidDevAdapter().mapToSaidDev(transformed.data)
              : templateId === "tpl-magicui-core"
                ? new MagicUiCoreAdapter().mapToMagicUiCore(transformed.data)
                : templateId === "tpl-yuji-mui"
                  ? new YujiMuiAdapter().mapToYujiMui(transformed.data)
                  : templateId === "tpl-soumya-particle"
                    ? new SoumyaParticleAdapter().mapToSoumyaParticle(transformed.data)
                    : templateId === "tpl-devfolio"
                      ? new DevfolioAdapter().mapToDevfolio(transformed.data)
                      : templateId === "tpl-lrc-portfolio"
                        ? new LrcPortfolioAdapter().mapToLrcPortfolio(transformed.data)
                        : null;
      if (!mappedProfile) return applyCorsHeaders(NextResponse.json({ message: "This direct template is not licensed for preview." }, { status: 404 }), origin);
      const textApplied = applyTextOverrides(templateId, mappedProfile, overrideCheck.value);
      const profileData = await applyImageOverrides(templateId, textApplied, overrideCheck.value, async (assetId, maxBytes) => {
        if (maxBytes < 1) return null;
        const result = await readOwnedAsset(String(auth.user._id), assetId);
        if (!result || result.asset.purpose !== "portfolio-image" || result.body.length > maxBytes) return null;
        return `data:${result.contentType};base64,${result.body.toString("base64")}`;
      });
      const response = NextResponse.json({ success: true, renderMode: "nextjs-direct", templateId, profileData, componentPath: templateId, compatibility: transformed.compatibilityReport });
      response.headers.set("Cache-Control", "private, no-store, max-age=0");
      response.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
      return applyCorsHeaders(response, origin);
    }

    let nativeData = templateId === "tpl-devportfolio"
      ? new DevPortfolioAdapter().mapToSiteConfig(transformed.data)
      : templateId === "tpl-mayank-vite"
        ? new MayankViteAdapter().mapToPayload(transformed.data)
        : new RyanModularAdapter().mapToPayload(transformed.data);
    cleanupExpiredPreviews(process.env.ONEVUE_TEMPLATE_PREVIEW_ROOT || `${process.cwd()}/.preview-artifacts`);
    const preview = await createArtifactBackedOwnerPreview({ templateId, templateVersion: templateVersion || String(loadCanonicalManifest(templateId)?.version || ""), nativeData, ownerId: String(auth.user._id), parentOrigin: origin, editorOverrides: overrideCheck.value });
    const previewUrl = new URL(`/api/templates/render/${preview.previewId}/`, apiOrigin).toString();
    const response = NextResponse.json({ success: true, templateId, previewUrl, expiresAt: preview.expiresAt, compatibility: transformed.compatibilityReport });
    response.headers.set("Cache-Control", "private, no-store, max-age=0");
    response.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
    const secure = new URL(req.url).protocol === "https:" ? "; Secure" : "";
    response.headers.append("Set-Cookie", `onevue_preview_${preview.previewId}=${encodeURIComponent(sessionToken)}; Path=/; Max-Age=600; HttpOnly; SameSite=Lax${secure}`);
    return applyCorsHeaders(response, origin);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to render the template preview.";
    const runtimeUnavailable = /Secure template build runtime unavailable|Isolated build execution|shared template artifact|runtime adaptation/i.test(message);
    const status = runtimeUnavailable ? 503 : 500;
    if (status === 500) console.error("Template preview rendering failed.", error);
    const publicMessage = runtimeUnavailable ? "A verified shared template runtime is not available for this version yet." : "This template preview could not be generated. Try again later.";
    return applyCorsHeaders(NextResponse.json({ success: false, code: status === 503 ? "PREVIEW_RUNTIME_UNAVAILABLE" : "PREVIEW_RENDER_FAILED", message: publicMessage }, { status }), origin);
  }
}
