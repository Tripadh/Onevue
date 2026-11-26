import type { CompleteProfile, TemplateData } from "../../profile-architecture/types";
import type { ITemplateAdapter, AdapterExecutionOptions } from "../../template-pipeline/types";
import { AdapterRegistry, UniversalTemplateAdapter } from "../../template-pipeline/registry";
import { mapTemplateDataToNextJsDirectProfile, type NextJsDirectProfile } from "../nextjs-direct/profile";

export class MagicUiCoreAdapter implements ITemplateAdapter {
  readonly id = "adapter-tpl-magicui-core";
  readonly templateId = "tpl-magicui-core";
  readonly version = "1.0.0";
  readonly supportedDomains = ["creator", "business", "student", "professional", "freelancer"] as const;
  private readonly universal = new UniversalTemplateAdapter(this.templateId);

  isCompatible(profile: CompleteProfile, manifest?: any): boolean {
    return this.universal.isCompatible(profile, manifest);
  }

  adapt(profile: CompleteProfile, options: AdapterExecutionOptions): TemplateData {
    return this.universal.adapt(profile, options);
  }

  mapToMagicUiCore(data: TemplateData): NextJsDirectProfile {
    return mapTemplateDataToNextJsDirectProfile(data);
  }
}

export function adaptToMagicUiCore(profile: CompleteProfile): NextJsDirectProfile {
  const adapter = new MagicUiCoreAdapter();
  const data = adapter.adapt(profile, { context: "owner-preview" });
  return adapter.mapToMagicUiCore(data);
}

AdapterRegistry.register(new MagicUiCoreAdapter());
