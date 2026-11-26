import { NextResponse } from "next/server";
import { createHash, randomUUID } from "node:crypto";
import connectToDatabase from "../../../../../lib/db";
import AuditLog from "../../../../../models/AuditLog";
import SecurityAuditArchive from "../../../../../models/SecurityAuditArchive";
import { verifyAdminAuth, checkDomainAccess, recordAuditLog } from "../../../../../lib/admin-auth";
import { sanitizeSecurityMetadata } from "../../../../../lib/security-logger";

export async function OPTIONS() {
  return NextResponse.json({}, { status: 200 });
}

function escapeCsvCell(cell: unknown): string {
  if (cell === null || cell === undefined) return '""';
  const str = typeof cell === "object" ? JSON.stringify(cell) : String(cell);
  return `"${str.replace(/"/g, '""')}"`;
}

/**
 * POST /api/admin/audit-logs/export
 * Generates an authorized, redacted CSV or JSON export with complete audit attribution
 */
export async function POST(req: Request) {
  try {
    const auth = await verifyAdminAuth(req);
    if (auth.errorResponse) return auth.errorResponse;
    const { user } = auth;

    const hasAccess = await checkDomainAccess(user, "domain.audit_logs", "read");
    if (!hasAccess) {
      return NextResponse.json(
        { success: false, message: "Permission denied: exporting audit logs is restricted." },
        { status: 403 }
      );
    }

    const body = await req.json().catch(() => ({}));
    const {
      format = "csv",
      category,
      severity,
      status,
      domain,
      startDate,
      endDate,
      search,
    } = body;

    const cleanFormat = String(format).toLowerCase() === "json" ? "json" : "csv";

    const query: Record<string, any> = {};
    if (domain) query.domain = domain;
    if (category) query.category = category;
    if (severity) query.severity = severity;
    if (status) query.status = status;

    if (startDate || endDate) {
      query.timestamp = {};
      if (startDate) query.timestamp.$gte = new Date(startDate);
      if (endDate) query.timestamp.$lte = new Date(endDate);
    }

    if (search) {
      const searchRegex = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
      query.$or = [
        { "actor.email": searchRegex },
        { actionSummary: searchRegex },
        { eventType: searchRegex },
      ];
    }

    await connectToDatabase();
    const AuditModel = (AuditLog as any).default || AuditLog;
    const ArchiveModel = (SecurityAuditArchive as any).default || SecurityAuditArchive;

    const records = await AuditModel.find(query)
      .sort({ timestamp: -1 })
      .limit(5000)
      .select("eventId timestamp eventType category domain severity status actor target source actionSummary changes metadata")
      .lean();

    const sanitizedRecords = records.map((r: any) => ({
      eventId: r.eventId || String(r._id),
      timestamp: r.timestamp ? new Date(r.timestamp).toISOString() : "",
      eventType: r.eventType,
      category: r.category || "SECURITY_RBAC",
      domain: r.domain,
      severity: r.severity,
      status: r.status,
      actorEmail: r.actor?.email || "anonymous",
      actorRole: r.actor?.role || "user",
      actorType: r.actor?.type || "USER",
      actorIp: r.actor?.ipAddress || r.source?.ipAddress || "",
      actionSummary: r.actionSummary,
      targetEntity: r.target?.entityType ? `${r.target.entityType}:${r.target.label || r.target.entityId || ""}` : "",
      metadata: sanitizeSecurityMetadata(r.metadata || {}),
    }));

    const serialized = JSON.stringify(sanitizedRecords);
    const checksum = createHash("sha256").update(serialized).digest("hex");
    const archiveId = "EXP-" + randomUUID().slice(0, 8).toUpperCase();

    // Record the export in the immutable archive registry
    await ArchiveModel.create({
      archiveId,
      archiveType: "MANUAL_EXPORT",
      dateRange: {
        from: sanitizedRecords.length > 0 ? new Date(sanitizedRecords[sanitizedRecords.length - 1].timestamp) : new Date(),
        to: sanitizedRecords.length > 0 ? new Date(sanitizedRecords[0].timestamp) : new Date(),
      },
      eventCount: sanitizedRecords.length,
      filtersApplied: { format: cleanFormat, category, severity, status, domain, search },
      checksum,
      createdBy: {
        userId: String(user._id),
        email: user.email,
        role: user.role,
        ipAddress: req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "127.0.0.1",
      },
    }).catch((err: any) => console.warn("[ARCHIVE RECORD WARNING]", err));

    // Record high-signal audit entry for the export itself
    await recordAuditLog({
      eventType: "AUDIT_LOGS_EXPORTED",
      domain: "domain.audit_logs",
      severity: "warning",
      actor: { userId: String(user._id), email: user.email, role: user.role },
      actionSummary: `Admin ${user.email} exported ${sanitizedRecords.length} audit records in ${cleanFormat.toUpperCase()} format (Archive ID: ${archiveId}).`,
      changes: {
        after: { archiveId, format: cleanFormat, count: sanitizedRecords.length, checksum },
      },
    });

    const dateStamp = new Date().toISOString().slice(0, 10).replace(/-/g, "");

    if (cleanFormat === "json") {
      return new NextResponse(JSON.stringify({
        success: true,
        archiveId,
        exportedAt: new Date().toISOString(),
        exportedBy: user.email,
        totalRecords: sanitizedRecords.length,
        checksum,
        records: sanitizedRecords,
      }, null, 2), {
        status: 200,
        headers: {
          "Content-Type": "application/json",
          "Content-Disposition": `attachment; filename="onevue_audit_export_${dateStamp}.json"`,
        },
      });
    }

    // CSV format
    const csvHeaders = [
      "Timestamp",
      "Event ID",
      "Event Type",
      "Category",
      "Domain",
      "Severity",
      "Status",
      "Actor Email",
      "Actor Role",
      "Actor Type",
      "IP Address",
      "Target",
      "Action Summary",
    ];

    const csvRows = sanitizedRecords.map((r) => [
      escapeCsvCell(r.timestamp),
      escapeCsvCell(r.eventId),
      escapeCsvCell(r.eventType),
      escapeCsvCell(r.category),
      escapeCsvCell(r.domain),
      escapeCsvCell(r.severity),
      escapeCsvCell(r.status),
      escapeCsvCell(r.actorEmail),
      escapeCsvCell(r.actorRole),
      escapeCsvCell(r.actorType),
      escapeCsvCell(r.actorIp),
      escapeCsvCell(r.targetEntity),
      escapeCsvCell(r.actionSummary),
    ].join(","));

    const csvContent = [csvHeaders.join(","), ...csvRows].join("\n");

    return new NextResponse(csvContent, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="onevue_audit_export_${dateStamp}.csv"`,
      },
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Internal server error";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}

