import { Schema, model, models } from "mongoose";

export type ArchiveType = "RETENTION_PURGE" | "MANUAL_EXPORT" | "SYSTEM_BACKUP";

export interface ISecurityAuditArchive {
  _id?: string;
  archiveId: string;
  archiveType: ArchiveType;
  dateRange: {
    from: Date;
    to: Date;
  };
  eventCount: number;
  filtersApplied?: Record<string, unknown>;
  checksum: string;
  recordsSummary?: Array<{
    eventType: string;
    count: number;
  }>;
  records?: Array<Record<string, unknown>>;
  createdBy: {
    userId?: string | null;
    email: string;
    role: string;
    ipAddress?: string | null;
  };
  metadata?: Record<string, unknown>;
  createdAt?: Date;
  updatedAt?: Date;
}

const SecurityAuditArchiveSchema = new Schema<ISecurityAuditArchive>(
  {
    archiveId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    archiveType: {
      type: String,
      enum: ["RETENTION_PURGE", "MANUAL_EXPORT", "SYSTEM_BACKUP"],
      required: true,
      index: true,
    },
    dateRange: {
      from: { type: Date, required: true },
      to: { type: Date, required: true },
    },
    eventCount: {
      type: Number,
      required: true,
    },
    filtersApplied: {
      type: Schema.Types.Mixed,
      default: () => ({}),
    },
    checksum: {
      type: String,
      required: true,
    },
    recordsSummary: {
      type: Schema.Types.Mixed,
      default: () => ([]),
    },
    records: {
      type: Schema.Types.Mixed,
      default: () => ([]),
    },
    createdBy: {
      userId: { type: String, default: null },
      email: { type: String, required: true },
      role: { type: String, required: true },
      ipAddress: { type: String, default: null },
    },
    metadata: {
      type: Schema.Types.Mixed,
      default: () => ({}),
    },
  },
  { timestamps: true }
);

SecurityAuditArchiveSchema.index({ archiveType: 1, createdAt: -1 });

if (models.SecurityAuditArchive) {
  delete (models as Record<string, unknown>).SecurityAuditArchive;
}

const SecurityAuditArchive =
  models.SecurityAuditArchive ||
  model<ISecurityAuditArchive>("SecurityAuditArchive", SecurityAuditArchiveSchema);

export default SecurityAuditArchive;

