import { validateJwtConfiguration } from "./lib/jwt-config";

export function register() {
  if (process.env.NODE_ENV === "production") {
    validateJwtConfiguration();
  }
}
