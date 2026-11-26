import { NextResponse } from "next/server";
import connectToDatabase from "../../../../../lib/db";
import SecurityAlert from "../../../../../models/SecurityAlert";
import { verifyAdminAuth, checkDomainAccess, recordAuditLog } from "../../../../../lib/admin-auth";

export async function OPTIONS() {
  return NextResponse.json({}, { status: 200 });
}

/**
 * GET /api/admin/audit-logs/alerts
 * Lists active and historical security threat alerts with filters
 */
export async function GET(req: Request) {
  try {
    const auth = await verifyAdminAuth(req);
    if (auth.errorResponse) return auth.errorResponse;
    const { user } = auth;

    const hasAccess = await checkDomainAccess(user, "domain.security_rbac", "read");
    if (!hasAccess) {
      return NextResponse.json(
        { success: false, message: "Permission denied: access to security alerts is restricted." },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status");
    const severity = searchParams.get("severity");
    const ruleId = searchParams.get("ruleId");
    const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10));
    const limit = Math.min(50, Math.max(1, parseInt(searchParams.get("limit") || "20", 10)));
    const skip = (page - 1) * limit;

    const query: Record<string, any> = {};
    if (status && ["OPEN", "INVESTIGATING", "RESOLVED", "FALSE_POSITIVE"].includes(status)) {
      query.status = status;
    }
    if (severity && ["low", "medium", "high", "critical"].includes(severity)) {
      query.severity = severity;
    }
    if (ruleId) {
      query.ruleId = ruleId;
    }

    await connectToDatabase();
    const AlertModel = (SecurityAlert as any).default || SecurityAlert;

    const [alerts, total, openCount, investigatingCount, resolvedCount] = await Promise.all([
      AlertModel.find(query).sort({ lastDetectedAt: -1 }).skip(skip).limit(limit).lean(),
      AlertModel.countDocuments(query),
      AlertModel.countDocuments({ status: "OPEN" }),
      AlertModel.countDocuments({ status: "INVESTIGATING" }),
      AlertModel.countDocuments({ status: "RESOLVED" }),
    ]);

    return NextResponse.json(
      {
        success: true,
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
        counts: {
          open: openCount,
          investigating: investigatingCount,
          resolved: resolvedCount,
        },
        alerts,
      },
      { status: 200 }
    );
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Internal server error";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}

/**
 * PATCH /api/admin/audit-logs/alerts
 * Updates an alert's investigation status, assigned investigator, or marks it resolved
 */
export async function PATCH(req: Request) {
  try {
    const auth = await verifyAdminAuth(req);
    if (auth.errorResponse) return auth.errorResponse;
    const { user } = auth;

    const hasAccess = await checkDomainAccess(user, "domain.security_rbac", "manage");
    if (!hasAccess) {
      return NextResponse.json(
        { success: false, message: "Permission denied: modifying security alerts requires security_rbac manage access." },
        { status: 403 }
      );
    }

    const body = await req.json().catch(() => ({}));
    const { alertId, status, resolutionSummary, assignToMe } = body;

    if (!alertId) {
      return NextResponse.json({ success: false, message: "alertId is required." }, { status: 400 });
    }

    await connectToDatabase();
    const AlertModel = (SecurityAlert as any).default || SecurityAlert;

    const alert = await AlertModel.findOne({ alertId });
    if (!alert) {
      return NextResponse.json({ success: false, message: "Security alert not found." }, { status: 404 });
    }

    const previousStatus = alert.status;

    if (status && ["OPEN", "INVESTIGATING", "RESOLVED", "FALSE_POSITIVE"].includes(status)) {
      alert.status = status;
      if (status === "RESOLVED" || status === "FALSE_POSITIVE") {
        alert.resolvedAt = new Date();
        alert.resolvedBy = { userId: String(user._id), email: user.email };
        if (resolutionSummary) alert.resolutionSummary = String(resolutionSummary).trim();
      }
    }

    if (assignToMe) {
      alert.assignedAdmin = {
        userId: String(user._id),
        email: user.email,
        name: user.name || user.email,
      };
      if (alert.status === "OPEN") {
        alert.status = "INVESTIGATING";
      }
    }

    await alert.save();

    await recordAuditLog({
      eventType: "SECURITY_ALERT_STATUS_UPDATED",
      domain: "domain.security_rbac",
      severity: "warning",
      actor: { userId: String(user._id), email: user.email, role: user.role },
      target: { entityType: "SecurityAlert", entityId: alert.alertId, label: alert.title },
      actionSummary: `Admin ${user.email} updated alert ${alert.alertId} from '${previousStatus}' to '${alert.status}'`,
      changes: {
        before: { status: previousStatus },
        after: { status: alert.status, assignedAdmin: alert.assignedAdmin?.email },
      },
    });

    return NextResponse.json(
      { success: true, message: `Alert ${alert.alertId} updated.`, alert },
      { status: 200 }
    );
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Internal server error";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}

/**
 * POST /api/admin/audit-logs/alerts
 * Appends an investigator note to an existing security alert
 */
export async function POST(req: Request) {
  try {
    const auth = await verifyAdminAuth(req);
    if (auth.errorResponse) return auth.errorResponse;
    const { user } = auth;

    const hasAccess = await checkDomainAccess(user, "domain.security_rbac", "write");
    if (!hasAccess) {
      return NextResponse.json(
        { success: false, message: "Permission denied: adding notes requires security_rbac write access." },
        { status: 403 }
      );
    }

    const body = await req.json().catch(() => ({}));
    const { alertId, note } = body;

    if (!alertId || !note || typeof note !== "string" || !note.trim()) {
      return NextResponse.json(
        { success: false, message: "alertId and non-empty note string are required." },
        { status: 400 }
      );
    }

    await connectToDatabase();
    const AlertModel = (SecurityAlert as any).default || SecurityAlert;

    const alert = await AlertModel.findOne({ alertId });
    if (!alert) {
      return NextResponse.json({ success: false, message: "Security alert not found." }, { status: 404 });
    }

    alert.investigationNotes.push({
      adminEmail: user.email,
      adminId: String(user._id),
      note: note.trim(),
      timestamp: new Date(),
    });

    if (alert.status === "OPEN") {
      alert.status = "INVESTIGATING";
    }

    await alert.save();

    return NextResponse.json(
      { success: true, message: "Investigation note added successfully.", alert },
      { status: 200 }
    );
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Internal server error";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}

