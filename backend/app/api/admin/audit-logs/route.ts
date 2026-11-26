import { NextResponse } from "next/server";
import connectToDatabase from "../../../../lib/db";
import AuditLog from "../../../../models/AuditLog";
import { verifyAdminAuth, checkDomainAccess, recordAuditLog } from "../../../../lib/admin-auth";

export async function OPTIONS() {
  return NextResponse.json({}, { status: 200 });
}

/**
 * GET /api/admin/audit-logs
 * Queries enterprise security and operational audit records with comprehensive filters
 */
export async function GET(req: Request) {
  try {
    const auth = await verifyAdminAuth(req);
    if (auth.errorResponse) return auth.errorResponse;
    const { user } = auth;

    const hasAccess = await checkDomainAccess(user, "domain.audit_logs", "read");
    if (!hasAccess) {
      return NextResponse.json(
        { success: false, message: "Permission denied: access to audit logs is restricted." },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(req.url);
    const domain = searchParams.get("domain");
    const category = searchParams.get("category");
    const severity = searchParams.get("severity");
    const status = searchParams.get("status");
    const actorType = searchParams.get("actorType");
    const actorEmail = searchParams.get("actorEmail");
    const correlationId = searchParams.get("correlationId");
    const startDate = searchParams.get("startDate");
    const endDate = searchParams.get("endDate");
    const search = searchParams.get("search");
    const sort = searchParams.get("sort") === "asc" ? 1 : -1;
    const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10));
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get("limit") || "25", 10)));
    const skip = (page - 1) * limit;

    const query: Record<string, any> = {};

    if (domain) query.domain = domain;
    if (category) {
      if (category.includes(",")) {
        query.category = { $in: category.split(",").map((c) => c.trim()) };
      } else {
        query.category = category;
      }
    }
    if (severity && ["info", "warning", "critical"].includes(severity)) {
      query.severity = severity;
    }
    if (status && ["SUCCESS", "FAILURE"].includes(status)) {
      query.status = status;
    }
    if (actorType && ["USER", "ADMIN", "SYSTEM", "API"].includes(actorType)) {
      query["actor.type"] = actorType;
    }
    if (actorEmail) {
      query["actor.email"] = actorEmail.trim();
    }
    if (correlationId) {
      query.correlationId = correlationId.trim();
    }

    // Date range filter
    if (startDate || endDate) {
      query.timestamp = {};
      if (startDate) {
        const parsedStart = new Date(startDate);
        if (!isNaN(parsedStart.getTime())) query.timestamp.$gte = parsedStart;
      }
      if (endDate) {
        const parsedEnd = new Date(endDate);
        if (!isNaN(parsedEnd.getTime())) query.timestamp.$lte = parsedEnd;
      }
    }

    // Free text search across high-value security attributes
    if (search) {
      const searchRegex = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
      query.$or = [
        { "actor.email": searchRegex },
        { actionSummary: searchRegex },
        { eventType: searchRegex },
        { correlationId: searchRegex },
        { "target.label": searchRegex },
        { "actor.ipAddress": searchRegex },
      ];
    }

    await connectToDatabase();
    const AuditModel = (AuditLog as any).default || AuditLog;

    const [logs, total] = await Promise.all([
      AuditModel.find(query)
        .select(
          "eventId timestamp eventType domain category action severity status actor target source correlationId integrityHash previousHash actionSummary changes metadata"
        )
        .sort({ timestamp: sort })
        .skip(skip)
        .limit(limit)
        .lean(),
      AuditModel.countDocuments(query),
    ]);

    return NextResponse.json(
      {
        success: true,
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
        logs,
      },
      { status: 200 }
    );
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Internal server error";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}

/**
 * DELETE /api/admin/audit-logs
 * Allows Super Admin to manually purge older logs to conserve Free Tier storage if needed
 */
export async function DELETE(req: Request) {
  try {
    const auth = await verifyAdminAuth(req);
    if (auth.errorResponse) return auth.errorResponse;
    const { user } = auth;

    // Only Super Admin can purge logs
    if (user.role !== "super_admin") {
      return NextResponse.json(
        { success: false, message: "Permission denied: only Super Admin can purge audit logs." },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(req.url);
    const olderThanDays = Math.max(7, parseInt(searchParams.get("days") || "30", 10));
    const cutoffDate = new Date(Date.now() - olderThanDays * 24 * 60 * 60 * 1000);

    await connectToDatabase();
    const AuditModel = (AuditLog as any).default || AuditLog;

    // Preserve critical events from generic purge
    const result = await AuditModel.deleteMany({
      timestamp: { $lt: cutoffDate },
      severity: { $ne: "critical" },
    });

    // Record the purge action itself
    await recordAuditLog({
      eventType: "AUDIT_LOGS_PURGED",
      domain: "domain.audit_logs",
      severity: "warning",
      actor: { userId: String(user._id), email: user.email, role: user.role },
      actionSummary: `Super Admin purged ${result.deletedCount} non-critical audit logs older than ${olderThanDays} days.`,
    });

    return NextResponse.json(
      {
        success: true,
        message: `Purged ${result.deletedCount} non-critical audit records older than ${olderThanDays} days.`,
        deletedCount: result.deletedCount,
      },
      { status: 200 }
    );
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Internal server error";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}
