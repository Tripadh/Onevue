import type { CompleteProfile, TemplateData } from "../../profile-architecture/types";
import type { ITemplateAdapter, AdapterExecutionOptions } from "../../template-pipeline/types";
import { AdapterRegistry, UniversalTemplateAdapter } from "../../template-pipeline/registry";
import { mapTemplateDataToNextJsDirectProfile, type NextJsDirectProfile } from "../nextjs-direct/profile";

export class LrcPortfolioAdapter implements ITemplateAdapter {
  readonly id = "adapter-tpl-lrc-portfolio";
  readonly templateId = "tpl-lrc-portfolio";
  readonly version = "1.0.0";
  readonly supportedDomains = ["student", "professional", "freelancer", "creator", "business"] as const;
  private readonly universal = new UniversalTemplateAdapter(this.templateId);

  isCompatible(profile: CompleteProfile, manifest?: any): boolean {
    return this.universal.isCompatible(profile, manifest);
  }

  adapt(profile: CompleteProfile, options: AdapterExecutionOptions): TemplateData {
    return this.universal.adapt(profile, options);
  }

  mapToLrcPortfolio(data: TemplateData): NextJsDirectProfile {
    return mapTemplateDataToNextJsDirectProfile(data);
  }
}

export function adaptToLrcPortfolio(profile: CompleteProfile): NextJsDirectProfile {
  const adapter = new LrcPortfolioAdapter();
  const data = adapter.adapt(profile, { context: "owner-preview" });
  return adapter.mapToLrcPortfolio(data);
}

AdapterRegistry.register(new LrcPortfolioAdapter());
