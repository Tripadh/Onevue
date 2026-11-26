import type { CompleteProfile, TemplateData } from "../../profile-architecture/types";
import type { ITemplateAdapter, AdapterExecutionOptions } from "../../template-pipeline/types";
import { AdapterRegistry, UniversalTemplateAdapter } from "../../template-pipeline/registry";
import { mapTemplateDataToNextJsDirectProfile, type NextJsDirectProfile } from "../nextjs-direct/profile";

export class MinimalPortfolioAdapter implements ITemplateAdapter {
  readonly id = "adapter-tpl-minimal-portfolio";
  readonly templateId = "tpl-minimal-portfolio";
  readonly version = "1.0.0";
  readonly supportedDomains = ["student", "professional", "freelancer"] as const;
  private readonly universal = new UniversalTemplateAdapter(this.templateId);

  isCompatible(profile: CompleteProfile, manifest?: any): boolean {
    return this.universal.isCompatible(profile, manifest);
  }

  adapt(profile: CompleteProfile, options: AdapterExecutionOptions): TemplateData {
    return this.universal.adapt(profile, options);
  }

  mapToMinimalPortfolio(data: TemplateData): NextJsDirectProfile {
    return mapTemplateDataToNextJsDirectProfile(data);
  }
}

export function adaptToMinimalPortfolio(profile: CompleteProfile): NextJsDirectProfile {
  const adapter = new MinimalPortfolioAdapter();
  const data = adapter.adapt(profile, { context: "owner-preview" });
  return adapter.mapToMinimalPortfolio(data);
}

AdapterRegistry.register(new MinimalPortfolioAdapter());
