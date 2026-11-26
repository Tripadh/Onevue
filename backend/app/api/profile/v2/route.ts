import { NextResponse } from "next/server";
import { verifyAuth } from "../../../../lib/auth";
import connectToDatabase from "../../../../lib/db";
import UnifiedProfile from "../../../../models/UnifiedProfile";
import { validateCompleteProfile } from "../../../../lib/profile-architecture/schemas";
import { calculateCompleteness } from "../../../../lib/profile-architecture/versioning";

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

    const profile = await UnifiedProfile.findOne({ userId: user._id.toString() });
    if (!profile) {
      return NextResponse.json(
        {
          error: "Profile not found",
          message: "No profile has been created yet for this account.",
        },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, profile: profile.toJSON() }, { status: 200 });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || "Failed to fetch profile" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const authResult = await verifyAuth(req);
    if ("error" in authResult) {
      return NextResponse.json({ error: authResult.error }, { status: authResult.status });
    }

    const { user } = authResult;
    const body = await req.json();

    const username = body.username || user.username;
    if (!username) {
      return NextResponse.json({ error: "Username is required to create a profile." }, { status: 400 });
    }

    const domain = body.domain || user.identity || "student";
    const profilePayload = {
      ...body,
      userId: user._id.toString(),
      username: username.toLowerCase().trim(),
      domain,
      schemaVersion: "2.0",
    };

    const validation = validateCompleteProfile(profilePayload);
    if (!validation.valid) {
      return NextResponse.json(
        { error: "Profile validation failed", errors: validation.errors },
        { status: 422 }
      );
    }

    await connectToDatabase();

    const completeness = calculateCompleteness(validation.sanitized as any);
    const docData = {
      ...validation.sanitized,
      completenessScore: completeness.score,
    };

    const updated = await UnifiedProfile.findOneAndUpdate(
      { userId: user._id.toString() },
      { $set: docData },
      { upsert: true, new: true, runValidators: true }
    );

    return NextResponse.json(
      {
        success: true,
        profile: updated.toJSON(),
        completeness,
      },
      { status: 201 }
    );
  } catch (err: any) {
    if (err.code === 11000) {
      return NextResponse.json({ error: "Username is already taken." }, { status: 409 });
    }
    return NextResponse.json({ error: err.message || "Failed to create profile" }, { status: 500 });
  }
}

