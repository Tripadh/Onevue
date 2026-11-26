import { IdentityType } from "../../models/User";

/**
 * Analytics contract shared by resource discovery, ingestion, aggregation,
 * and identity-specific dashboard composition.
 */
export const ANALYTICS_RESOURCE_TAXONOMY = [
  "portfolio",
  "visiting_card",
  "tracked_link",
] as const;

export type AnalyticsResourceTaxonomy = (typeof ANALYTICS_RESOURCE_TAXONOMY)[number];

export const ANALYTICS_EVENT_TAXONOMY = [
  "page_view",
  "link_click",
  "download",
  "engagement",
  "engagement_time",
] as const;

export type AnalyticsEventTaxonomy = (typeof ANALYTICS_EVENT_TAXONOMY)[number];

export const ANALYTICS_ACTION_TAXONOMY = [
  "link",
  "qr_scan",
  "resume",
  "vcard",
  "png",
  "pdf",
  "contact",
  "website",
  "service_inquiry",
  "collaboration",
  "project",
  "platform",
] as const;

export type AnalyticsActionTaxonomy = (typeof ANALYTICS_ACTION_TAXONOMY)[number];

export interface IdentityAnalyticsKpiContract {
  identity: IdentityType;
  primaryResourceTypes: AnalyticsResourceTaxonomy[];
  conversionActions: AnalyticsActionTaxonomy[];
  labels: {
    audience: string;
    primaryConversion: string;
    presence: string;
  };
}

export const IDENTITY_ANALYTICS_KPI_CONTRACT: Record<IdentityType, IdentityAnalyticsKpiContract> = {
  student: {
    identity: "student",
    primaryResourceTypes: ["portfolio", "visiting_card", "tracked_link"],
    conversionActions: ["resume", "vcard", "contact", "project"],
    labels: { audience: "Academic audience", primaryConversion: "Profile actions", presence: "Academic presence" },
  },
  freelancer: {
    identity: "freelancer",
    primaryResourceTypes: ["portfolio", "visiting_card", "tracked_link"],
    conversionActions: ["service_inquiry", "contact", "project", "vcard"],
    labels: { audience: "Prospective clients", primaryConversion: "Client actions", presence: "Client presence" },
  },
  business: {
    identity: "business",
    primaryResourceTypes: ["portfolio", "visiting_card", "tracked_link"],
    conversionActions: ["contact", "service_inquiry", "website", "vcard"],
    labels: { audience: "Business audience", primaryConversion: "Business actions", presence: "Company presence" },
  },
  professional: {
    identity: "professional",
    primaryResourceTypes: ["portfolio", "visiting_card", "tracked_link"],
    conversionActions: ["resume", "contact", "project", "vcard"],
    labels: { audience: "Professional audience", primaryConversion: "Career actions", presence: "Career presence" },
  },
  creator: {
    identity: "creator",
    primaryResourceTypes: ["portfolio", "visiting_card", "tracked_link"],
    conversionActions: ["platform", "collaboration", "contact", "project"],
    labels: { audience: "Audience and collaborators", primaryConversion: "Creator actions", presence: "Creator presence" },
  },
  personal: {
    identity: "personal",
    primaryResourceTypes: ["portfolio", "visiting_card", "tracked_link"],
    conversionActions: ["link", "contact", "vcard", "website"],
    labels: { audience: "Community", primaryConversion: "Profile actions", presence: "Personal presence" },
  },
};
