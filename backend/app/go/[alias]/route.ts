import { NextResponse } from "next/server";
import connectToDatabase from "../../../lib/db";
import TrackedLink from "../../../models/TrackedLink";
import { normalizeAlias } from "../../../lib/tracked-links";
import { ingestAnalyticsEvent } from "../../../lib/analytics/ingest";

interface RouteContext {
  params: Promise<{ alias: string }>;
}

function eventId(): string {
  return `redirect_${crypto.randomUUID().replace(/-/g, "")}`;
}

export async function GET(req: Request, context: RouteContext) {
  const { alias: rawAlias } = await context.params;
  const alias = normalizeAlias(rawAlias);
  if (!alias) return NextResponse.json({ message: "Tracked link not found." }, { status: 404 });

  await connectToDatabase();
  const link = await TrackedLink.findOne({ alias, status: "active" }).lean();
  if (!link) return NextResponse.json({ message: "Tracked link not found." }, { status: 404 });

  const url = new URL(req.url);
  const eventRequest = new Request(req.url, {
    method: "POST",
    headers: req.headers,
    body: JSON.stringify({
      sdkVersion: "1",
      eventId: eventId(),
      resourceId: String(link._id),
      resourceType: "tracked_link",
      eventType: "link_click",
      path: `/go/${alias}`,
      referrer: req.headers.get("referer") || undefined,
      sessionId: req.headers.get("x-onevue-session-id") || undefined,
      visitorId: req.headers.get("x-onevue-visitor-id") || undefined,
      consent: req.headers.get("x-onevue-consent") !== "false",
      metadata: { action: "link", alias },
    }),
  });
  void ingestAnalyticsEvent(eventRequest).catch((error) => {
    console.error("tracked_link_click_ingest_failed", error);
  });

  const response = NextResponse.redirect(link.destinationUrl, 302);
  response.headers.set("Cache-Control", "no-store");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  return response;
}
