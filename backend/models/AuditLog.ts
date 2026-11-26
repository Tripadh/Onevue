import { Schema, model, models } from "mongoose";

export type AuditSeverity = "info" | "warning" | "critical";
export type AuditStatus = "SUCCESS" | "FAILURE";
export type SecurityActorType = "USER" | "ADMIN" | "SYSTEM" | "API";
export type SecurityCategory =
  | "AUTHENTICATION"
  | "AUTHORIZATION"
  | "USER_MANAGEMENT"
  | "ADMIN_OPERATION"
  | "SECURITY_RBAC"
  | "TEMPLATE_MANAGEMENT"
  | "DOMAIN_MANAGEMENT"
  | "SESSION_MANAGEMENT"
  | "SYSTEM_INFRASTRUCTURE"
  | "API_SECURITY"
  | "DATA_ACCESS"
  | "COMPLIANCE";

export interface IAuditActor {
  type?: SecurityActorType;
  userId?: string | null;
  email: string;
  role: string;
  ipAddress?: string | null;
  userAgent?: string | null;
}

export interface IAuditTarget {
  entityType: string;
  entityId?: string | null;
  label?: string | null;
}

export interface ISecuritySource {
  ipAddress?: string | null;
  userAgent?: string | null;
  endpoint?: string | null;
  method?: string | null;
}

export interface IAuditLog {
  _id?: string;
  eventId?: string;
  timestamp: Date;
  eventType: string;
  domain: string;
  category?: SecurityCategory | string;
  action?: string;
  severity: AuditSeverity;
  status: AuditStatus;
  actor: IAuditActor;
  target?: IAuditTarget | null;
  source?: ISecuritySource | null;
  correlationId?: string | null;
  integrityHash?: string | null;
  previousHash?: string | null;
  actionSummary: string;
  changes?: {
    before?: Record<string, unknown> | null;
    after?: Record<string, unknown> | null;
  };
  metadata?: Record<string, unknown>;
  createdAt?: Date;
  updatedAt?: Date;
}

const AuditActorSchema = new Schema<IAuditActor>(
  {
    type: { type: String, enum: ["USER", "ADMIN", "SYSTEM", "API"], default: "ADMIN" },
    userId: { type: String, default: null },
    email: { type: String, required: true },
    role: { type: String, required: true },
    ipAddress: { type: String, default: null },
    userAgent: { type: String, default: null },
  },
  { _id: false }
);

const AuditTargetSchema = new Schema<IAuditTarget>(
  {
    entityType: { type: String, required: true },
    entityId: { type: String, default: null },
    label: { type: String, default: null },
  },
  { _id: false }
);

const SecuritySourceSchema = new Schema<ISecuritySource>(
  {
    ipAddress: { type: String, default: null },
    userAgent: { type: String, default: null },
    endpoint: { type: String, default: null },
    method: { type: String, default: null },
  },
  { _id: false }
);

const AuditLogSchema = new Schema<IAuditLog>(
  {
    eventId: {
      type: String,
      sparse: true,
      index: true,
    },
    timestamp: {
      type: Date,
      default: Date.now,
      index: true,
    },
    eventType: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    domain: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    category: {
      type: String,
      trim: true,
      default: "SECURITY_RBAC",
      index: true,
    },
    action: {
      type: String,
      trim: true,
      index: true,
    },
    severity: {
      type: String,
      enum: ["info", "warning", "critical"],
      default: "info",
      index: true,
    },
    status: {
      type: String,
      enum: ["SUCCESS", "FAILURE"],
      default: "SUCCESS",
      index: true,
    },
    actor: {
      type: AuditActorSchema,
      required: true,
    },
    target: {
      type: AuditTargetSchema,
      default: null,
    },
    source: {
      type: SecuritySourceSchema,
      default: null,
    },
    correlationId: {
      type: String,
      trim: true,
      index: true,
      default: null,
    },
    integrityHash: {
      type: String,
      default: null,
    },
    previousHash: {
      type: String,
      default: null,
    },
    actionSummary: {
      type: String,
      required: true,
      trim: true,
    },
    changes: {
      before: { type: Schema.Types.Mixed, default: null },
      after: { type: Schema.Types.Mixed, default: null },
    },
    metadata: {
      type: Schema.Types.Mixed,
      default: () => ({}),
    },
  },
  { timestamps: true }
);

AuditLogSchema.index({ domain: 1, timestamp: -1 });
AuditLogSchema.index({ severity: 1, timestamp: -1 });
AuditLogSchema.index({ eventType: 1, timestamp: -1 });
AuditLogSchema.index({ category: 1, timestamp: -1 });
AuditLogSchema.index({ "actor.email": 1, timestamp: -1 });
AuditLogSchema.index({ "actor.userId": 1, timestamp: -1 });
AuditLogSchema.index({ correlationId: 1, timestamp: -1 });

if (models.AuditLog) {
  delete (models as Record<string, unknown>).AuditLog;
}

const AuditLog = models.AuditLog || model<IAuditLog>("AuditLog", AuditLogSchema);
export default AuditLog;
