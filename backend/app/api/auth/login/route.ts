import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { applyCorsHeaders, preflightResponse } from "../../../../lib/cors";
import connectToDatabase from "../../../../lib/db";
import { createSession, issueSessionCookie } from "../../../../lib/session";
import User, { IdentityType } from "../../../../models/User";
import { logSecurityEvent } from "../../../../lib/security-logger";

function json(req: Request, body: unknown, init: { status: number }) {
  return applyCorsHeaders(
    NextResponse.json(body, init),
    req.headers.get("origin")
  );
}

export function OPTIONS(req: Request) {
  return preflightResponse(req.headers.get("origin"));
}

export async function POST(req: Request) {
  try {
    const { email, password } = await req.json();

    if (!email || !password) {
      return json(req,
        { message: "Please provide both email and password" },
        { status: 400 }
      );
    }

    await connectToDatabase();

    const user = await User.findOne({ email }).select("+password");

    if (!user) {
      await logSecurityEvent({
        eventType: "USER_LOGIN_FAILED_NOT_FOUND",
        category: "AUTHENTICATION",
        actorType: "USER",
        actor: { email, role: "unknown" },
        severity: "warning",
        status: "FAILURE",
        req,
        actionSummary: `Public login failed: account not found for ${email}`,
      });
      return json(req,
        { message: "Invalid email or password" },
        { status: 401 }
      );
    }

    const isMatch = typeof user.password === "string" && await bcrypt.compare(password, user.password);

    if (!isMatch) {
      await logSecurityEvent({
        eventType: "USER_LOGIN_FAILED_PASSWORD",
        category: "AUTHENTICATION",
        actorType: "USER",
        actor: { userId: String(user._id), email: user.email, role: user.role || "user" },
        severity: "warning",
        status: "FAILURE",
        req,
        actionSummary: `Public login failed: incorrect password for ${user.email}`,
      });
      return json(req,
        { message: "Invalid email or password" },
        { status: 401 }
      );
    }

    // Strict separation: Administrative accounts are strictly blocked from public login
    if (user.role === "super_admin" || user.role === "admin" || user.email === "onevue@gmail.com") {
      await logSecurityEvent({
        eventType: "ADMIN_LOGIN_REJECTED_ON_USER_PORTAL",
        category: "AUTHORIZATION",
        actorType: "ADMIN",
        actor: { userId: String(user._id), email: user.email, role: user.role },
        severity: "warning",
        status: "FAILURE",
        req,
        actionSummary: `Administrative account ${user.email} attempted login via public portal; rejected`,
      });
      return json(req,
        { message: "Administrative accounts cannot log in through the public user portal. Please navigate to the secure /admin/login gateway." },
        { status: 403 }
      );
    }

    // Disciplinary status enforcement
    if (user.status === "blocked") {
      await logSecurityEvent({
        eventType: "USER_LOGIN_BLOCKED_STATUS",
        category: "AUTHORIZATION",
        actorType: "USER",
        actor: { userId: String(user._id), email: user.email, role: user.role || "user" },
        severity: "warning",
        status: "FAILURE",
        req,
        actionSummary: `Blocked user ${user.email} attempted login`,
      });
      return json(req,
        { message: "Your account has been blocked. Please submit an appeal if you believe this was an error." },
        { status: 403 }
      );
    }
    if (user.status === "suspended") {
      await logSecurityEvent({
        eventType: "USER_LOGIN_SUSPENDED_STATUS",
        category: "AUTHORIZATION",
        actorType: "USER",
        actor: { userId: String(user._id), email: user.email, role: user.role || "user" },
        severity: "warning",
        status: "FAILURE",
        req,
        actionSummary: `Suspended user ${user.email} attempted login`,
      });
      return json(req,
        { message: "Your account has been suspended." },
        { status: 403 }
      );
    }
    if (user.status === "deleted") {
      return json(req,
        { message: "This account has been deleted." },
        { status: 401 }
      );
    }

    const identity: IdentityType | undefined = user.identity;
    const surveyCompleted = !!user.onboarding?.surveyCompleted;

    const ipAddress =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      req.headers.get("x-real-ip") ||
      "127.0.0.1";

    await User.updateOne(
      { _id: user._id },
      {
        $set: {
          lastLoginIp: ipAddress,
          lastLoginAt: new Date(),
        },
      }
    ).catch(() => {});

    const session = await createSession(user, req);

    await logSecurityEvent({
      eventType: "USER_LOGIN_SUCCESS",
      category: "AUTHENTICATION",
      actorType: "USER",
      actor: {
        userId: String(user._id),
        email: user.email,
        role: user.role || "user",
        ipAddress,
      },
      severity: "info",
      status: "SUCCESS",
      req,
      actionSummary: `User ${user.email} authenticated successfully via password`,
      metadata: { identity, surveyCompleted },
    });

    const response = json(req,
      {
        message: "Login successful",
        token: session.accessToken,
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          identity,
          onboarding: user.onboarding || { surveyCompleted: false },
        },
      },
      { status: 200 }
    );
    issueSessionCookie(response, session.refreshToken, session.csrfToken);
    return response;

  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Internal server error";
    return json(req,
      { message },
      { status: 500 }
    );
  }
}
