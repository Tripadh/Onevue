import { randomUUID } from "node:crypto";
import connectToDatabase from "./db";
import AuditLog, { type IAuditLog } from "../models/AuditLog";
import SecurityAlert, {
  type ISecurityAlert,
  type SecurityAlertRuleId,
  type SecurityAlertSeverity,
  type SecurityAlertStatus,
} from "../models/SecurityAlert";

interface DetectionRule {
  id: SecurityAlertRuleId;
  name: string;
  severity: SecurityAlertSeverity;
  windowMinutes: number;
  threshold: number;
  evaluate: (event: IAuditLog) => Promise<{
    triggered: boolean;
    title?: string;
    description?: string;
    affectedActor?: { email?: string; userId?: string; ipAddress?: string; role?: string };
    relatedEventIds?: string[];
  }>;
}

const RULES: DetectionRule[] = [
  // 1. Multiple failed login attempts for an email (> 5 in 15 mins)
  {
    id: "MULTIPLE_FAILED_LOGINS",
    name: "Brute Force Password Attempt Detected",
    severity: "high",
    windowMinutes: 15,
    threshold: 5,
    evaluate: async (event) => {
      if (
        !event.eventType.includes("LOGIN_FAILED") &&
        !event.actionSummary.toLowerCase().includes("failed password")
      ) {
        return { triggered: false };
      }

      const email = event.actor?.email;
      if (!email) return { triggered: false };

      const cutoff = new Date(Date.now() - 15 * 60 * 1000);
      const AuditModel = (AuditLog as any).default || AuditLog;

      const recentFailures = await AuditModel.find({
        "actor.email": email,
        $or: [
          { eventType: { $regex: /LOGIN_FAIL|AUTH_FAIL/i } },
          { status: "FAILURE" },
        ],
        timestamp: { $gte: cutoff },
      })
        .select("_id eventId timestamp")
        .limit(20)
        .lean();

      if (recentFailures.length >= 5) {
        return {
          triggered: true,
          title: `Brute Force Login Spike on Account: ${email}`,
          description: `Detected ${recentFailures.length} failed login attempts for ${email} within 15 minutes.`,
          affectedActor: {
            email,
            userId: event.actor?.userId || undefined,
            ipAddress: event.actor?.ipAddress || undefined,
            role: event.actor?.role || undefined,
          },
          relatedEventIds: recentFailures.map((r: any) => r.eventId || String(r._id)),
        };
      }
      return { triggered: false };
    },
  },

  // 2. Repeated authentication failures from a single IP (> 10 in 15 mins)
  {
    id: "REPEATED_IP_FAILURES",
    name: "Suspicious Host Authentication Flooding",
    severity: "high",
    windowMinutes: 15,
    threshold: 10,
    evaluate: async (event) => {
      const ip = event.actor?.ipAddress || event.source?.ipAddress;
      if (!ip || ip === "127.0.0.1" || ip === "::1" || ip === "unknown") {
        return { triggered: false };
      }

      if (event.status !== "FAILURE" && !event.eventType.includes("FAIL")) {
        return { triggered: false };
      }

      const cutoff = new Date(Date.now() - 15 * 60 * 1000);
      const AuditModel = (AuditLog as any).default || AuditLog;

      const ipFailures = await AuditModel.find({
        $or: [{ "actor.ipAddress": ip }, { "source.ipAddress": ip }],
        status: "FAILURE",
        timestamp: { $gte: cutoff },
      })
        .select("_id eventId")
        .limit(30)
        .lean();

      if (ipFailures.length >= 10) {
        return {
          triggered: true,
          title: `Distributed Host Authentication Abuse from ${ip}`,
          description: `Source IP ${ip} generated ${ipFailures.length} failed authentication requests in 15 minutes.`,
          affectedActor: {
            ipAddress: ip,
            email: event.actor?.email || undefined,
            userId: event.actor?.userId || undefined,
          },
          relatedEventIds: ipFailures.map((r: any) => r.eventId || String(r._id)),
        };
      }
      return { triggered: false };
    },
  },

  // 3. Unauthorized Administrative Access Attempts
  {
    id: "UNAUTHORIZED_ADMIN_ACCESS",
    name: "Privilege Escalation / Unauthorized Admin Access",
    severity: "critical",
    windowMinutes: 30,
    threshold: 1,
    evaluate: async (event) => {
      const isUnauthorizedAdmin =
        event.eventType === "UNAUTHORIZED_ADMIN_ACCESS_ATTEMPT" ||
        event.eventType === "ADMIN_RBAC_VIOLATION" ||
        (event.domain?.includes("admin") && event.status === "FAILURE" && event.severity === "critical");

      if (!isUnauthorizedAdmin) return { triggered: false };

      return {
        triggered: true,
        title: `Unauthorized Administrative Access Attempt by ${event.actor?.email}`,
        description: `Actor ${event.actor?.email} (role: ${event.actor?.role}) attempted unauthorized access to administrative resource: ${event.actionSummary}`,
        affectedActor: {
          email: event.actor?.email || undefined,
          userId: event.actor?.userId || undefined,
          ipAddress: event.actor?.ipAddress || undefined,
          role: event.actor?.role || undefined,
        },
        relatedEventIds: [event.eventId || String(event._id)],
      };
    },
  },

  // 4. Unexpected Administrative Role Modification
  {
    id: "UNEXPECTED_ADMIN_ROLE_CHANGE",
    name: "Administrative Role / Permission Elevation",
    severity: "high",
    windowMinutes: 60,
    threshold: 1,
    evaluate: async (event) => {
      const isRoleChange =
        event.eventType === "USER_ROLE_CHANGED" ||
        event.eventType === "ROLE_PERMISSIONS_UPDATED" ||
        (event.eventType === "USER_MODIFIED_BY_ADMIN" && event.changes?.after?.role);

      if (!isRoleChange) return { triggered: false };

      return {
        triggered: true,
        title: `Security Role Modification Executed by ${event.actor?.email}`,
        description: `Administrative role or permissions modified: ${event.actionSummary}`,
        affectedActor: {
          email: event.actor?.email || undefined,
          userId: event.actor?.userId || undefined,
          ipAddress: event.actor?.ipAddress || undefined,
          role: event.actor?.role || undefined,
        },
        relatedEventIds: [event.eventId || String(event._id)],
      };
    },
  },

  // 5. Rate limit spikes
  {
    id: "RATE_LIMIT_SPIKE",
    name: "Rate Limiter Threshold Exceeded",
    severity: "medium",
    windowMinutes: 10,
    threshold: 3,
    evaluate: async (event) => {
      if (!event.eventType.includes("RATE_LIMIT")) return { triggered: false };

      const ip = event.actor?.ipAddress || event.source?.ipAddress;
      const cutoff = new Date(Date.now() - 10 * 60 * 1000);
      const AuditModel = (AuditLog as any).default || AuditLog;

      const rateEvents = await AuditModel.find({
        eventType: { $regex: /RATE_LIMIT/i },
        $or: [{ "actor.ipAddress": ip }, { "actor.email": event.actor?.email }],
        timestamp: { $gte: cutoff },
      })
        .select("_id eventId")
        .lean();

      if (rateEvents.length >= 3) {
        return {
          triggered: true,
          title: `Rate Limit Throttling Triggered Repeatedly (${ip || event.actor?.email})`,
          description: `Actor hit rate limits ${rateEvents.length} times within 10 minutes.`,
          affectedActor: {
            email: event.actor?.email || undefined,
            ipAddress: ip || undefined,
          },
          relatedEventIds: rateEvents.map((r: any) => r.eventId || String(r._id)),
        };
      }
      return { triggered: false };
    },
  },

  // 6. Suspicious session reuse detected
  {
    id: "SUSPICIOUS_SESSION_REUSE",
    name: "Refresh Token Reuse / Hijack Attempt",
    severity: "critical",
    windowMinutes: 60,
    threshold: 1,
    evaluate: async (event) => {
      if (!event.eventType.includes("SESSION_REUSE_DETECTED")) return { triggered: false };

      return {
        triggered: true,
        title: `Session Hijack Suspected: Token Reuse Detected for ${event.actor?.email}`,
        description: `Refresh token rotation collision detected. Family sessions revoked: ${event.actionSummary}`,
        affectedActor: {
          email: event.actor?.email || undefined,
          userId: event.actor?.userId || undefined,
          ipAddress: event.actor?.ipAddress || undefined,
        },
        relatedEventIds: [event.eventId || String(event._id)],
      };
    },
  },
];

