import { createHash, randomUUID } from "node:crypto";
import connectToDatabase from "./db";
import AuditLog, {
  type IAuditLog,
  type AuditSeverity,
  type AuditStatus,
  type SecurityActorType,
  type SecurityCategory,
} from "../models/AuditLog";
import { evaluateSecurityAlerts } from "./security-alert-engine";

const SENSITIVE_KEY_REGEX =
  /password|token|secret|authorization|cookie|session|bearer|key|hash|credential|privkey|salt|pin|cvv|card/i;

/**
 * Deeply sanitizes objects to prevent secret leakage in audit logs
 */
export function sanitizeSecurityMetadata(data: unknown, depth = 0): unknown {
  if (depth > 6) return "[Truncated: Max Depth]";
  if (data === null || data === undefined) return data;

  if (typeof data === "string") {
    if (data.length > 500) {
      return data.slice(0, 500) + "... [Truncated]";
    }
    return data;
  }

  if (typeof data === "number" || typeof data === "boolean") {
    return data;
  }

  if (Array.isArray(data)) {
    return data.slice(0, 50).map((item) => sanitizeSecurityMetadata(item, depth + 1));
  }

  if (typeof data === "object") {
    const sanitized: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(data as Record<string, unknown>)) {
      if (SENSITIVE_KEY_REGEX.test(key)) {
        sanitized[key] = "[REDACTED]";
      } else {
        sanitized[key] = sanitizeSecurityMetadata(val, depth + 1);
      }
    }
    return sanitized;
  }

  return String(data);
}

/**
 * Computes deterministic SHA-256 integrity hash for tamper-evident chaining
 */
export function computeEventIntegrityHash(
  previousHash: string,
  eventId: string,
  timestamp: Date | string,
  eventType: string,
  actorEmail: string,
  actionSummary: string,
  status: string
): string {
  const payload = [
    previousHash || "GENESIS_NODE_ZERO",
    eventId,
    new Date(timestamp).toISOString(),
    eventType,
    actorEmail,
    actionSummary,
    status,
  ].join("|");

  return createHash("sha256").update(payload).digest("hex");
}

export interface SecurityEventInput {
  eventId?: string;
  eventType: string;
  category?: SecurityCategory | string;
  actorType?: SecurityActorType;
  actor: {
    type?: SecurityActorType;
    userId?: string | null;
    email?: string | null;
    role?: string | null;
    ipAddress?: string | null;
    userAgent?: string | null;
  };
  action?: string;
  domain?: string;
  severity?: AuditSeverity;
  status?: AuditStatus;
  target?: {
    entityType: string;
    entityId?: string | null;
    label?: string | null;
  } | null;
  source?: {
    ipAddress?: string | null;
    userAgent?: string | null;
    endpoint?: string | null;
    method?: string | null;
  } | null;
  req?: Request | null;
  correlationId?: string | null;
  actionSummary: string;
  changes?: {
    before?: Record<string, unknown> | null;
    after?: Record<string, unknown> | null;
  } | null;
  metadata?: Record<string, unknown> | null;
}

/**
 * Derives a standard SecurityCategory from eventType or domain if not provided
 */
function inferCategory(eventType: string, domain?: string): SecurityCategory {
  const upper = (eventType + " " + (domain || "")).toUpperCase();
  if (upper.includes("LOGIN") || upper.includes("AUTH") || upper.includes("LOGOUT") || upper.includes("OAUTH")) {
    return "AUTHENTICATION";
  }
  if (upper.includes("SESSION") || upper.includes("TOKEN")) {
    return "SESSION_MANAGEMENT";
  }
  if (upper.includes("ROLE") || upper.includes("PERMISSION") || upper.includes("RBAC")) {
    return "SECURITY_RBAC";
  }
  if (upper.includes("ADMIN")) {
    return "ADMIN_OPERATION";
  }
  if (upper.includes("USER") || upper.includes("REGISTER") || upper.includes("PROFILE")) {
    return "USER_MANAGEMENT";
  }
  if (upper.includes("TEMPLATE")) {
    return "TEMPLATE_MANAGEMENT";
  }
  if (upper.includes("DOMAIN")) {
    return "DOMAIN_MANAGEMENT";
  }
  if (upper.includes("GDPR") || upper.includes("COMPLIANCE") || upper.includes("RIGHT_TO_ACCESS")) {
    return "COMPLIANCE";
  }
  if (upper.includes("SYSTEM") || upper.includes("DATABASE") || upper.includes("STORAGE")) {
    return "SYSTEM_INFRASTRUCTURE";
  }
  if (upper.includes("API") || upper.includes("RATE_LIMIT")) {
    return "API_SECURITY";
  }
  return "SECURITY_RBAC";
}

/**
 * Extracts request source details (IP, user agent, endpoint, correlationId)
 */
