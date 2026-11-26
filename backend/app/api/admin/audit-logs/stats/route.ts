import { NextResponse } from "next/server";
import connectToDatabase from "../../../../../lib/db";
import AuditLog from "../../../../../models/AuditLog";
import SecurityAlert from "../../../../../models/SecurityAlert";
import { verifyAdminAuth, checkDomainAccess } from "../../../../../lib/admin-auth";

export async function OPTIONS() {
  return NextResponse.json({}, { status: 200 });
}

/**
 * GET /api/admin/audit-logs/stats
 * Aggregates enterprise metrics from MongoDB for the Security Monitoring Overview dashboard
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
    const AlertModel = (SecurityAlert as any).default || SecurityAlert;

    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
    sevenDaysAgo.setHours(0, 0, 0, 0);

    const [
      totalEvents,
      eventsToday,
      criticalEvents,
      failedLogins,
      adminActions,
      systemFailures,
      activeAlertsCount,
      uniqueActors,
      categoryDistribution,
      severityDistribution,
      recentSecurityEvents,
      recentAdminActivity,
      dailyStats,
    ] = await Promise.all([
      AuditModel.countDocuments({}),
      AuditModel.countDocuments({ timestamp: { $gte: startOfToday } }),
      AuditModel.countDocuments({ severity: "critical" }),
      AuditModel.countDocuments({
        $or: [
          { eventType: { $regex: /LOGIN_FAIL|AUTH_FAIL|LOCKED_OUT/i } },
          { actionSummary: { $regex: /failed password|incorrect password/i } },
        ],
      }),
      AuditModel.countDocuments({
        $or: [{ "actor.type": "ADMIN" }, { category: "ADMIN_OPERATION" }],
      }),
      AuditModel.countDocuments({
        $or: [{ category: "SYSTEM_INFRASTRUCTURE" }, { status: "FAILURE" }],
      }),
      AlertModel.countDocuments({ status: { $in: ["OPEN", "INVESTIGATING"] } }),
      AuditModel.distinct("actor.email"),
      AuditModel.aggregate([
        { $group: { _id: { $ifNull: ["$category", "SECURITY_RBAC"] }, count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),
      AuditModel.aggregate([
        { $group: { _id: { $ifNull: ["$severity", "info"] }, count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),
      AuditModel.find({ severity: { $in: ["warning", "critical"] } })
        .sort({ timestamp: -1 })
        .limit(6)
        .select("timestamp eventType severity status actor actionSummary category")
        .lean(),
      AuditModel.find({
        $or: [{ "actor.type": "ADMIN" }, { category: "ADMIN_OPERATION" }],
      })
        .sort({ timestamp: -1 })
        .limit(6)
        .select("timestamp eventType severity actor actionSummary target")
        .lean(),
      AuditModel.aggregate([
        { $match: { timestamp: { $gte: sevenDaysAgo } } },
        {
          $group: {
            _id: { $dateToString: { format: "%Y-%m-%d", date: "$timestamp" } },
            total: { $sum: 1 },
            failures: {
              $sum: { $cond: [{ $eq: ["$status", "FAILURE"] }, 1, 0] },
            },
            critical: {
              $sum: { $cond: [{ $eq: ["$severity", "critical"] }, 1, 0] },
            },
          },
        },
        { $sort: { _id: 1 } },
      ]),
    ]);

    return NextResponse.json(
      {
        success: true,
        metrics: {
          totalEvents,
          eventsToday,
          criticalEvents,
          failedLogins,
          adminActions,
          systemFailures,
          activeAlerts: activeAlertsCount,
          uniqueActorsCount: uniqueActors.length,
        },
        categoryDistribution: categoryDistribution.map((c) => ({
          category: c._id,
          count: c.count,
        })),
        severityDistribution: severityDistribution.map((s) => ({
          severity: s._id,
          count: s.count,
        })),
        timeline: dailyStats.map((d) => ({
          date: d._id,
          total: d.total,
          failures: d.failures,
          critical: d.critical,
        })),
        recentSecurityEvents,
        recentAdminActivity,
      },
      { status: 200 }
    );
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Internal server error";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}

