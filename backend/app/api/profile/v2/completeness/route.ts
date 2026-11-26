import { NextResponse } from "next/server";
import { verifyAuth } from "../../../../../lib/auth";
import connectToDatabase from "../../../../../lib/db";
import UnifiedProfile from "../../../../../models/UnifiedProfile";
import { calculateCompleteness } from "../../../../../lib/profile-architecture/versioning";

export async function OPTIONS() {
  return NextResponse.json({}, { status: 200 });
}

export async function GET(req: Request) {
  try {
    const authResult = await verifyAuth(req);
    if ("error" in authResult) {
      return NextResponse.json({ error: authResult.error }, { status: authResult.status });
    }

    const { user } = authResult;
    await connectToDatabase();

    const existing = await UnifiedProfile.findOne({ userId: user._id.toString() });
    if (!existing) {
      return NextResponse.json({ error: "Profile not found" }, { status: 404 });
    }

    const report = calculateCompleteness(existing.toObject());

    // Update stored score if different
    if (existing.completenessScore !== report.score) {
      existing.completenessScore = report.score;
      await existing.save();
    }

    return NextResponse.json({ success: true, ...report }, { status: 200 });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || "Failed to calculate completeness" }, { status: 500 });
  }
}

