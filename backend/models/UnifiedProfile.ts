import { Schema, model, models, Model, Document } from "mongoose";
import { CompleteProfile } from "../lib/profile-architecture/types";

export interface IUnifiedProfileDocument extends Document {
  userId: string;
  username: string;
  schemaVersion: string;
  shared: any;
  domain: CompleteProfile["domain"];
  domainProfile: any;
  profileVisibility: {
    public: boolean;
    searchIndexed: boolean;
    templateAccess: string[];
  };
  completenessScore: number;
  createdAt: Date;
  updatedAt: Date;
}

const MediaRefSchema = new Schema(
  {
    url: { type: String, required: true, trim: true },
    key: { type: String, trim: true, default: "" },
    mimeType: { type: String, trim: true, default: "" },
    width: { type: Number },
    height: { type: Number },
    alt: { type: String, trim: true, default: "" },
  },
  { _id: false }
);

const LocationSchema = new Schema(
  {
    city: { type: String, trim: true, default: "" },
    state: { type: String, trim: true, default: "" },
    country: { type: String, trim: true, default: "" },
    remote: { type: Boolean, default: false },
  },
  { _id: false }
);

const VisibilitySettingSchema = new Schema(
  {
    email: { type: String, enum: ["public", "private", "hidden"], default: "private" },
    phone: { type: String, enum: ["public", "private", "hidden"], default: "private" },
    location: { type: String, enum: ["public", "private", "hidden"], default: "public" },
  },
  { _id: false }
);

const ContactSchema = new Schema(
  {
    email: { type: String, required: true, trim: true, lowercase: true },
    phone: { type: String, trim: true, default: "" },
    website: { type: String, trim: true, default: "" },
    location: { type: LocationSchema, default: () => ({}) },
    visibility: { type: VisibilitySettingSchema, default: () => ({ email: "private", phone: "private", location: "public" }) },
  },
  { _id: false }
);

const SocialLinkSchema = new Schema(
  {
    id: { type: String, required: true },
    platform: { type: String, required: true, trim: true },
    url: { type: String, required: true, trim: true },
    handle: { type: String, trim: true, default: "" },
    order: { type: Number, default: 0 },
  },
  { _id: false }
);

const SkillSchema = new Schema(
  {
    id: { type: String, required: true },
    name: { type: String, required: true, trim: true },
    category: { type: String, trim: true, default: "general" },
    proficiency: { type: String, enum: ["beginner", "intermediate", "advanced", "expert"], default: "intermediate" },
    yearsOfExperience: { type: Number, default: 0 },
    icon: { type: String, trim: true, default: "" },
    order: { type: Number, default: 0 },
  },
  { _id: false }
);

const LanguageSchema = new Schema(
  {
    id: { type: String, required: true },
    language: { type: String, required: true, trim: true },
    proficiency: { type: String, enum: ["basic", "conversational", "fluent", "native"], default: "conversational" },
    order: { type: Number, default: 0 },
  },
  { _id: false }
);

const SeoSchema = new Schema(
  {
    title: { type: String, trim: true, default: "" },
    description: { type: String, trim: true, default: "" },
    keywords: { type: [String], default: [] },
    ogImage: { type: String, trim: true, default: "" },
  },
  { _id: false }
);

const SharedProfileSchema = new Schema(
  {
    fullName: { type: String, required: true, trim: true },
    displayName: { type: String, trim: true, default: "" },
    headline: { type: String, required: true, trim: true },
    bio: { type: String, trim: true, default: "" },
    photo: { type: MediaRefSchema },
    cover: { type: MediaRefSchema },
    contact: { type: ContactSchema, required: true },
    socialLinks: { type: [SocialLinkSchema], default: [] },
    skills: { type: [SkillSchema], default: [] },
    languages: { type: [LanguageSchema], default: [] },
    seo: { type: SeoSchema, default: () => ({}) },
  },
  { _id: false }
);

const ProfileVisibilitySchema = new Schema(
  {
    public: { type: Boolean, default: true },
    searchIndexed: { type: Boolean, default: true },
    templateAccess: { type: [String], default: [] },
  },
  { _id: false }
);

const UnifiedProfileSchema = new Schema(
  {
    userId: { type: String, required: true, index: true },
    username: { type: String, required: true, unique: true, lowercase: true, trim: true },
    schemaVersion: { type: String, required: true, default: "2.0" },
    shared: { type: SharedProfileSchema, required: true },
    domain: {
      type: String,
      required: true,
      enum: ["student", "professional", "freelancer", "creator", "business"],
      index: true,
    },
    domainProfile: {
      type: Schema.Types.Mixed,
      required: true,
      default: {},
    },
    profileVisibility: {
      type: ProfileVisibilitySchema,
      default: () => ({ public: true, searchIndexed: true, templateAccess: [] }),
    },
    completenessScore: { type: Number, min: 0, max: 100, default: 0 },
  },
  {
    timestamps: true,
    toJSON: {
      transform: function (_doc, ret: Record<string, any>) {
        ret.id = ret._id?.toString();
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  }
);

UnifiedProfileSchema.index({ domain: 1, "profileVisibility.public": 1 });

export const UnifiedProfile: Model<IUnifiedProfileDocument> =
  models.UnifiedProfile || model<IUnifiedProfileDocument>("UnifiedProfile", UnifiedProfileSchema);

export default UnifiedProfile;

