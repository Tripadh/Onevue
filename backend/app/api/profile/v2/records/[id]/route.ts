import { NextResponse } from "next/server";
import { verifyAuth } from "../../../../../../lib/auth";
import connectToDatabase from "../../../../../../lib/db";
import UnifiedProfile from "../../../../../../models/UnifiedProfile";
import {
  deleteItemFromArray,
  resolveCollectionArray,
  setCollectionArray,
  updateItemInArray,
} from "../../../../../../lib/profile-architecture/repeatable";
import { calculateCompleteness } from "../../../../../../lib/profile-architecture/versioning";

export async function OPTIONS() {
  return NextResponse.json({}, { status: 200 });
}

export async function PUT(
  req: Request,
  { params }: { params: Promise<{ id: string }> | { id: string } }
) {
  try {
    const resolvedParams = await Promise.resolve(params);
    const { id } = resolvedParams;

    const authResult = await verifyAuth(req);
    if ("error" in authResult) {
      return NextResponse.json({ error: authResult.error }, { status: authResult.status });
    }

    const { user } = authResult;
    const { collectionPath, updates } = await req.json();

    if (!collectionPath || typeof collectionPath !== "string") {
      return NextResponse.json({ error: "collectionPath is required" }, { status: 400 });
    }

    if (!updates || typeof updates !== "object") {
      return NextResponse.json({ error: "updates object is required" }, { status: 400 });
    }

    await connectToDatabase();
    const existing = await UnifiedProfile.findOne({ userId: user._id.toString() });
    if (!existing) {
      return NextResponse.json({ error: "Profile not found" }, { status: 404 });
    }

    const currentArray = resolveCollectionArray(existing, collectionPath);
    const { updatedArray, found } = updateItemInArray(currentArray, id, updates);

    if (!found) {
      return NextResponse.json({ error: `Record with id ${id} not found in ${collectionPath}` }, { status: 404 });
    }

    setCollectionArray(existing, collectionPath, updatedArray);
    existing.markModified(collectionPath.split(".")[0]);

    const completeness = calculateCompleteness(existing.toObject());
    existing.completenessScore = completeness.score;
    await existing.save();

    const updatedItem = updatedArray.find((item: any) => item.id === id);

    return NextResponse.json(
      {
        success: true,
        item: updatedItem,
        collectionPath,
      },
      { status: 200 }
    );
  } catch (err: any) {
    return NextResponse.json({ error: err.message || "Failed to update record" }, { status: 500 });
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> | { id: string } }
) {
  try {
    const resolvedParams = await Promise.resolve(params);
    const { id } = resolvedParams;

    const authResult = await verifyAuth(req);
    if ("error" in authResult) {
      return NextResponse.json({ error: authResult.error }, { status: authResult.status });
    }

    const { user } = authResult;
    const url = new URL(req.url);
    const collectionPath = url.searchParams.get("collectionPath");

    if (!collectionPath) {
      return NextResponse.json({ error: "collectionPath query parameter is required" }, { status: 400 });
    }

    await connectToDatabase();
    const existing = await UnifiedProfile.findOne({ userId: user._id.toString() });
    if (!existing) {
      return NextResponse.json({ error: "Profile not found" }, { status: 404 });
    }

    const currentArray = resolveCollectionArray(existing, collectionPath);
    const { updatedArray, deleted } = deleteItemFromArray(currentArray, id);

    if (!deleted) {
      return NextResponse.json({ error: `Record with id ${id} not found in ${collectionPath}` }, { status: 404 });
    }

    setCollectionArray(existing, collectionPath, updatedArray);
    existing.markModified(collectionPath.split(".")[0]);

    const completeness = calculateCompleteness(existing.toObject());
    existing.completenessScore = completeness.score;
    await existing.save();

    return NextResponse.json(
      {
        success: true,
        deletedId: id,
        collectionPath,
        remainingCount: updatedArray.length,
      },
      { status: 200 }
    );
  } catch (err: any) {
    return NextResponse.json({ error: err.message || "Failed to delete record" }, { status: 500 });
  }
}

