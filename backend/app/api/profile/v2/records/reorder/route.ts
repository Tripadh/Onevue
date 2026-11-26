import { NextResponse } from "next/server";
import { verifyAuth } from "../../../../../../lib/auth";
import connectToDatabase from "../../../../../../lib/db";
import UnifiedProfile from "../../../../../../models/UnifiedProfile";
import {
  reorderArrayByIds,
  resolveCollectionArray,
  setCollectionArray,
} from "../../../../../../lib/profile-architecture/repeatable";

export async function OPTIONS() {
  return NextResponse.json({}, { status: 200 });
}

export async function PUT(req: Request) {
  try {
    const authResult = await verifyAuth(req);
    if ("error" in authResult) {
      return NextResponse.json({ error: authResult.error }, { status: authResult.status });
    }

    const { user } = authResult;
    const { collectionPath, orderedIds } = await req.json();

    if (!collectionPath || typeof collectionPath !== "string") {
      return NextResponse.json({ error: "collectionPath is required" }, { status: 400 });
    }

    if (!Array.isArray(orderedIds)) {
      return NextResponse.json({ error: "orderedIds must be an array of string IDs" }, { status: 400 });
    }

    await connectToDatabase();
    const existing = await UnifiedProfile.findOne({ userId: user._id.toString() });
    if (!existing) {
      return NextResponse.json({ error: "Profile not found" }, { status: 404 });
    }

    const currentArray = resolveCollectionArray(existing, collectionPath);
    const reordered = reorderArrayByIds(currentArray, orderedIds);

    // Update order property if items have an order field
    reordered.forEach((item, index) => {
      if (item && typeof item === "object" && "order" in item) {
        item.order = index;
      }
    });

    setCollectionArray(existing, collectionPath, reordered);
    existing.markModified(collectionPath.split(".")[0]);
    await existing.save();

    return NextResponse.json(
      {
        success: true,
        collectionPath,
        orderedIds: reordered.map((item: any) => item.id),
      },
      { status: 200 }
    );
  } catch (err: any) {
    return NextResponse.json({ error: err.message || "Failed to reorder records" }, { status: 500 });
  }
}

