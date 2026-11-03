import { NextResponse } from "next/server";
import connectToDatabase from "../../../lib/db";
import { verifyAuth } from "../../../lib/auth";
import TrackedLink from "../../../models/TrackedLink";
import { createGeneratedAlias, normalizeAlias, normalizeDestination } from "../../../lib/tracked-links";

export async function GET(req: Request) {
  const auth = await verifyAuth(req);
  if ("error" in auth) return NextResponse.json({ message: auth.error }, { status: auth.status });
  await connectToDatabase();
  const links = await TrackedLink.find({ ownerId: auth.user._id }).sort({ updatedAt: -1 }).lean();
  return NextResponse.json({ success: true, links });
}

export async function POST(req: Request) {
  const auth = await verifyAuth(req);
  if ("error" in auth) return NextResponse.json({ message: auth.error }, { status: auth.status });

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ message: "A JSON request body is required." }, { status: 400 });
  }

  const destinationUrl = normalizeDestination(body.destinationUrl);
  if (!destinationUrl) {
    return NextResponse.json({ message: "destinationUrl must be an HTTP or HTTPS URL." }, { status: 400 });
  }

  const alias = normalizeAlias(body.alias) || createGeneratedAlias();
  const title = typeof body.title === "string" ? body.title.trim().slice(0, 120) : "";

  await connectToDatabase();
  try {
    const link = await TrackedLink.create({
      ownerId: auth.user._id,
      alias,
      destinationUrl,
      title,
      sourceResourceId: body.sourceResourceId || null,
      sourceResourceType: body.sourceResourceType || null,
    });
    return NextResponse.json({ success: true, link }, { status: 201 });
  } catch (error: unknown) {
    if (typeof error === "object" && error !== null && "code" in error && (error as { code?: number }).code === 11000) {
      return NextResponse.json({ message: "That alias is already in use.", code: "alias_taken" }, { status: 409 });
    }
    console.error("tracked_link_create_failed", error);
    return NextResponse.json({ message: "Tracked link could not be created." }, { status: 500 });
  }
}
