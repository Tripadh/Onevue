import { Schema, model, models } from "mongoose";

export interface ISecurityRetentionConfig {
  _id?: string;
  configKey: string;
  defaultRetentionDays: number;
  criticalRetentionDays: number;
  categoryRetention: Record<string, number>;
  autoArchiveBeforePurge: boolean;
  protectCriticalEvents: boolean;
  lastPurgeRunAt?: Date | null;
  lastPurgeStats?: {
    purgedCount: number;
    archivedCount: number;
    executedBy: string;
    timestamp: Date;
  } | null;
  updatedBy?: {
    email: string;
    userId?: string | null;
    at: Date;
  } | null;
  createdAt?: Date;
  updatedAt?: Date;
}

const SecurityRetentionConfigSchema = new Schema<ISecurityRetentionConfig>(
  {
    configKey: {
      type: String,
      required: true,
      unique: true,
      default: "default",
    },
    defaultRetentionDays: {
      type: Number,
      required: true,
      default: 90,
    },
    criticalRetentionDays: {
      type: Number,
      required: true,
      default: 365,
    },
    categoryRetention: {
      type: Schema.Types.Mixed,
      default: () => ({
        AUTHENTICATION: 90,
        AUTHORIZATION: 180,
        USER_MANAGEMENT: 90,
        ADMIN_OPERATION: 365,
        SECURITY_RBAC: 365,
        SYSTEM_INFRASTRUCTURE: 60,
        API_SECURITY: 60,
        DATA_ACCESS: 180,
        COMPLIANCE: 730,
      }),
    },
    autoArchiveBeforePurge: {
      type: Boolean,
      default: true,
    },
    protectCriticalEvents: {
      type: Boolean,
      default: true,
    },
    lastPurgeRunAt: {
      type: Date,
      default: null,
    },
    lastPurgeStats: {
      type: Schema.Types.Mixed,
      default: null,
    },
    updatedBy: {
      type: Schema.Types.Mixed,
      default: null,
    },
  },
  { timestamps: true }
);

if (models.SecurityRetentionConfig) {
  delete (models as Record<string, unknown>).SecurityRetentionConfig;
}

const SecurityRetentionConfig =
  models.SecurityRetentionConfig ||
  model<ISecurityRetentionConfig>("SecurityRetentionConfig", SecurityRetentionConfigSchema);

export default SecurityRetentionConfig;

