import { NextResponse } from "next/server";
import { verifyAuth } from "../../../../../lib/auth";
import connectToDatabase from "../../../../../lib/db";
import UnifiedProfile from "../../../../../models/UnifiedProfile";
import { appendRepeatableRecord, resolveCollectionArray, setCollectionArray } from "../../../../../lib/profile-architecture/repeatable";
import { calculateCompleteness } from "../../../../../lib/profile-architecture/versioning";

export async function OPTIONS() {
  return NextResponse.json({}, { status: 200 });
}

export async function POST(req: Request) {
  try {
    const authResult = await verifyAuth(req);
    if ("error" in authResult) {
      return NextResponse.json({ error: authResult.error }, { status: authResult.status });
    }

    const { user } = authResult;
    const { collectionPath, item } = await req.json();

    if (!collectionPath || typeof collectionPath !== "string") {
      return NextResponse.json({ error: "collectionPath is required (e.g., 'domainProfile.projects')" }, { status: 400 });
    }

    if (!item || typeof item !== "object") {
      return NextResponse.json({ error: "item object is required" }, { status: 400 });
    }

    await connectToDatabase();
    const existing = await UnifiedProfile.findOne({ userId: user._id.toString() });
    if (!existing) {
      return NextResponse.json({ error: "Profile not found" }, { status: 404 });
    }

    const currentArray = resolveCollectionArray(existing, collectionPath);
    const { updatedList, newItem } = appendRepeatableRecord(currentArray, item);

    setCollectionArray(existing, collectionPath, updatedList);
    existing.markModified(collectionPath.split(".")[0]);

    const completeness = calculateCompleteness(existing.toObject());
    existing.completenessScore = completeness.score;
    await existing.save();

    return NextResponse.json(
      {
        success: true,
        item: newItem,
        collectionPath,
        count: updatedList.length,
      },
      { status: 201 }
    );
  } catch (err: any) {
    return NextResponse.json({ error: err.message || "Failed to add record" }, { status: 500 });
  }
}

