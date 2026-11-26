/**
 * OneVue Adapter Registry
 * Central dispatch, registration, and contract validation system for template adapters.
 */

import { CompleteProfile, TemplateData } from "../profile-architecture/types";
import { UniversalProfileAdapter } from "../profile-architecture/adapters";
import { sanitizeProfileForPublic } from "../profile-architecture/sanitizer";
import {
  ITemplateAdapter,
  AdapterExecutionOptions,
  TemplateManifest,
} from "./types";
import { CANONICAL_DOMAINS, normalizeDomain } from "./compatibility";
import { MediaResolver } from "./media-resolver";
import { isValidStableRecordId } from "../profile-architecture/repeatable";

export class AdapterRegistry {
  private static adapters: Map<string, ITemplateAdapter> = new Map();

  /**
   * Registers a specialized template adapter.
   */
  static register(adapter: ITemplateAdapter): void {
    if (!adapter || !adapter.templateId) {
      throw new Error("Invalid adapter: templateId is required.");
    }
    this.adapters.set(adapter.templateId, adapter);
  }

  /**
   * Unregisters a template adapter by template ID.
   */
  static unregister(templateId: string): boolean {
    return this.adapters.delete(templateId);
  }

  /**
   * Returns a registered adapter for the given template ID.
   */
  static get(templateId: string): ITemplateAdapter | undefined {
    return this.adapters.get(templateId);
  }

  /**
   * Checks whether a specialized adapter is registered.
   */
  static has(templateId: string): boolean {
    return this.adapters.has(templateId);
  }

  /**
   * Clears all registered specialized adapters (primarily for testing).
   */
  static clear(): void {
    this.adapters.clear();
  }

  /**
   * Resolves the appropriate adapter for a template, defaulting to the UniversalTemplateAdapter.
   */
  static resolveAdapter(templateId: string, manifest?: TemplateManifest): ITemplateAdapter {
    if (this.adapters.has(templateId)) {
      return this.adapters.get(templateId)!;
    }
    return new UniversalTemplateAdapter(templateId, manifest);
  }

  /**
   * Validates that adapted data strictly adheres to the TemplateData normalized contract.
   */
  static validateAdapterOutput(data: any): boolean {
    if (!data || typeof data !== "object") return false;
    if (data.version !== "2.0") return false;
    if (!data.identity || typeof data.identity !== "object") return false;
    if (!data.identity.fullName || typeof data.identity.fullName !== "string") return false;
    if (!data.identity.headline || typeof data.identity.headline !== "string") return false;
    if (!Array.isArray(data.sections)) return false;

    // Validate that every repeatable item retains a valid stable record ID
    for (const section of data.sections) {
      if (!section.id || !section.type || !Array.isArray(section.items)) return false;
      for (const item of section.items) {
        if (!item.id || !isValidStableRecordId(item.id)) return false;
      }
    }

    return true;
  }
}

/**
 * Universal Template Adapter
 * Reusable adapter that connects any domain profile to any compatible template.
 */
export class UniversalTemplateAdapter implements ITemplateAdapter {
  readonly id: string;
  readonly templateId: string;
  readonly version = "2.0.0";
  readonly supportedDomains = CANONICAL_DOMAINS;

  constructor(templateId: string, private manifest?: TemplateManifest) {
    this.templateId = templateId;
    this.id = `universal-adapter-${templateId}`;
  }

  isCompatible(profile: CompleteProfile, manifest?: TemplateManifest): boolean {
    const targetManifest = manifest || this.manifest;
    if (!targetManifest) return true;
    const domain = normalizeDomain(profile.domain);
    const supported = (targetManifest.supportedDomains || []).map(normalizeDomain);
    return targetManifest.isUniversal || supported.includes(domain);
  }

  adapt(profile: CompleteProfile, options: AdapterExecutionOptions): TemplateData {
    // 1. Enforce Privacy Context
    let baseProfile = profile;
    if (options.context === "public") {
      baseProfile = sanitizeProfileForPublic(profile);
    }

    // 2. Delegate Domain Normalization to Phase 3 Domain Adapters
    const rawTemplateData = UniversalProfileAdapter.adapt(baseProfile, {
      context: options.context,
      templateId: this.templateId,
      accentColor: options.accentColor,
      themeMode: options.themeMode,
      fontFamily: options.fontFamily,
      visibleSectionIds: options.visibleSectionIds,
      sectionOrder: options.sectionOrder,
    });

    // 3. Resolve Media with Deterministic Fallbacks
    const resolvedAvatar = MediaResolver.resolveAvatar(
      baseProfile.shared?.avatar || (baseProfile.shared as any)?.photo || rawTemplateData.identity.avatarUrl,
      rawTemplateData.identity.fullName,
      { defaultAccentColor: options.accentColor, context: options.context }
    );

    const resolvedCover = MediaResolver.resolveCoverPhoto(
      baseProfile.shared?.coverPhoto || (baseProfile.shared as any)?.cover || rawTemplateData.identity.coverPhotoUrl,
      rawTemplateData.identity.fullName,
      { context: options.context }
    );

    // 4. Synthesize Final Normalized Contract
    const finalData: TemplateData = {
      ...rawTemplateData,
      templateId: this.templateId,
      identity: {
        ...rawTemplateData.identity,
        avatarUrl: resolvedAvatar.url,
        coverPhotoUrl: resolvedCover ? resolvedCover.url : undefined,
      },
    };

    return finalData;
  }
}

