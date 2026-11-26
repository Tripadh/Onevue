import type { CompleteProfile, TemplateData } from "../../profile-architecture/types";
import type { ITemplateAdapter, AdapterExecutionOptions } from "../../template-pipeline/types";
import { AdapterRegistry, UniversalTemplateAdapter } from "../../template-pipeline/registry";
import { mapTemplateDataToNextJsDirectProfile, type NextJsDirectProfile } from "../nextjs-direct/profile";

export class MyWebsiteAdapter implements ITemplateAdapter {
  readonly id = "adapter-tpl-my-website";
  readonly templateId = "tpl-my-website";
  readonly version = "1.0.0";
  readonly supportedDomains = ["student", "professional"] as const;
  private readonly universal = new UniversalTemplateAdapter(this.templateId);

  isCompatible(profile: CompleteProfile, manifest?: any): boolean {
    return this.universal.isCompatible(profile, manifest);
  }

  adapt(profile: CompleteProfile, options: AdapterExecutionOptions): TemplateData {
    return this.universal.adapt(profile, options);
  }

  mapToMyWebsite(data: TemplateData): NextJsDirectProfile {
    return mapTemplateDataToNextJsDirectProfile(data);
  }
}

export function adaptToMyWebsite(profile: CompleteProfile): NextJsDirectProfile {
  const adapter = new MyWebsiteAdapter();
  const data = adapter.adapt(profile, { context: "owner-preview" });
  return adapter.mapToMyWebsite(data);
}

AdapterRegistry.register(new MyWebsiteAdapter());
