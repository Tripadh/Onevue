/**
 * OneVue Template Pipeline Errors
 * Structured, typed error hierarchy for template adaptation, compatibility, and rendering.
 */

import { CompatibilityReport } from "./types";

export class PipelineError extends Error {
  readonly code: string;
  readonly templateId?: string;

  constructor(message: string, code = "PIPELINE_ERROR", templateId?: string) {
    super(message);
    this.name = "PipelineError";
    this.code = code;
    this.templateId = templateId;
  }
}

export class IncompatibleTemplateError extends PipelineError {
  readonly report: CompatibilityReport;

  constructor(templateId: string, report: CompatibilityReport) {
    super(
      `Template '${templateId}' is not compatible with this profile. Fatal errors: ${report.fatalErrors.map((e) => e.message).join("; ")}`,
      "INCOMPATIBLE_TEMPLATE",
      templateId
    );
    this.name = "IncompatibleTemplateError";
    this.report = report;
  }
}

export class MissingRequiredFieldError extends PipelineError {
  readonly field: string;

  constructor(field: string, templateId: string) {
    super(
      `Required profile field '${field}' is missing for template '${templateId}'.`,
      "MISSING_REQUIRED_FIELD",
      templateId
    );
    this.name = "MissingRequiredFieldError";
    this.field = field;
  }
}

export class InvalidAdapterOutputError extends PipelineError {
  constructor(templateId: string, details?: string) {
    super(
      `Adapter for template '${templateId}' produced output that violates the TemplateData contract.${details ? ` Details: ${details}` : ""}`,
      "INVALID_ADAPTER_OUTPUT",
      templateId
    );
    this.name = "InvalidAdapterOutputError";
  }
}

export class PrivateProfileAccessError extends PipelineError {
  constructor(username: string, customMessage?: string) {
    super(
      customMessage || `Cannot render private profile for user '${username}' in public context.`,
      "PRIVATE_PROFILE_ACCESS"
    );
    this.name = "PrivateProfileAccessError";
  }
}

