import { NextResponse } from "next/server";
import * as QRCode from "qrcode";
import connectToDatabase from "../../../../../lib/db";
import { verifyAuth } from "../../../../../lib/auth";
import TrackedLink from "../../../../../models/TrackedLink";

interface RouteContext {
  params: Promise<{ linkId: string }>;
}

export async function GET(req: Request, context: RouteContext) {
  const auth = await verifyAuth(req);
  if ("error" in auth) return NextResponse.json({ message: auth.error }, { status: auth.status });
  const { linkId } = await context.params;
  await connectToDatabase();
  const link = await TrackedLink.findOne({ _id: linkId, ownerId: auth.user._id }).lean();
  if (!link) return NextResponse.json({ message: "Tracked link not found." }, { status: 404 });
  const origin = new URL(req.url).origin;
  const svg = await QRCode.toString(`${origin}/go/${link.alias}`, {
    type: "svg",
    width: 360,
    margin: 1,
  });
  return new Response(svg, {
    headers: {
      "Content-Type": "image/svg+xml",
      "Cache-Control": "private, max-age=3600",
    },
  });
}
