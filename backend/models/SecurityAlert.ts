import { Schema, model, models } from "mongoose";

export type SecurityAlertRuleId =
  | "MULTIPLE_FAILED_LOGINS"
  | "REPEATED_IP_FAILURES"
  | "UNAUTHORIZED_ADMIN_ACCESS"
  | "UNEXPECTED_ADMIN_ROLE_CHANGE"
  | "RATE_LIMIT_SPIKE"
  | "SUSPICIOUS_SESSION_REUSE"
  | "CRITICAL_SECURITY_SPIKE";

export type SecurityAlertSeverity = "low" | "medium" | "high" | "critical";
export type SecurityAlertStatus = "OPEN" | "INVESTIGATING" | "RESOLVED" | "FALSE_POSITIVE";

export interface IInvestigationNote {
  adminEmail: string;
  adminId?: string | null;
  note: string;
  timestamp: Date;
}

export interface ISecurityAlert {
  _id?: string;
  alertId: string;
  ruleId: SecurityAlertRuleId;
  title: string;
  description: string;
  severity: SecurityAlertSeverity;
  status: SecurityAlertStatus;
  affectedActor: {
    email?: string | null;
    userId?: string | null;
    ipAddress?: string | null;
    role?: string | null;
  };
  firstDetectedAt: Date;
  lastDetectedAt: Date;
  eventCount: number;
  relatedEventIds: string[];
  assignedAdmin?: {
    userId?: string | null;
    email: string;
    name?: string | null;
  } | null;
  investigationNotes: IInvestigationNote[];
  resolutionSummary?: string | null;
  resolvedAt?: Date | null;
  resolvedBy?: {
    userId?: string | null;
    email: string;
  } | null;
  createdAt?: Date;
  updatedAt?: Date;
}

const InvestigationNoteSchema = new Schema<IInvestigationNote>(
  {
    adminEmail: { type: String, required: true },
    adminId: { type: String, default: null },
    note: { type: String, required: true, trim: true },
    timestamp: { type: Date, default: Date.now },
  },
  { _id: false }
);

const SecurityAlertSchema = new Schema<ISecurityAlert>(
  {
    alertId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    ruleId: {
      type: String,
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      required: true,
      trim: true,
    },
    severity: {
      type: String,
      enum: ["low", "medium", "high", "critical"],
      default: "medium",
      index: true,
    },
    status: {
      type: String,
      enum: ["OPEN", "INVESTIGATING", "RESOLVED", "FALSE_POSITIVE"],
      default: "OPEN",
      index: true,
    },
    affectedActor: {
      email: { type: String, default: null, index: true },
      userId: { type: String, default: null, index: true },
      ipAddress: { type: String, default: null, index: true },
      role: { type: String, default: null },
    },
    firstDetectedAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
    lastDetectedAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
    eventCount: {
      type: Number,
      default: 1,
    },
    relatedEventIds: {
      type: [String],
      default: [],
    },
    assignedAdmin: {
      userId: { type: String, default: null },
      email: { type: String, default: null },
      name: { type: String, default: null },
    },
    investigationNotes: {
      type: [InvestigationNoteSchema],
      default: [],
    },
    resolutionSummary: {
      type: String,
      default: null,
    },
    resolvedAt: {
      type: Date,
      default: null,
    },
    resolvedBy: {
      userId: { type: String, default: null },
      email: { type: String, default: null },
    },
  },
  { timestamps: true }
);

SecurityAlertSchema.index({ status: 1, severity: 1, lastDetectedAt: -1 });
SecurityAlertSchema.index({ ruleId: 1, "affectedActor.email": 1, status: 1 });
SecurityAlertSchema.index({ ruleId: 1, "affectedActor.ipAddress": 1, status: 1 });

if (models.SecurityAlert) {
  delete (models as Record<string, unknown>).SecurityAlert;
}

const SecurityAlert = models.SecurityAlert || model<ISecurityAlert>("SecurityAlert", SecurityAlertSchema);
export default SecurityAlert;

