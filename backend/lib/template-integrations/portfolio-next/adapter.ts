import type { CompleteProfile, TemplateData } from "../../profile-architecture/types";
import type { ITemplateAdapter, AdapterExecutionOptions } from "../../template-pipeline/types";
import { AdapterRegistry, UniversalTemplateAdapter } from "../../template-pipeline/registry";
import { mapTemplateDataToNextJsDirectProfile, type NextJsDirectProfile } from "../nextjs-direct/profile";

export class PortfolioNextAdapter implements ITemplateAdapter {
  readonly id = "adapter-tpl-portfolio-next";
  readonly templateId = "tpl-portfolio-next";
  readonly version = "1.0.0";
  readonly supportedDomains = ["student", "professional", "freelancer"] as const;
  private readonly universal = new UniversalTemplateAdapter(this.templateId);

  isCompatible(profile: CompleteProfile, manifest?: any): boolean {
    return this.universal.isCompatible(profile, manifest);
  }

  adapt(profile: CompleteProfile, options: AdapterExecutionOptions): TemplateData {
    return this.universal.adapt(profile, options);
  }

  mapToPortfolioNext(data: TemplateData): NextJsDirectProfile {
    return mapTemplateDataToNextJsDirectProfile(data);
  }
}

export function adaptToPortfolioNext(profile: CompleteProfile): NextJsDirectProfile {
  const adapter = new PortfolioNextAdapter();
  const data = adapter.adapt(profile, { context: "owner-preview" });
  return adapter.mapToPortfolioNext(data);
}

AdapterRegistry.register(new PortfolioNextAdapter());