/**
 * Evaluates an incoming audit event against detection rules.
 * Deduplicates and updates existing OPEN alerts if already active.
 */
export async function evaluateSecurityAlerts(event: IAuditLog): Promise<void> {
  try {
    await connectToDatabase();
    const AlertModel = (SecurityAlert as any).default || SecurityAlert;

    for (const rule of RULES) {
      const result = await rule.evaluate(event);
      if (!result.triggered) continue;

      const matchQuery: Record<string, any> = {
        ruleId: rule.id,
        status: { $in: ["OPEN", "INVESTIGATING"] },
      };

      if (result.affectedActor?.email) {
        matchQuery["affectedActor.email"] = result.affectedActor.email;
      } else if (result.affectedActor?.ipAddress) {
        matchQuery["affectedActor.ipAddress"] = result.affectedActor.ipAddress;
      }

      const existingAlert = await AlertModel.findOne(matchQuery);

      if (existingAlert) {
        // Deduplication: update event count and latest detection time instead of creating noise
        await AlertModel.updateOne(
          { _id: existingAlert._id },
          {
            $set: {
              lastDetectedAt: new Date(),
              severity: rule.severity,
            },
            $inc: { eventCount: 1 },
            $addToSet: {
              relatedEventIds: { $each: result.relatedEventIds || [event.eventId || String(event._id)] },
            },
          }
        );
      } else {
        // Create new alert
        await AlertModel.create({
          alertId: "ALT-" + randomUUID().slice(0, 8).toUpperCase(),
          ruleId: rule.id,
          title: result.title || rule.name,
          description: result.description || "Potential security incident detected by automated monitor.",
          severity: rule.severity,
          status: "OPEN",
          affectedActor: result.affectedActor || {},
          firstDetectedAt: new Date(),
          lastDetectedAt: new Date(),
          eventCount: 1,
          relatedEventIds: result.relatedEventIds || [event.eventId || String(event._id)],
          investigationNotes: [],
        });
      }
    }
  } catch (err) {
    console.error("[SECURITY ALERT ENGINE ERROR]", err);
  }
}

