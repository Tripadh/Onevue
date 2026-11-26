import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import connectToDatabase from "../../../../lib/db";
import { verifyAuth } from "../../../../lib/auth";
import PersonalProfile from "../../../../models/PersonalProfile";
import { getOwnedAsset } from "../../../../lib/storage/asset-service";
import { sanitizeIncomingStrings } from "../../../../lib/templates/registry";
import {
  containsUnsafePersonalProperty,
  containsUnsafePersonalUrl,
  isValidPersonalMediaList,
  isValidPersonalSocialLink,
} from "../../../../lib/domain-profile/personal-validation";

const WRITABLE = new Set(["displayName", "bio", "location", "status", "statusMessage", "avatarAssetId", "bannerAssetId", "socialLinks", "interests", "hobbies", "favorites", "quotes", "cards", "media", "customLayout"]);

export async function GET(req: Request) {
  const auth = await verifyAuth(req);
  if ("error" in auth) return NextResponse.json({ message: auth.error }, { status: auth.status });
  if (auth.user.identity !== "personal") return NextResponse.json({ message: "Personal identity required." }, { status: 403 });
  await connectToDatabase();
  const profile = await PersonalProfile.findOne({ userId: auth.user._id }) || await PersonalProfile.create({ userId: auth.user._id, displayName: auth.user.name });
  return NextResponse.json({ success: true, profile });
}

export async function PUT(req: Request) {
  const auth = await verifyAuth(req);
  if ("error" in auth) return NextResponse.json({ message: auth.error }, { status: auth.status });
  if (auth.user.identity !== "personal") return NextResponse.json({ message: "Personal identity required." }, { status: 403 });
  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return NextResponse.json({ message: "Malformed JSON." }, { status: 400 }); }
  if (!body || typeof body !== "object" || Array.isArray(body)) return NextResponse.json({ message: "Expected an object." }, { status: 400 });
  if (containsUnsafePersonalProperty(body)) return NextResponse.json({ message: "Unsafe property names are not allowed." }, { status: 400 });
  const unknown = Object.keys(body).filter((key) => !WRITABLE.has(key));
  if (unknown.length) return NextResponse.json({ message: `Unsupported fields: ${unknown.join(", ")}` }, { status: 400 });
  if (containsUnsafePersonalUrl(body)) return NextResponse.json({ message: "Links must use HTTPS and cannot contain credentials." }, { status: 400 });
  body = sanitizeIncomingStrings(body) as Record<string, unknown>;
  for (const key of ["socialLinks", "interests", "hobbies", "favorites", "quotes", "cards", "media"]) {
    const records = body[key];
    if (records === undefined) continue;
    if (!Array.isArray(records)) return NextResponse.json({ message: `${key} must be a list.` }, { status: 400 });
    body[key] = records.map((record) => record && typeof record === "object" && !Array.isArray(record)
      ? { ...(record as Record<string, unknown>), id: typeof (record as Record<string, unknown>).id === "string" && (record as Record<string, unknown>).id ? (record as Record<string, unknown>).id : `per_${randomUUID()}` }
      : record);
  }
  const links = body.socialLinks;
  if (links !== undefined && (!Array.isArray(links) || links.length > 40 || links.some((item) => !isValidPersonalSocialLink(item)))) return NextResponse.json({ message: "Social links must use HTTPS and match the selected provider's official domain." }, { status: 400 });
  const media = body.media;
  if (media !== undefined && !isValidPersonalMediaList(media)) return NextResponse.json({ message: "Media contains an unsupported provider or identifier." }, { status: 400 });
  await connectToDatabase();
  const assetRequirements = new Map<string, { purpose: "portfolio-image" | "portfolio-media"; image: boolean }>();
  for (const value of [body.avatarAssetId, body.bannerAssetId]) if (typeof value === "string" && value) assetRequirements.set(value, { purpose: "portfolio-image", image: true });
  if (Array.isArray(body.cards)) for (const row of body.cards as Record<string, unknown>[]) if (typeof row?.assetId === "string" && row.assetId) assetRequirements.set(row.assetId, { purpose: "portfolio-image", image: true });
  if (Array.isArray(body.media)) for (const row of body.media as Record<string, unknown>[]) if (typeof row?.assetId === "string" && row.assetId) assetRequirements.set(row.assetId, { purpose: "portfolio-media", image: row.type === "image" });
  for (const [assetId, requirement] of assetRequirements) {
    const asset = await getOwnedAsset(String(auth.user._id), assetId);
    const purposeMatches = asset && (asset.purpose === requirement.purpose || (requirement.purpose === "portfolio-media" && asset.purpose === "portfolio-image"));
    if (!asset || !purposeMatches || (requirement.image && !asset.mimeType.startsWith("image/"))) return NextResponse.json({ message: "A media reference is not available for this profile field." }, { status: 400 });
  }
  try {
    const profile = await PersonalProfile.findOneAndUpdate({ userId: auth.user._id }, { $set: body, $setOnInsert: { userId: auth.user._id } }, { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true });
    return NextResponse.json({ success: true, profile });
  } catch (error) {
    if (error && typeof error === "object" && (error as { name?: string }).name === "ValidationError") {
      const fields = Object.keys((error as { errors?: Record<string, unknown> }).errors || {});
      return NextResponse.json({ message: "Personal profile validation failed.", fields }, { status: 400 });
    }
    throw error;
  }
}
