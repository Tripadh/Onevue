import { Schema, model, models } from "mongoose";
import { customLayoutField, limitedArray, stableId, text, userIdField } from "./domain/fragments";

const SocialLinkSchema = new Schema({
  id: stableId,
  provider: { type: String, enum: ["instagram", "discord", "github", "x", "youtube", "twitch", "spotify", "linkedin", "custom"], required: true },
  label: text(60),
  url: text(500, true),
  icon: { type: String, enum: ["default", "custom"], default: "default" },
  order: { type: Number, min: 0, max: 1000, default: 0 },
  visible: { type: Boolean, default: true },
}, { _id: true });

const TextItemSchema = new Schema({
  id: stableId,
  title: text(120, true),
  category: text(40),
  description: text(500),
  visibility: { type: String, enum: ["public", "private"], default: "public" },
  order: { type: Number, min: 0, max: 1000, default: 0 },
}, { _id: true });

const QuoteSchema = new Schema({
  id: stableId,
  text: text(600, true),
  author: text(120),
  visibility: { type: String, enum: ["public", "private"], default: "public" },
  order: { type: Number, min: 0, max: 1000, default: 0 },
}, { _id: true });

const CardSchema = new Schema({
  id: stableId,
  type: { type: String, enum: ["text", "image", "link", "highlight"], default: "text" },
  title: text(120, true),
  description: text(2000),
  assetId: text(32),
  url: text(500),
  visibility: { type: String, enum: ["public", "private"], default: "public" },
  order: { type: Number, min: 0, max: 1000, default: 0 },
}, { _id: true });

const MediaSchema = new Schema({
  id: stableId,
  type: { type: String, enum: ["image", "youtube", "spotify"], required: true },
  assetId: text(32),
  providerId: text(120),
  caption: text(250),
  visibility: { type: String, enum: ["public", "private"], default: "public" },
  order: { type: Number, min: 0, max: 1000, default: 0 },
}, { _id: true });

const PersonalProfileSchema = new Schema({
  userId: userIdField,
  displayName: text(100),
  bio: text(1000),
  location: text(100),
  status: text(80),
  statusMessage: text(160),
  avatarAssetId: text(32),
  bannerAssetId: text(32),
  socialLinks: limitedArray(SocialLinkSchema, 40),
  interests: limitedArray(TextItemSchema, 40),
  hobbies: limitedArray(TextItemSchema, 40),
  favorites: limitedArray(TextItemSchema, 60),
  quotes: limitedArray(QuoteSchema, 30),
  cards: limitedArray(CardSchema, 40),
  media: limitedArray(MediaSchema, 40),
  customLayout: customLayoutField,
}, { timestamps: true, strict: true });

PersonalProfileSchema.index({ userId: 1 }, { unique: true });
if (models.PersonalProfile) delete (models as Record<string, unknown>).PersonalProfile;
const PersonalProfile = models.PersonalProfile || model("PersonalProfile", PersonalProfileSchema);
export default PersonalProfile;
