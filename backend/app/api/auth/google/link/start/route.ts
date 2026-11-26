import { NextRequest, NextResponse } from "next/server";
import { applyCorsHeaders, isTrustedStateChangingRequest, preflightResponse } from "../../../../../../lib/cors";
import { verifyAuth } from "../../../../../../lib/auth";
import {
  createGoogleAuthorizationUrl,
  googleStateFromRequest,
  resolveGoogleConfig,
  setGoogleStateCookie,
} from "../../../../../../lib/google-oauth";

function json(req: NextRequest, body: unknown, status: number) {
  return applyCorsHeaders(NextResponse.json(body, { status }), req.headers.get("origin"));
}

export function OPTIONS(request: NextRequest) {
  return preflightResponse(request.headers.get("origin"));
}

export async function POST(request: NextRequest) {
  if (!isTrustedStateChangingRequest(request.headers.get("origin"))) {
    return json(request, { message: "Origin is not allowed." }, 403);
  }
  const auth = await verifyAuth(request);
  if ("error" in auth) return json(request, { message: auth.error }, auth.status);
  try {
    const config = resolveGoogleConfig();
    const state = googleStateFromRequest(request, String(auth.user._id));
    const response = json(request, { authorizationUrl: createGoogleAuthorizationUrl(config, state) }, 200);
    setGoogleStateCookie(response, state);
    return response;
  } catch {
    return json(request, { message: "Google account linking is not configured." }, 503);
  }
}
