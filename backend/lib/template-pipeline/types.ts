/**
 * OneVue Template Adapter Architecture - Core Types & Contracts
 * Connects Phase 3 Profile Data to Canonical Template Library.
 */

import {
  DomainType,
  CompleteProfile,
  SharedProfile,
  TemplateData,
  NormalizedSection,
  NormalizedItem,
  MediaReference,
} from "../profile-architecture/types";

export type PipelineContext = "public" | "owner-preview";

export interface TemplateStylingManifest {
  engine: string;
  scoped?: boolean;
  darkMode?: boolean;
  themeTokens?: Record<string, string>;
}

export interface TemplateCapabilitiesManifest {
  colorCustomization?: boolean;
  typographyCustomization?: boolean;
  sectionOrdering?: boolean;
  sectionToggling?: boolean;
  imageUploads?: {
    avatar?: boolean;
    projectThumbnails?: boolean;
    clientAvatars?: boolean;
    coverPhoto?: boolean;
  };
  animation?: string;
  threeD?: boolean;
}

export interface TemplateLicenseManifest {
  type: string;
  gateStatus: string;
  commercialUsePermitted: boolean;
  attributionRequired: boolean;
  file?: string;
}

export interface TemplateSectionManifest {
  id: string;
  label: string;
  required?: boolean;
  repeatable?: boolean;
  blocks?: string[];
}

export interface TemplateManifest {
  $schema?: string;
  id: string;
  name: string;
  version: string;
  author?: string;
  upstreamRepository?: string;
  previewImage?: string;
  primaryDomain: DomainType | string;
  supportedDomains: Array<DomainType | string>;
  isUniversal: boolean;
  framework: string;
  frameworkVersion?: string;
  renderMode?: string;
  router?: string;
  runtime: "static-html" | "client-spa" | "next-hybrid" | string;
  bundler?: string;
  language?: string;
  styling?: TemplateStylingManifest;
  capabilities?: TemplateCapabilitiesManifest;
  license?: TemplateLicenseManifest;
  requiredProfileFields?: string[];
  optionalProfileFields?: string[];
  sections?: TemplateSectionManifest[];
  editor?: {
    enabled: boolean;
    sections?: TemplateSectionManifest[];
    textSlots?: Array<{ id: string; label: string; dataPath?: string; selector: string; selectorIndex?: number; maxLength: number; required?: boolean }>;
    imageSlots?: Array<{ id: string; label: string; dataPath: string; selector: string; selectorIndex?: number; aspectRatio: number; maxBytes: number; maxZoom?: number }>;
    sectionTargets?: Array<{ id: string; selector: string; selectorIndex?: number }>;
    colorTargets?: string[];
    typography?: {
      fonts?: Array<{ id: string; label: string; family: string }>;
      sizes?: Array<{ id: string; label: string; value: string }>;
      weights?: Array<{ id: string; label: string; value: number }>;
      styles?: Array<{ id: string; label: string; value: "normal" | "italic" }>;
      alignments?: Array<{ id: string; label: string; value: "left" | "center" | "right" }>;
    };
    palettes?: Array<{ id: string; label: string; accentColor: string }>;
  };
}

export interface CompatibilityIssue {
  code: string;
  field?: string;
  capability?: string;
  message: string;
  severity: "fatal" | "warning";
}

export interface CompatibilityReport {
  templateId: string;
  domain: string;
  isCompatible: boolean;
  score: number; // 0 - 100
  fatalErrors: CompatibilityIssue[];
  warnings: CompatibilityIssue[];
  missingRequiredFields: string[];
  missingOptionalFields: string[];
  unsupportedCapabilities: string[];
  evaluatedAt: string;
}

export interface MappingContext {
  context: PipelineContext;
  locale?: string;
  accentColor?: string;
  themeMode?: "light" | "dark" | "system";
}

export interface FieldMappingRule<TSource = any, TTarget = any> {
  sourcePath: string;
  targetPath: string;
  required?: boolean;
  defaultValue?: any;
  transform?: (value: any, context: MappingContext) => any;
}

export interface MediaResolutionOptions {
  context?: PipelineContext;
  defaultAccentColor?: string;
  generateInitialsAvatar?: boolean;
  avatarDimension?: number;
}

export interface ResolvedMedia {
  url: string;
  alt: string;
  width?: number;
  height?: number;
  isFallback: boolean;
  initials?: string;
}

export interface AdapterExecutionOptions {
  context: PipelineContext;
  templateManifest?: TemplateManifest;
  accentColor?: string;
  themeMode?: "light" | "dark" | "system";
  fontFamily?: string;
  visibleSectionIds?: string[];
  sectionOrder?: string[];
}

export interface ITemplateAdapter {
  readonly id: string;
  readonly templateId: string;
  readonly version: string;
  readonly supportedDomains: readonly string[];

  isCompatible(profile: CompleteProfile, manifest?: TemplateManifest): boolean;

  adapt(
    profile: CompleteProfile,
    options: AdapterExecutionOptions
  ): TemplateData;
}

export interface PipelineExecutionOptions {
  profile: CompleteProfile | any;
  templateId: string;
  manifest?: TemplateManifest;
  context?: PipelineContext;
  authenticatedUserId?: string;
  accentColor?: string;
  themeMode?: "light" | "dark" | "system";
  fontFamily?: string;
  visibleSectionIds?: string[];
  sectionOrder?: string[];
}

export interface PipelineResult {
  success: boolean;
  templateId: string;
  context: PipelineContext;
  data?: TemplateData;
  error?: string;
  compatibilityReport: CompatibilityReport;
}

