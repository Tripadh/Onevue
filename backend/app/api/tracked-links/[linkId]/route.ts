import { NextResponse } from "next/server";
import connectToDatabase from "../../../../lib/db";
import { verifyAuth } from "../../../../lib/auth";
import TrackedLink from "../../../../models/TrackedLink";
import { normalizeAlias, normalizeDestination } from "../../../../lib/tracked-links";

interface RouteContext {
  params: Promise<{ linkId: string }>;
}

export async function PATCH(req: Request, context: RouteContext) {
  const auth = await verifyAuth(req);
  if ("error" in auth) return NextResponse.json({ message: auth.error }, { status: auth.status });
  const { linkId } = await context.params;
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ message: "A JSON request body is required." }, { status: 400 });
  }

  const updates: Record<string, string> = {};
  if (body.destinationUrl !== undefined) {
    const destinationUrl = normalizeDestination(body.destinationUrl);
    if (!destinationUrl) return NextResponse.json({ message: "destinationUrl must be an HTTP or HTTPS URL." }, { status: 400 });
    updates.destinationUrl = destinationUrl;
  }
  if (body.alias !== undefined) {
    const alias = normalizeAlias(body.alias);
    if (!alias) return NextResponse.json({ message: "alias must be 3-64 lowercase URL-safe characters." }, { status: 400 });
    updates.alias = alias;
  }
  if (body.title !== undefined) updates.title = typeof body.title === "string" ? body.title.trim().slice(0, 120) : "";
  if (body.status !== undefined && (body.status === "active" || body.status === "disabled")) updates.status = body.status;
  if (Object.keys(updates).length === 0) return NextResponse.json({ message: "No supported changes were provided." }, { status: 400 });

  await connectToDatabase();
  try {
    const link = await TrackedLink.findOneAndUpdate(
      { _id: linkId, ownerId: auth.user._id },
      { $set: updates },
      { new: true, runValidators: true }
    ).lean();
    if (!link) return NextResponse.json({ message: "Tracked link not found." }, { status: 404 });
    return NextResponse.json({ success: true, link });
  } catch (error: unknown) {
    if (typeof error === "object" && error !== null && "code" in error && (error as { code?: number }).code === 11000) {
      return NextResponse.json({ message: "That alias is already in use.", code: "alias_taken" }, { status: 409 });
    }
    console.error("tracked_link_update_failed", error);
    return NextResponse.json({ message: "Tracked link could not be updated." }, { status: 500 });
  }
}

export async function DELETE(req: Request, context: RouteContext) {
  const auth = await verifyAuth(req);
  if ("error" in auth) return NextResponse.json({ message: auth.error }, { status: auth.status });
  const { linkId } = await context.params;
  await connectToDatabase();
  const link = await TrackedLink.findOneAndUpdate(
    { _id: linkId, ownerId: auth.user._id },
    { $set: { status: "disabled" } },
    { new: true }
  ).lean();
  if (!link) return NextResponse.json({ message: "Tracked link not found." }, { status: 404 });
  return NextResponse.json({ success: true, link });
}
