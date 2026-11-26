import { NextResponse } from "next/server";
import connectToDatabase from "../../../../../../lib/db";
import UnifiedProfile from "../../../../../../models/UnifiedProfile";
import { sanitizeProfileForPublic } from "../../../../../../lib/profile-architecture/sanitizer";
import { UniversalProfileAdapter } from "../../../../../../lib/profile-architecture/adapters";

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
    },
  });
}

export async function GET(
  req: Request,
  { params }: { params: Promise<{ username: string }> | { username: string } }
) {
  try {
    const resolvedParams = await Promise.resolve(params);
    const rawUsername = resolvedParams.username;

    if (!rawUsername || typeof rawUsername !== "string") {
      return NextResponse.json({ error: "Username is required" }, { status: 400 });
    }

    const username = rawUsername.toLowerCase().trim();
    await connectToDatabase();

    const profileDoc = await UnifiedProfile.findOne({ username });
    if (!profileDoc) {
      return NextResponse.json(
        { error: "Profile not found", message: `No profile found for @${username}` },
        { status: 404 }
      );
    }

    // Check visibility
    if (!profileDoc.profileVisibility?.public) {
      return NextResponse.json(
        { error: "Profile is private", message: `The profile for @${username} is not publicly available.` },
        { status: 403 }
      );
    }

    const rawProfile = profileDoc.toObject();
    const sanitized = sanitizeProfileForPublic(rawProfile as any);

    const url = new URL(req.url);
    const format = url.searchParams.get("format") || "template";

    if (format === "raw") {
      return NextResponse.json(
        {
          success: true,
          username,
          profile: sanitized,
        },
        {
          status: 200,
          headers: {
            "Access-Control-Allow-Origin": "*",
            "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
          },
        }
      );
    }

    // Default: Return both sanitized profile and normalized templateData
    const templateData = UniversalProfileAdapter.adapt(sanitized as any);

    return NextResponse.json(
      {
        success: true,
        username,
        profile: sanitized,
        templateData,
      },
      {
        status: 200,
        headers: {
          "Access-Control-Allow-Origin": "*",
          "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
        },
      }
    );
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message || "Failed to retrieve public profile" },
      { status: 500 }
    );
  }
}

