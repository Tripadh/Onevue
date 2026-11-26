import { NextResponse } from "next/server";
import { verifyAuth } from "../../../../../lib/auth";
import connectToDatabase from "../../../../../lib/db";
import UnifiedProfile from "../../../../../models/UnifiedProfile";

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
      return NextResponse.json({ error: "Profile not found" }, { status: 404 });
    }

    if (body.profileVisibility && typeof body.profileVisibility === "object") {
      existing.profileVisibility = {
        public: typeof body.profileVisibility.public === "boolean" ? body.profileVisibility.public : existing.profileVisibility.public,
        searchIndexed: typeof body.profileVisibility.searchIndexed === "boolean" ? body.profileVisibility.searchIndexed : existing.profileVisibility.searchIndexed,
        templateAccess: Array.isArray(body.profileVisibility.templateAccess) ? body.profileVisibility.templateAccess : existing.profileVisibility.templateAccess,
      };
    }

    if (body.contactVisibility && typeof body.contactVisibility === "object") {
      const allowed = ["public", "private", "hidden"];
      const currentVis = existing.shared?.contact?.visibility || { email: "private", phone: "private", location: "public" };

      if (existing.shared && existing.shared.contact) {
        existing.shared.contact.visibility = {
          email: allowed.includes(body.contactVisibility.email) ? body.contactVisibility.email : currentVis.email,
          phone: allowed.includes(body.contactVisibility.phone) ? body.contactVisibility.phone : currentVis.phone,
          location: allowed.includes(body.contactVisibility.location) ? body.contactVisibility.location : currentVis.location,
        };
      }
    }

    existing.markModified("profileVisibility");
    existing.markModified("shared");
    await existing.save();

    return NextResponse.json(
      {
        success: true,
        profileVisibility: existing.profileVisibility,
        contactVisibility: existing.shared?.contact?.visibility,
      },
      { status: 200 }
    );
  } catch (err: any) {
    return NextResponse.json({ error: err.message || "Failed to update visibility" }, { status: 500 });
  }
}

