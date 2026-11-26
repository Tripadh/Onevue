/**
* OneVue Template Adapter Pipeline
* End-to-end orchestration: Profile -> Sanitization -> Domain Adapter -> Compatibility -> Template Adapter -> Contract.
*/

import path from "path";
import fs from "fs";
import { CompleteProfile, TemplateData } from "../profile-architecture/types";
import { sanitizeProfileForPublic } from "../profile-architecture/sanitizer";
import {
  PipelineExecutionOptions,
  PipelineResult,
  TemplateManifest,
  CompatibilityReport,
} from "./types";
import { TemplateCompatibilityResolver } from "./compatibility";
import { AdapterRegistry } from "./registry";
import {
  IncompatibleTemplateError,
  PrivateProfileAccessError,
  InvalidAdapterOutputError,
} from "./errors";
import { resolveCanonicalTemplateDir } from "../template-integrations/resolver";

export class TemplatePipeline {
  /**
   * Executes the full adaptation pipeline from profile to template-compatible contract.
   */
  static execute(options: PipelineExecutionOptions): PipelineResult {
    const context = options.context || "public";
    const templateId = options.templateId;
    const rawProfile = options.profile;

    if (!rawProfile || typeof rawProfile !== "object") {
      throw new Error("Invalid profile provided to TemplatePipeline.");
    }

    // 1. Resolve Template Manifest
    const manifest = options.manifest || loadCanonicalManifest(templateId);
    if (!manifest) {
      const emptyReport: CompatibilityReport = {
        templateId,
        domain: rawProfile.domain || "unknown",
        isCompatible: false,
        score: 0,
        fatalErrors: [
          {
            code: "MANIFEST_NOT_FOUND",
            message: `Manifest for template '${templateId}' could not be located.`,
            severity: "fatal",
          },
        ],
        warnings: [],
        missingRequiredFields: [],
        missingOptionalFields: [],
        unsupportedCapabilities: [],
        evaluatedAt: new Date().toISOString(),
      };
      return {
        success: false,
        templateId,
        context,
        error: `Manifest for template '${templateId}' could not be found.`,
        compatibilityReport: emptyReport,
      };
    }

    // 2. Evaluate Privacy & Security Context
    if (context === "owner-preview") {
      const profileOwnerId = rawProfile.userId;
      if (
        !options.authenticatedUserId ||
        !profileOwnerId ||
        options.authenticatedUserId !== profileOwnerId
      ) {
        throw new PrivateProfileAccessError(
          rawProfile.username || "unknown",
          "Access denied: Owner-preview context requires an authenticated user who owns this profile."
        );
      }
    }

    const isProfilePrivate =
      rawProfile.profileVisibility?.public === false ||
      rawProfile.shared?.visibility?.profileStatus === "private";

    if (context === "public" && isProfilePrivate) {
      const privReport: CompatibilityReport = {
        templateId,
        domain: rawProfile.domain || "student",
        isCompatible: false,
        score: 0,
        fatalErrors: [
          {
            code: "PROFILE_PRIVATE",
            message: "Profile is marked private and cannot be rendered in public context.",
            severity: "fatal",
          },
        ],
        warnings: [],
        missingRequiredFields: [],
        missingOptionalFields: [],
        unsupportedCapabilities: [],
        evaluatedAt: new Date().toISOString(),
      };
      return {
        success: false,
        templateId,
        context,
        error: "Profile is private.",
        compatibilityReport: privReport,
      };
    }

    // In public context, apply strict privacy sanitizer to prevent leakage of private fields or database keys
    const workingProfile = context === "public" ? sanitizeProfileForPublic(rawProfile) : rawProfile;

    // 3. Evaluate Compatibility against profile data capabilities
    const compatibilityReport = TemplateCompatibilityResolver.evaluate(rawProfile, manifest);
    if (!compatibilityReport.isCompatible) {
      return {
        success: false,
        templateId,
        context,
        error: `Template '${templateId}' is incompatible with this profile.`,
        compatibilityReport,
      };
    }

    // 4. Resolve and Execute Template Adapter
    const adapter = AdapterRegistry.resolveAdapter(templateId, manifest);
    const adaptedData = adapter.adapt(workingProfile, {
      context,
      templateManifest: manifest,
      accentColor: options.accentColor,
      themeMode: options.themeMode,
      fontFamily: options.fontFamily,
      visibleSectionIds: options.visibleSectionIds,
      sectionOrder: options.sectionOrder,
    });

    // 5. Verify Output Contract
    const isValidOutput = AdapterRegistry.validateAdapterOutput(adaptedData);
    if (!isValidOutput) {
      throw new InvalidAdapterOutputError(templateId, "Output failed TemplateData contract validation.");
    }

    return {
      success: true,
      templateId,
      context,
      data: adaptedData,
      compatibilityReport,
    };
  }
}

/**
 * Loads a canonical template manifest by template ID.
 */
export function loadCanonicalManifest(templateId: string): TemplateManifest | undefined {
  try {
    const templateDir = resolveCanonicalTemplateDir(templateId);
    const manifestPath = path.join(templateDir, "template.json");
    if (fs.existsSync(manifestPath)) {
      const raw = fs.readFileSync(manifestPath, "utf8");
      return JSON.parse(raw);
    }
  } catch {
    // Attempt canonical location fallback
    const possiblePaths = [
      path.resolve(process.cwd(), "..", "templates", "canonical", templateId, "template.json"),
      path.resolve(process.cwd(), "templates", "canonical", templateId, "template.json"),
      path.resolve(process.cwd(), "..", "..", "templates", "canonical", templateId, "template.json"),
    ];

    for (const p of possiblePaths) {
      if (fs.existsSync(p)) {
        const raw = fs.readFileSync(p, "utf8");
        return JSON.parse(raw);
      }
    }
  }

  return undefined;
}

