import { NextResponse } from "next/server";
import connectToDatabase from "../../../../../lib/db";
import AuditLog from "../../../../../models/AuditLog";
import { verifyAdminAuth, checkDomainAccess } from "../../../../../lib/admin-auth";
import { computeEventIntegrityHash } from "../../../../../lib/security-logger";

export async function OPTIONS() {
  return NextResponse.json({}, { status: 200 });
}

/**
 * GET /api/admin/audit-logs/verify-integrity
 * Verifies the cryptographic SHA-256 hash chain across audit records to detect tampering
 */
export async function GET(req: Request) {
  try {
    const auth = await verifyAdminAuth(req);
    if (auth.errorResponse) return auth.errorResponse;
    const { user } = auth;

    const hasAccess = await checkDomainAccess(user, "domain.audit_logs", "read");
    if (!hasAccess) {
      return NextResponse.json(
        { success: false, message: "Permission denied." },
        { status: 403 }
      );
    }

    await connectToDatabase();
    const AuditModel = (AuditLog as any).default || AuditLog;

    // Fetch the latest 100 audit events in chronological sequence
    const recentLogs = await AuditModel.find({ integrityHash: { $exists: true, $ne: null } })
      .sort({ timestamp: 1 })
      .limit(100)
      .lean();

    let validCount = 0;
    let corruptedEventId: string | null = null;
    let failureReason: string | null = null;

    for (const log of recentLogs) {
      const calculatedHash = computeEventIntegrityHash(
        log.previousHash || "GENESIS_NODE_ZERO",
        log.eventId || String(log._id),
        log.timestamp,
        log.eventType,
        log.actor?.email || "",
        log.actionSummary,
        log.status
      );

      if (calculatedHash !== log.integrityHash) {
        corruptedEventId = log.eventId || String(log._id);
        failureReason = `Mismatch on event ${log.eventType} at ${new Date(log.timestamp).toISOString()}`;
        break;
      }
      validCount++;
    }

    const legacyLogsCount = await AuditModel.countDocuments({
      $or: [{ integrityHash: null }, { integrityHash: { $exists: false } }],
    });

    const isChainValid = corruptedEventId === null;

    return NextResponse.json(
      {
        success: true,
        isChainValid,
        verifiedCount: recentLogs.length,
        validCount,
        legacyCount: legacyLogsCount,
        corruptedEventId,
        failureReason,
        verifiedAt: new Date().toISOString(),
      },
      { status: 200 }
    );
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Internal server error";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}

