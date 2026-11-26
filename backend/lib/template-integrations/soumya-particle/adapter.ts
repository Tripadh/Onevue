import type { CompleteProfile, TemplateData } from "../../profile-architecture/types";
import type { ITemplateAdapter, AdapterExecutionOptions } from "../../template-pipeline/types";
import { AdapterRegistry, UniversalTemplateAdapter } from "../../template-pipeline/registry";
import { mapTemplateDataToNextJsDirectProfile, type NextJsDirectProfile } from "../nextjs-direct/profile";

export class SoumyaParticleAdapter implements ITemplateAdapter {
  readonly id = "adapter-tpl-soumya-particle";
  readonly templateId = "tpl-soumya-particle";
  readonly version = "1.0.0";
  readonly supportedDomains = ["student", "creator", "professional"] as const;
  private readonly universal = new UniversalTemplateAdapter(this.templateId);

  isCompatible(profile: CompleteProfile, manifest?: any): boolean {
    return this.universal.isCompatible(profile, manifest);
  }

  adapt(profile: CompleteProfile, options: AdapterExecutionOptions): TemplateData {
    return this.universal.adapt(profile, options);
  }

  mapToSoumyaParticle(data: TemplateData): NextJsDirectProfile {
    return mapTemplateDataToNextJsDirectProfile(data);
  }
}

export function adaptToSoumyaParticle(profile: CompleteProfile): NextJsDirectProfile {
  const adapter = new SoumyaParticleAdapter();
  const data = adapter.adapt(profile, { context: "owner-preview" });
  return adapter.mapToSoumyaParticle(data);
}

AdapterRegistry.register(new SoumyaParticleAdapter());
