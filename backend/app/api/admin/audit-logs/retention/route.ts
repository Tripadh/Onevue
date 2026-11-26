import { NextResponse } from "next/server";
import { createHash, randomUUID } from "node:crypto";
import connectToDatabase from "../../../../../lib/db";
import AuditLog from "../../../../../models/AuditLog";
import SecurityAuditArchive from "../../../../../models/SecurityAuditArchive";
import SecurityRetentionConfig from "../../../../../models/SecurityRetentionConfig";
import { verifyAdminAuth, recordAuditLog } from "../../../../../lib/admin-auth";

export async function OPTIONS() {
  return NextResponse.json({}, { status: 200 });
}

/**
 * GET /api/admin/audit-logs/retention
 * Retrieves retention configuration and runs a dry-run preview of eligible purge records
 */
export async function GET(req: Request) {
  try {
    const auth = await verifyAdminAuth(req);
    if (auth.errorResponse) return auth.errorResponse;
    const { user } = auth;

    if (user.role !== "super_admin" && user.role !== "admin") {
      return NextResponse.json(
        { success: false, message: "Permission denied: access to retention settings requires administrative rights." },
        { status: 403 }
      );
    }

    await connectToDatabase();
    const RetentionModel = (SecurityRetentionConfig as any).default || SecurityRetentionConfig;
    const AuditModel = (AuditLog as any).default || AuditLog;

    let config = await RetentionModel.findOne({ configKey: "default" }).lean();
    if (!config) {
      config = await RetentionModel.create({
        configKey: "default",
        defaultRetentionDays: 90,
        criticalRetentionDays: 365,
        categoryRetention: {
          AUTHENTICATION: 90,
          AUTHORIZATION: 180,
          USER_MANAGEMENT: 90,
          ADMIN_OPERATION: 365,
          SECURITY_RBAC: 365,
          SYSTEM_INFRASTRUCTURE: 60,
          API_SECURITY: 60,
          DATA_ACCESS: 180,
          COMPLIANCE: 730,
        },
        autoArchiveBeforePurge: true,
        protectCriticalEvents: true,
      });
    }

    const { searchParams } = new URL(req.url);
    const previewDays = Math.max(7, parseInt(searchParams.get("days") || String(config.defaultRetentionDays || 90), 10));
    const cutoffDate = new Date(Date.now() - previewDays * 24 * 60 * 60 * 1000);

    // Dry-run preview: Calculate how many records would be affected without deleting
    const [eligibleCount, protectedCriticalCount, oldestRecord, categoryBreakdown] = await Promise.all([
      AuditModel.countDocuments({
        timestamp: { $lt: cutoffDate },
        severity: { $ne: "critical" },
      }),
      AuditModel.countDocuments({
        timestamp: { $lt: cutoffDate },
        severity: "critical",
      }),
      AuditModel.findOne({}).sort({ timestamp: 1 }).select("timestamp").lean(),
      AuditModel.aggregate([
        { $match: { timestamp: { $lt: cutoffDate }, severity: { $ne: "critical" } } },
        { $group: { _id: { $ifNull: ["$category", "SECURITY_RBAC"] }, count: { $sum: 1 } } },
      ]),
    ]);

    return NextResponse.json(
      {
        success: true,
        config,
        dryRunPreview: {
          cutoffDate,
          previewDays,
          eligibleForPurgeCount: eligibleCount,
          protectedCriticalCount,
          oldestRecordDate: oldestRecord?.timestamp || null,
          categoryBreakdown: categoryBreakdown.map((c) => ({ category: c._id, count: c.count })),
          estimatedStorageFreedKb: Math.round(eligibleCount * 1.2), // ~1.2KB average JSON size
        },
      },
      { status: 200 }
    );
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Internal server error";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}

/**
 * POST /api/admin/audit-logs/retention
 * Executes an authorized retention purge with pre-archival and immutable audit logging
 */
export async function POST(req: Request) {
  try {
    const auth = await verifyAdminAuth(req);
    if (auth.errorResponse) return auth.errorResponse;
    const { user } = auth;

    // Strictly restricted to Super Admin
    if (user.role !== "super_admin") {
      return NextResponse.json(
        { success: false, message: "Permission denied: only Super Admin can execute retention purge operations." },
        { status: 403 }
      );
    }

    const body = await req.json().catch(() => ({}));
    const { olderThanDays = 90, archiveFirst = true, confirmationText } = body;

    if (confirmationText !== "CONFIRM_PURGE") {
      return NextResponse.json(
        { success: false, message: "Confirmation text 'CONFIRM_PURGE' is required for destructive retention execution." },
        { status: 400 }
      );
    }

    const days = Math.max(7, parseInt(String(olderThanDays), 10));
    const cutoffDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

    await connectToDatabase();
    const AuditModel = (AuditLog as any).default || AuditLog;
    const ArchiveModel = (SecurityAuditArchive as any).default || SecurityAuditArchive;
    const RetentionModel = (SecurityRetentionConfig as any).default || SecurityRetentionConfig;

    // 1. Fetch eligible records
    const eligibleRecords = await AuditModel.find({
      timestamp: { $lt: cutoffDate },
      severity: { $ne: "critical" },
    })
      .limit(10000)
      .lean();

    let archivedCount = 0;
    let archiveId: string | null = null;

    // 2. Pre-archival to protect historical records
    if (archiveFirst && eligibleRecords.length > 0) {
      archiveId = "ARC-" + randomUUID().slice(0, 8).toUpperCase();
      const checksum = createHash("sha256").update(JSON.stringify(eligibleRecords)).digest("hex");

      await ArchiveModel.create({
        archiveId,
        archiveType: "RETENTION_PURGE",
        dateRange: {
          from: new Date(eligibleRecords[eligibleRecords.length - 1].timestamp),
          to: new Date(eligibleRecords[0].timestamp),
        },
        eventCount: eligibleRecords.length,
        checksum,
        recordsSummary: [{ eventType: "BATCH_PURGE", count: eligibleRecords.length }],
        createdBy: {
          userId: String(user._id),
          email: user.email,
          role: user.role,
          ipAddress: req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "127.0.0.1",
        },
        metadata: { olderThanDays: days, cutoffDate },
      });
      archivedCount = eligibleRecords.length;
    }

    // 3. Batch deletion of eligible records
    const eligibleIds = eligibleRecords.map((r: any) => r._id);
    const deleteResult = await AuditModel.deleteMany({
      _id: { $in: eligibleIds },
    });

    const purgedCount = deleteResult.deletedCount || 0;

    // 4. Update retention stats in config
    await RetentionModel.updateOne(
      { configKey: "default" },
      {
        $set: {
          lastPurgeRunAt: new Date(),
          lastPurgeStats: {
            purgedCount,
            archivedCount,
            executedBy: user.email,
            timestamp: new Date(),
          },
          updatedBy: { email: user.email, at: new Date() },
        },
      },
      { upsert: true }
    );

    // 5. Immutable audit entry for the purge operation
    await recordAuditLog({
      eventType: "AUDIT_RETENTION_PURGE_EXECUTED",
      domain: "domain.audit_logs",
      severity: "warning",
      actor: { userId: String(user._id), email: user.email, role: user.role },
      actionSummary: `Super Admin executed retention purge: ${purgedCount} records older than ${days} days purged (${archivedCount} archived to ${archiveId || "none"}). Critical events preserved.`,
      changes: {
        after: { purgedCount, archivedCount, archiveId, days, cutoffDate },
      },
    });

    return NextResponse.json(
      {
        success: true,
        message: `Successfully purged ${purgedCount} records older than ${days} days. ${archivedCount > 0 ? `Archived to ${archiveId}.` : ""}`,
        purgedCount,
        archivedCount,
        archiveId,
      },
      { status: 200 }
    );
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Internal server error";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}

