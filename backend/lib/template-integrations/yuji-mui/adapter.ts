import type { CompleteProfile, TemplateData } from "../../profile-architecture/types";
import type { ITemplateAdapter, AdapterExecutionOptions } from "../../template-pipeline/types";
import { AdapterRegistry, UniversalTemplateAdapter } from "../../template-pipeline/registry";
import { mapTemplateDataToNextJsDirectProfile, type NextJsDirectProfile } from "../nextjs-direct/profile";

export class YujiMuiAdapter implements ITemplateAdapter {
  readonly id = "adapter-tpl-yuji-mui";
  readonly templateId = "tpl-yuji-mui";
  readonly version = "1.0.0";
  readonly supportedDomains = ["professional", "student", "freelancer"] as const;
  private readonly universal = new UniversalTemplateAdapter(this.templateId);

  isCompatible(profile: CompleteProfile, manifest?: any): boolean {
    return this.universal.isCompatible(profile, manifest);
  }

  adapt(profile: CompleteProfile, options: AdapterExecutionOptions): TemplateData {
    return this.universal.adapt(profile, options);
  }

  mapToYujiMui(data: TemplateData): NextJsDirectProfile {
    return mapTemplateDataToNextJsDirectProfile(data);
  }
}

export function adaptToYujiMui(profile: CompleteProfile): NextJsDirectProfile {
  const adapter = new YujiMuiAdapter();
  const data = adapter.adapt(profile, { context: "owner-preview" });
  return adapter.mapToYujiMui(data);
}

AdapterRegistry.register(new YujiMuiAdapter());
