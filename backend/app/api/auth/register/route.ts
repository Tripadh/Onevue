import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { applyCorsHeaders, preflightResponse } from "../../../../lib/cors";
import connectToDatabase from "../../../../lib/db";
import { createSession, issueSessionCookie } from "../../../../lib/session";
import { ensureStudentProfile } from "../../../../lib/ensure-student-profile";
import PersonalProfile from "../../../../models/PersonalProfile";
import User, { IdentityType } from "../../../../models/User";
import { logSecurityEvent } from "../../../../lib/security-logger";

const VALID_IDENTITIES: IdentityType[] = [
  "student",
  "professional",
  "freelancer",
  "creator",
  "business",
  "personal",
];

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
    const { name, email, password, identity } = await req.json();

    if (!name || !email || !password) {
      return json(req,
        { message: "Please provide all required fields (name, email, password)" },
        { status: 400 }
      );
    }

    let canonicalIdentity: IdentityType | undefined;
    if (identity) {
      const parsed = String(identity).trim().toLowerCase() as IdentityType;
      if (!VALID_IDENTITIES.includes(parsed)) {
        return json(req,
          {
            message: `Invalid identity type. Must be one of: ${VALID_IDENTITIES.join(", ")}`
          },
          { status: 400 }
        );
      }
      canonicalIdentity = parsed;
    }

    await connectToDatabase();

    const existingUser = await User.findOne({ email });


    if (existingUser) {
      await logSecurityEvent({
        eventType: "USER_REGISTRATION_FAILED_DUPLICATE",
        category: "USER_MANAGEMENT",
        actorType: "USER",
        actor: { email, role: "user" },
        severity: "warning",
        status: "FAILURE",
        req,
        actionSummary: `Registration attempt with existing email: ${email}`,
      });
      return json(req,
        { message: "User already exists" },
        { status: 400 }
      );
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const ipAddress =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      req.headers.get("x-real-ip") ||
      "127.0.0.1";

    const newUser = await User.create({
      name,
      email,
      password: hashedPassword,
      identity: canonicalIdentity,
      registrationIp: ipAddress,
      lastLoginIp: ipAddress,
      lastLoginAt: new Date(),
    });

    if (canonicalIdentity === "student") {
      await ensureStudentProfile(newUser);
    } else if (canonicalIdentity === "personal") {
      await PersonalProfile.create({ userId: newUser._id, displayName: name });
    }

    const session = await createSession(newUser, req);

    await logSecurityEvent({
      eventType: "USER_REGISTRATION_SUCCESS",
      category: "USER_MANAGEMENT",
      actorType: "USER",
      actor: {
        userId: String(newUser._id),
        email: newUser.email,
        role: "user",
        ipAddress,
      },
      target: {
        entityType: "User",
        entityId: String(newUser._id),
        label: newUser.email,
      },
      severity: "info",
      status: "SUCCESS",
      req,
      actionSummary: `New user registered successfully: ${newUser.email} (identity: ${canonicalIdentity || "unassigned"})`,
      metadata: { identity: canonicalIdentity },
    });

    const response = json(req,
      {
        message: "User created successfully",
        token: session.accessToken,
        user: {
          id: newUser._id,
          name: newUser.name,
          email: newUser.email,
          identity: newUser.identity,
          onboarding: { surveyCompleted: false, survey: null },
        }
      },
      { status: 201 }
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
