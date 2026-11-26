import * as jwtLib from "jsonwebtoken";
import type { SignOptions, VerifyOptions } from "jsonwebtoken";
import { resolveJwtConfig, isJwtConfigError, JwtConfigError } from "./jwt-config";
export { isJwtConfigError, resolveJwtConfig, resolveJwtSecret, validateJwtConfiguration, JwtConfigError } from "./jwt-config";
export type { JwtConfig } from "./jwt-config";
import connectToDatabase from "./db";
import User from "../models/User";

/* =========================================================================
   OneVue Authentication & Authorization Helper
   ========================================================================= */

const JWT_ALGORITHM = "HS256" as const;

export interface AuthTokenPayload {
  id: string;
  email: string;
  identity?: string;
  surveyCompleted?: boolean;
  sid?: string;
}

export function signJwtToken(payload: AuthTokenPayload, options: SignOptions = {}): string {
  const config = resolveJwtConfig();
  const signer = jwtLib.sign;
  return signer(payload, config.secret, {
    ...options,
    algorithm: JWT_ALGORITHM,
    issuer: config.issuer,
    audience: config.audience,
  });
}

export function verifyJwtToken(token: string, ...unsupported: [string?]): AuthTokenPayload {
  const pkg: any = jwtLib;
  const verifier =
    (pkg && typeof pkg.verify === "function" && pkg.verify) ||
    (pkg && pkg.default && typeof pkg.default.verify === "function" && pkg.default.verify) ||
    (typeof require === "function" && require("jsonwebtoken").verify);

  if (!verifier) {
    throw new Error("JWT verify function not found.");
  }
  if (unsupported.length > 0) throw new JwtConfigError();

  const config = resolveJwtConfig();
  const options: VerifyOptions = {
    algorithms: [JWT_ALGORITHM],
  };
  options.issuer = config.issuer;
  options.audience = config.audience;
  return verifier(token, config.secret, options) as AuthTokenPayload;
}

export async function verifySessionToken(token: string): Promise<AuthTokenPayload> {
  const decoded = verifyJwtToken(token);
  if (!decoded.sid) throw new Error("Session claim missing");
  await connectToDatabase();
  const { default: AuthSession } = await import("../models/AuthSession");
  const session = await AuthSession.findOne({ sessionId: decoded.sid, userId: decoded.id, revokedAt: null });
  if (!session || session.expiresAt <= new Date()) throw new Error("Session revoked");
  return decoded;
}

export interface AuthSuccess {
  user: any;
}

export interface AuthFailure {
  error: string;
  status: number;
}

export type AuthResult = AuthSuccess | AuthFailure;

export async function verifyAuth(req: Request): Promise<AuthResult> {
  const authHeader = req.headers.get("authorization");
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return {
      error: "Authentication required. Please provide a valid Bearer token.",
      status: 401,
    };
  }

  const token = authHeader.split(" ")[1];
  try {
    resolveJwtConfig();
  } catch (error) {
    if (isJwtConfigError(error)) {
      return { error: "Server authentication is not configured.", status: 500 };
    }
    return { error: "Server authentication is not configured.", status: 500 };
  }

  let decoded: AuthTokenPayload;
  try {
    decoded = await verifySessionToken(token);
  } catch {
    return { error: "Invalid or expired session token.", status: 401 };
  }

  await connectToDatabase();
  const UserModel = (User as any).default || User;
  const user = await UserModel.findById(decoded.id);
  if (!user) {
    return { error: "Authenticated user no longer exists.", status: 401 };
  }

  if (user.status === "blocked") {
    return { error: "Account has been blocked.", status: 403 };
  }
  if (user.status === "suspended") {
    return { error: "Account has been suspended.", status: 403 };
  }
  if (user.status === "deleted") {
    return { error: "Account has been deleted.", status: 401 };
  }

  return { user };
}

export async function verifyAdminAuth(req: Request): Promise<AuthResult> {
  const authResult = await verifyAuth(req);
  if ("error" in authResult) {
    return authResult;
  }

  if (authResult.user?.role !== "admin") {
    return {
      error: "Forbidden: Administrative access required.",
      status: 403,
    };
  }

  return authResult;
}
