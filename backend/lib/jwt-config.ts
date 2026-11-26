export class JwtConfigError extends Error {
  constructor() {
    super("JWT secret is not configured.");
    this.name = "JwtConfigError";
  }
}

const DEFAULT_JWT_ISSUER = "onevue-api";
const DEFAULT_JWT_AUDIENCE = "onevue-client";

export interface JwtConfig {
  secret: string;
  issuer: string;
  audience: string;
}

export function isJwtConfigError(error: unknown): boolean {
  return error instanceof JwtConfigError || (error instanceof Error && error.name === "JwtConfigError");
}

export function resolveJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (typeof secret === "string" && secret.length >= 32 && secret !== ["fallback", "secret"].join("_") && !/^(.)\1+$/.test(secret)) {
    return secret;
  }
  throw new JwtConfigError();
}

export function resolveJwtConfig(): JwtConfig {
  const secret = resolveJwtSecret();
  const issuer = process.env.JWT_ISSUER || DEFAULT_JWT_ISSUER;
  const audience = process.env.JWT_AUDIENCE || DEFAULT_JWT_AUDIENCE;
  if (!issuer || !audience) throw new JwtConfigError();
  return { secret, issuer, audience };
}

export function validateJwtConfiguration(): void {
  resolveJwtConfig();
}
