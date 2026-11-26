import { NextResponse } from "next/server";
import { verifyAuth } from "../../../../../lib/auth";
import connectToDatabase from "../../../../../lib/db";
import UnifiedProfile from "../../../../../models/UnifiedProfile";
import {
  validateStudentProfile,
  validateProfessionalProfile,
  validateFreelancerProfile,
  validateCreatorProfile,
  validateBusinessProfile,
} from "../../../../../lib/profile-architecture/schemas";
import { calculateCompleteness } from "../../../../../lib/profile-architecture/versioning";

export async function OPTIONS() {
  return NextResponse.json({}, { status: 200 });
}

export async function PATCH(req: Request) {
  try {
    const authResult = await verifyAuth(req);
    if ("error" in authResult) {
      return NextResponse.json({ error: authResult.error }, { status: authResult.status });
    }

    const { user } = authResult;
    const body = await req.json();

    await connectToDatabase();
    const existing = await UnifiedProfile.findOne({ userId: user._id.toString() });
    if (!existing) {
      return NextResponse.json({ error: "Profile not found. Please create a profile first." }, { status: 404 });
    }

    const mergedDomain = {
      ...(existing.domainProfile || {}),
      ...body,
    };

    let validation;
    switch (existing.domain) {
      case "student":
        validation = validateStudentProfile(mergedDomain);
        break;
      case "professional":
        validation = validateProfessionalProfile(mergedDomain);
        break;
      case "freelancer":
        validation = validateFreelancerProfile(mergedDomain);
        break;
      case "creator":
        validation = validateCreatorProfile(mergedDomain);
        break;
      case "business":
        validation = validateBusinessProfile(mergedDomain);
        break;
      default:
        return NextResponse.json({ error: `Unknown domain: ${existing.domain}` }, { status: 400 });
    }

    if (!validation.valid) {
      return NextResponse.json(
        { error: "Domain profile validation failed", errors: validation.errors },
        { status: 422 }
      );
    }

    existing.domainProfile = validation.sanitized as any;
    const completeness = calculateCompleteness(existing.toObject());
    existing.completenessScore = completeness.score;
    existing.markModified("domainProfile");
    await existing.save();

    return NextResponse.json(
      {
        success: true,
        domainProfile: existing.domainProfile,
        completenessScore: existing.completenessScore,
      },
      { status: 200 }
    );
  } catch (err: any) {
    return NextResponse.json({ error: err.message || "Failed to update domain profile" }, { status: 500 });
  }
}

