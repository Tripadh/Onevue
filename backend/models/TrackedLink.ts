import { Schema, model, models } from "mongoose";

export type TrackedLinkStatus = "active" | "disabled";

export interface ITrackedLink {
  _id?: Schema.Types.ObjectId | string;
  ownerId: Schema.Types.ObjectId;
  alias: string;
  destinationUrl: string;
  title?: string;
  status: TrackedLinkStatus;
  sourceResourceId?: Schema.Types.ObjectId | null;
  sourceResourceType?: "portfolio" | "visiting_card" | null;
  createdAt?: Date;
  updatedAt?: Date;
}

const TrackedLinkSchema = new Schema(
  {
    ownerId: { type: Schema.Types.ObjectId, required: true, ref: "User", index: true },
    alias: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      match: /^[a-z0-9][a-z0-9_-]{2,63}$/,
      maxlength: 64,
    },
    destinationUrl: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2048,
      match: /^https?:\/\/[^\s]+$/i,
    },
    title: { type: String, trim: true, maxlength: 120, default: "" },
    status: { type: String, enum: ["active", "disabled"], default: "active", index: true },
    sourceResourceId: { type: Schema.Types.ObjectId, default: null },
    sourceResourceType: { type: String, enum: ["portfolio", "visiting_card"], default: null },
  },
  { timestamps: true, versionKey: false }
);

TrackedLinkSchema.index({ ownerId: 1, updatedAt: -1 });
TrackedLinkSchema.index({ ownerId: 1, status: 1 });

const TrackedLink = models.TrackedLink || model("TrackedLink", TrackedLinkSchema);

export default TrackedLink;
