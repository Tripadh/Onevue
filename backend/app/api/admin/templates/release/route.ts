import { NextResponse } from "next/server";
import { applyCorsHeaders, preflightResponse } from "../../../../../lib/cors";
import { verifyAdminAuth } from "../../../../../lib/admin-auth";
import { checkRateLimit } from "../../../../../lib/rate-limiter";
import "../../../../../lib/template-integrations";
import { releaseIntegratedTemplateArtifact } from "../../../../../lib/template-release";

function json(req: Request, body: unknown, status = 200) {
  return applyCorsHeaders(NextResponse.json(body, { status, headers: { "Cache-Control": "no-store, max-age=0" } }), req.headers.get("origin"));
}

async function authorize(req: Request) {
  const auth = await verifyAdminAuth(req);
  if ("error" in auth) return { response: json(req, { success: false, code: "ADMIN_AUTH_REQUIRED", message: auth.error }, auth.status) };
  if (!auth.user || !["admin", "super_admin"].includes(auth.user.role)) {
    return { response: json(req, { success: false, code: "ADMIN_ACCESS_REQUIRED" }, 403) };
  }
  const adminId = String(auth.user._id || "");
  if (!adminId) return { response: json(req, { success: false, code: "ADMIN_ACCESS_REQUIRED" }, 403) };
  const rate = checkRateLimit(`template_artifact_release:${adminId}`, 5, 60);
  if (!rate.success) {
    const response = json(req, { success: false, code: "RELEASE_RATE_LIMITED" }, 429);
    response.headers.set("Retry-After", String(rate.resetInSeconds));
    return { response };
  }
  return { adminId };
}

export function OPTIONS(req: Request) { return preflightResponse(req.headers.get("origin")); }

/**
 * Builds the central template version once in the configured isolated OCI
 * executor, then stores and revalidates its immutable artifact. No source path,
 * shell command, build script, owner profile or output path is client supplied.
 */
export async function POST(req: Request) {
  const auth = await authorize(req);
  if ("response" in auth) return auth.response;
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object" || Array.isArray(body)) return json(req, { success: false, code: "INVALID_BODY" }, 400);
  const allowed = new Set(["templateId", "templateVersion", "explicitConfirmation"]);
  if (Object.keys(body).some((key) => !allowed.has(key))) return json(req, { success: false, code: "INVALID_BODY", message: "Unexpected release fields were supplied." }, 400);
  if (typeof body.templateId !== "string" || typeof body.templateVersion !== "string" || body.explicitConfirmation !== true) {
    return json(req, { success: false, code: "RELEASE_CONFIRMATION_REQUIRED", message: "Template ID, exact version and explicit confirmation are required." }, 400);
  }
  try {
    const result = await releaseIntegratedTemplateArtifact({
      templateId: body.templateId,
      templateVersion: body.templateVersion,
      explicitConfirmation: true,
    });
    return json(req, { success: true, release: result }, result.status === "ALREADY_RELEASED" ? 200 : 201);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Template release failed.";
    const code = /runtime unavailable|OCI preflight/i.test(message) ? "BUILD_RUNTIME_UNAVAILABLE"
      : /already active|lock needs|collision|already occupies|different canonical source|different source commit/i.test(message) ? "IMMUTABLE_RELEASE_CONFLICT"
        : "TEMPLATE_RELEASE_FAILED";
    const status = code === "BUILD_RUNTIME_UNAVAILABLE" ? 503 : code === "IMMUTABLE_RELEASE_CONFLICT" ? 409 : 422;
    return json(req, { success: false, code, message: status === 503 ? "The isolated template build runtime is not ready." : message }, status);
  }
}
