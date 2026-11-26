import { NextResponse } from "next/server";
import connectToDatabase from "../../../../../lib/db";
import AuditLog from "../../../../../models/AuditLog";
import User from "../../../../../models/User";
import { verifyAdminAuth, checkDomainAccess } from "../../../../../lib/admin-auth";

export async function OPTIONS() {
  return NextResponse.json({}, { status: 200 });
}

/**
 * GET /api/admin/audit-logs/user-timeline
 * Returns a chronological activity timeline for an individual platform user
 */
export async function GET(req: Request) {
  try {
    const auth = await verifyAdminAuth(req);
    if (auth.errorResponse) return auth.errorResponse;
    const { user } = auth;

    const hasAccess = await checkDomainAccess(user, "domain.users", "read");
    if (!hasAccess) {
      return NextResponse.json(
        { success: false, message: "Permission denied: access to user timelines is restricted." },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(req.url);
    const email = searchParams.get("email")?.trim();
    const userId = searchParams.get("userId")?.trim();
    const category = searchParams.get("category");
    const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10));
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get("limit") || "30", 10)));
    const skip = (page - 1) * limit;

    if (!email && !userId) {
      return NextResponse.json(
        { success: false, message: "Either 'email' or 'userId' parameter is required." },
        { status: 400 }
      );
    }

    await connectToDatabase();
    const UserModel = (User as any).default || User;
    const AuditModel = (AuditLog as any).default || AuditLog;

    let targetUser: any = null;
    if (userId) {
      targetUser = await UserModel.findById(userId).select("-password").lean();
    } else if (email) {
      targetUser = await UserModel.findOne({ email }).select("-password").lean();
    }

    const resolvedEmail = targetUser?.email || email;
    const resolvedId = targetUser?._id ? String(targetUser._id) : userId;

    const query: Record<string, any> = {
      $or: [
        { "actor.email": resolvedEmail },
        ...(resolvedId ? [{ "actor.userId": resolvedId }, { "target.entityId": resolvedId }] : []),
        { "target.label": resolvedEmail },
      ],
    };

    if (category) {
      query.category = category;
    }

    const [events, total] = await Promise.all([
      AuditModel.find(query)
        .sort({ timestamp: -1 })
        .skip(skip)
        .limit(limit)
        .select("eventId timestamp eventType category action severity status actor target source correlationId actionSummary metadata changes")
        .lean(),
      AuditModel.countDocuments(query),
    ]);

    return NextResponse.json(
      {
        success: true,
        user: targetUser
          ? {
              id: targetUser._id,
              name: targetUser.name,
              email: targetUser.email,
              role: targetUser.role,
              status: targetUser.status,
              identity: targetUser.identity,
              createdAt: targetUser.createdAt,
              lastLoginIp: targetUser.lastLoginIp || targetUser.registrationIp || "127.0.0.1",
            }
          : { email: resolvedEmail },
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
        events,
      },
      { status: 200 }
    );
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Internal server error";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}

