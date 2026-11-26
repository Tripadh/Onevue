import { AdapterRegistry } from "../../template-pipeline/registry";
import { MinimalPortfolioAdapter } from "../minimal-portfolio/adapter";
import { MyWebsiteAdapter } from "../my-website/adapter";
import { PortfolioNextAdapter } from "../portfolio-next/adapter";
import { SaidDevAdapter } from "../said-dev/adapter";
import { MagicUiCoreAdapter } from "../magicui-core/adapter";
import { YujiMuiAdapter } from "../yuji-mui/adapter";
import { SoumyaParticleAdapter } from "../soumya-particle/adapter";
import { DevfolioAdapter } from "../devfolio/adapter";
import { LrcPortfolioAdapter } from "../lrc-portfolio/adapter";

/** Registers the direct React adapters in the request's shared adapter registry. */
export function registerNextJsDirectAdapters(): void {
  AdapterRegistry.register(new MinimalPortfolioAdapter());
  AdapterRegistry.register(new MyWebsiteAdapter());
  AdapterRegistry.register(new PortfolioNextAdapter());
  AdapterRegistry.register(new SaidDevAdapter());
  AdapterRegistry.register(new MagicUiCoreAdapter());
  AdapterRegistry.register(new YujiMuiAdapter());
  AdapterRegistry.register(new SoumyaParticleAdapter());
  AdapterRegistry.register(new DevfolioAdapter());
  AdapterRegistry.register(new LrcPortfolioAdapter());
}
