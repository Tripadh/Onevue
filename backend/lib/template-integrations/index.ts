/**
 * OneVue Phase 5 - Template Integrations Library Entrypoint
 * Exposes specialized integration adapters, injectors, and types for canonical templates.
 */

export * from "./devportfolio/types";
export * from "./devportfolio/adapter";
export * from "./devportfolio/injector";

export * from "./mayank-vite/types";
export * from "./mayank-vite/adapter";
export * from "./mayank-vite/injector";

export * from "./ryan-modular/types";
export * from "./ryan-modular/adapter";
export * from "./ryan-modular/injector";

export * from "./nextjs-direct/profile";
export * from "./nextjs-direct/register";
export * from "./minimal-portfolio/adapter";
export * from "./my-website/adapter";
export * from "./portfolio-next/adapter";
export * from "./said-dev/adapter";
export * from "./magicui-core/adapter";
export * from "./yuji-mui/adapter";
export * from "./soumya-particle/adapter";
export * from "./devfolio/adapter";
export * from "./lrc-portfolio/adapter";
export { default as MinimalPortfolioRenderer } from "./minimal-portfolio/MinimalPortfolioRenderer";
export { default as MyWebsiteRenderer } from "./my-website/MyWebsiteRenderer";
export { default as PortfolioNextRenderer } from "./portfolio-next/PortfolioNextRenderer";

export * from "./resolver";