export function extractRequestMetadata(req?: Request | null) {
  if (!req) {
    return {
      ipAddress: "127.0.0.1",
      userAgent: "internal",
      endpoint: null,
      method: null,
      correlationId: randomUUID(),
    };
  }

  const ipAddress =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "127.0.0.1";

  const userAgent = req.headers.get("user-agent") || "unknown";
  const correlationId = req.headers.get("x-correlation-id") || req.headers.get("x-request-id") || randomUUID();
  let endpoint: string | null = null;
  let method: string | null = null;

  try {
    const url = new URL(req.url);
    endpoint = url.pathname;
    method = req.method;
  } catch {
    // URL parsing fallback
  }

  return { ipAddress, userAgent, endpoint, method, correlationId };
}

/**
 * Centralized, production-grade security and activity event logger.
 * Safe, failsafe, non-blocking, and tamper-evident.
 */
export async function logSecurityEvent(input: SecurityEventInput): Promise<IAuditLog | null> {
  try {
    const eventId = input.eventId || randomUUID();
    const now = new Date();

    const reqMeta = extractRequestMetadata(input.req);
    const correlationId = input.correlationId || reqMeta.correlationId;

    const sourceIp =
      input.source?.ipAddress ||
      input.actor?.ipAddress ||
      reqMeta.ipAddress ||
      "127.0.0.1";

    const sourceUa =
      input.source?.userAgent ||
      input.actor?.userAgent ||
      reqMeta.userAgent ||
      "unknown";

    const actorEmail = input.actor?.email || "anonymous@onevue.system";
    const actorRole = input.actor?.role || "user";
    const actorType: SecurityActorType =
      input.actorType ||
      input.actor?.type ||
      (actorRole.includes("admin") ? "ADMIN" : actorEmail.includes("system") ? "SYSTEM" : "USER");

    const category = input.category || inferCategory(input.eventType, input.domain);
    const domain = input.domain || (category === "ADMIN_OPERATION" ? "domain.admin" : `domain.${category.toLowerCase()}`);
    const severity: AuditSeverity = input.severity || "info";
    const status: AuditStatus = input.status || "SUCCESS";
    const action = input.action || input.eventType;

    const cleanChanges = input.changes
      ? {
          before: input.changes.before ? (sanitizeSecurityMetadata(input.changes.before) as Record<string, unknown>) : null,
          after: input.changes.after ? (sanitizeSecurityMetadata(input.changes.after) as Record<string, unknown>) : null,
        }
      : undefined;

    const cleanMetadata = input.metadata ? (sanitizeSecurityMetadata(input.metadata) as Record<string, unknown>) : {};

    const conn: any = await connectToDatabase();
    if (!conn || (conn.readyState !== 1 && conn.readyState !== 2)) {
      // In offline / mock test environments without an active MongoDB connection, return null
      return null;
    }
    const AuditModel = (AuditLog as any).default || AuditLog;

    // Cryptographic tamper-evident hash chaining:
    // Fetch last recorded event to chain the hash
    let previousHash = "GENESIS_NODE_ZERO";
    try {
      const lastEvent = await AuditModel.findOne({}, { integrityHash: 1 }).sort({ timestamp: -1 }).lean();
      if (lastEvent?.integrityHash) {
        previousHash = lastEvent.integrityHash;
      }
    } catch {
      // Fallback to genesis if query fails
    }

    const integrityHash = computeEventIntegrityHash(
      previousHash,
      eventId,
      now,
      input.eventType,
      actorEmail,
      input.actionSummary,
      status
    );

    const doc = await AuditModel.create({
      eventId,
      timestamp: now,
      eventType: input.eventType,
      domain,
      category,
      action,
      severity,
      status,
      actor: {
        type: actorType,
        userId: input.actor?.userId || null,
        email: actorEmail,
        role: actorRole,
        ipAddress: sourceIp,
        userAgent: sourceUa.slice(0, 200),
      },
      target: input.target || null,
      source: {
        ipAddress: sourceIp,
        userAgent: sourceUa.slice(0, 200),
        endpoint: input.source?.endpoint || reqMeta.endpoint,
        method: input.source?.method || reqMeta.method,
      },
      correlationId,
      integrityHash,
      previousHash,
      actionSummary: input.actionSummary.slice(0, 400),
      changes: cleanChanges,
      metadata: cleanMetadata,
    });

    // Asynchronously evaluate suspicious activity and trigger security alerts (non-blocking)
    evaluateSecurityAlerts(doc).catch((alertErr) => {
      console.warn("[SECURITY ALERT EVALUATION WARNING]", alertErr?.message || alertErr);
    });

    return doc;
  } catch (err: unknown) {
    // Non-blocking resilience: logging failures never crash the main operation
    const errMsg = err instanceof Error ? err.message : String(err);
    console.error("[CRITICAL SECURITY LOGGING FAILURE]", {
      eventType: input.eventType,
      summary: input.actionSummary?.slice(0, 100),
      error: errMsg,
    });
    return null;
  }
}
