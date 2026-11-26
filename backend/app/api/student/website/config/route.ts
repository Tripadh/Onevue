import { NextResponse } from "next/server";
import { preflightResponse } from "../../../../../lib/cors";
import connectToDatabase from "../../../../../lib/db";
import { verifyAuth } from "../../../../../lib/auth";
import UserWebsiteConfig from "../../../../../models/UserWebsiteConfig";
import type { IWebsiteCustomization } from "../../../../../models/UserWebsiteConfig";
import PublishedProfileRevision from "../../../../../models/PublishedProfileRevision";
import { getTemplate, presentationForTemplate } from "../../../../../lib/templates/registry";
import { validateEligibleTemplateSelection } from "../../../../../lib/template-registry-extension";
import { PUBLIC_PROFILE_SCHEMA_VERSION } from "../../../../../lib/public-profile-dto";

export function OPTIONS(req: Request) {
  return preflightResponse(req.headers.get("origin"));
}

/* =========================================================================
   GET /api/student/website/config
   ========================================================================= */

export async function GET(req: Request) {
  try {
    const auth = await verifyAuth(req);
    if ("error" in auth) {
      return NextResponse.json({ message: auth.error }, { status: auth.status });
    }

    await connectToDatabase();
    const config = await UserWebsiteConfig.findOne({ userId: auth.user._id });

    if (!config) {
      return NextResponse.json(
        {
          success: true,
          config: null,
          message: "No website configuration found for this user.",
        },
        { status: 200 }
      );
    }

    let activeRevisionNumber: number | null = null;
    if (config.activeRevisionId) {
      const activeRev = await PublishedProfileRevision.findById(config.activeRevisionId).select(
        "revisionNumber publishedAt"
      );
      if (activeRev) {
        activeRevisionNumber = activeRev.revisionNumber;
      }
    }

    return NextResponse.json(
      {
        success: true,
        config: {
          username: config.username,
          selectedTemplateId: config.selectedTemplateId || "magicui-portfolio",
          selectedTemplateVersion: config.selectedTemplateVersion,
          customization: config.customization,
          status: config.status,
          activeRevisionId: config.activeRevisionId,
          activeRevisionNumber,
          publishedAt: config.publishedAt,
          createdAt: config.createdAt,
          updatedAt: config.updatedAt,
        },
      },
      { status: 200 }
    );
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Internal server error";
    return NextResponse.json({ message }, { status: 500 });
  }
}

/* =========================================================================
   PUT /api/student/website/config
   ========================================================================= */

const USERNAME_REGEX = /^[a-z0-9][a-z0-9._-]{1,28}[a-z0-9]$/;

export async function PUT(req: Request) {
  try {
    const auth = await verifyAuth(req);
    if ("error" in auth) {
      return NextResponse.json({ message: auth.error }, { status: auth.status });
    }

    let body: Record<string, any>;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ message: "Malformed JSON payload in request body." }, { status: 400 });
    }

    if (typeof body !== "object" || body === null || Array.isArray(body)) {
      return NextResponse.json({ message: "Request body must be an object." }, { status: 400 });
    }

    // Reject client-supplied ownership overrides
    if (body.userId !== undefined && String(body.userId) !== String(auth.user._id)) {
      return NextResponse.json(
        { message: "Unauthorized attempt to modify website ownership." },
        { status: 403 }
      );
    }

    // Direct revision activation or status tampering via config PUT is forbidden
    if (body.activeRevisionId !== undefined) {
      return NextResponse.json(
        { message: "Direct mutation of activeRevisionId is forbidden. Use the publish or rollback endpoints." },
        { status: 400 }
      );
    }
    if (body.status === "published") {
      return NextResponse.json(
        { message: "Status cannot be set to 'published' via config update. An explicit publication request is required." },
        { status: 400 }
      );
    }

    if (
      body.selectedTemplateId !== undefined &&
      (typeof body.selectedTemplateId !== "string" || !body.selectedTemplateId.trim())
    ) {
      return NextResponse.json(
        { message: "Template ID is required.", code: "TEMPLATE_ID_REQUIRED" },
        { status: 400 }
      );
    }
    if (
      body.selectedTemplateVersion !== undefined &&
      (typeof body.selectedTemplateVersion !== "string" || !body.selectedTemplateVersion.trim())
    ) {
      return NextResponse.json(
        { message: "Template version is required.", code: "VERSION_REQUIRED" },
        { status: 400 }
      );
    }

    if (body.customization !== undefined) {
      if (typeof body.customization !== "object" || body.customization === null || Array.isArray(body.customization)) {
        return NextResponse.json({ message: "Customization must be an object." }, { status: 400 });
      }
    }

    await connectToDatabase();

    // Validate and check Username Uniqueness
    let normalizedUsername: string | undefined = undefined;
    if (body.username !== undefined) {
      normalizedUsername = String(body.username).toLowerCase().trim();
      if (!USERNAME_REGEX.test(normalizedUsername)) {
        return NextResponse.json(
          {
            message:
              "Invalid username format. Must be 3-30 lowercase characters, start and end with an alphanumeric character, and contain only letters, numbers, periods, hyphens, or underscores.",
          },
          { status: 400 }
        );
      }

      const existingClaim = await UserWebsiteConfig.findOne({
        username: normalizedUsername,
        userId: { $ne: auth.user._id },
      });
      if (existingClaim) {
        return NextResponse.json(
          { message: `Username '${normalizedUsername}' is already claimed by another user.` },
          { status: 409 }
        );
      }
    }

    let config = await UserWebsiteConfig.findOne({ userId: auth.user._id });
    const hasTemplateSelection =
      body.selectedTemplateId !== undefined || body.selectedTemplateVersion !== undefined;
    const currentTemplateId = String(config?.selectedTemplateId || "magicui-portfolio");
    const templateId =
      body.selectedTemplateId !== undefined
        ? body.selectedTemplateId.trim()
        : currentTemplateId;
    const switchingTemplate =
      body.selectedTemplateId !== undefined && templateId !== currentTemplateId;
    const requestedTemplateVersion =
      body.selectedTemplateVersion !== undefined
        ? body.selectedTemplateVersion.trim()
        : !config || switchingTemplate
          ? "latest"
          : String(config.selectedTemplateVersion || "latest");

    let templateValidation:
      | Awaited<ReturnType<typeof validateEligibleTemplateSelection>>
      | undefined;
    if (!config || hasTemplateSelection) {
      templateValidation = await validateEligibleTemplateSelection(
        templateId,
        requestedTemplateVersion,
        PUBLIC_PROFILE_SCHEMA_VERSION
      );
      if (!templateValidation.valid) {
        return NextResponse.json(
          {
            message: templateValidation.error,
            code: templateValidation.code,
          },
          { status: 400 }
        );
      }
    }
    const templateVersion =
      templateValidation?.resolvedVersion || requestedTemplateVersion;

    let presentation: ReturnType<typeof presentationForTemplate> | null = null;
    if (body.customization !== undefined || !config) {
      const current =
        config?.customization && typeof (config.customization as { toObject?: () => object }).toObject === "function"
          ? (config.customization as { toObject: () => object }).toObject()
          : config?.customization || {};
      try {
        if (getTemplate(templateId)) {
          presentation = presentationForTemplate(
            templateId,
            { ...current, ...body.customization },
            auth.user.identity
          );
        } else {
          if (!templateValidation) {
            templateValidation = await validateEligibleTemplateSelection(
              templateId,
              templateVersion,
              PUBLIC_PROFILE_SCHEMA_VERSION
            );
          }
          if (!templateValidation.valid || !templateValidation.release) {
            return NextResponse.json(
              {
                message: templateValidation.error || "The selected template release is unavailable.",
                code: templateValidation.code || "TEMPLATE_UNKNOWN",
              },
              { status: 400 }
            );
          }

          const options = templateValidation.release.customizationOptions || {};
          const supportedSections = templateValidation.release.supportedSections || [];
          const requested = body.customization || {};
          const merged = { ...current, ...requested };
          if (
            requested.accentColor !== undefined &&
            (!options.supportsAccentColor ||
              !/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(String(requested.accentColor).trim()))
          ) {
            throw new Error("This template does not support the requested accent color.");
          }
          if (
            requested.themeMode !== undefined &&
            !options.allowedThemeModes?.includes(requested.themeMode)
          ) {
            throw new Error("This template does not support the requested theme.");
          }
          if (requested.visibleSections !== undefined) {
            if (
              !Array.isArray(requested.visibleSections) ||
              requested.visibleSections.some((section: unknown) =>
                typeof section !== "string" || !supportedSections.includes(section)
              )
            ) {
              throw new Error("Unsupported section visibility for this template.");
            }
          }
          if (merged.accentColor === undefined && options.supportsAccentColor) {
            merged.accentColor = options.defaultAccentColor;
          }
          if (merged.themeMode === undefined) {
            merged.themeMode = options.defaultThemeMode;
          }
          if (merged.visibleSections === undefined) {
            merged.visibleSections = supportedSections;
          }
          presentation = merged;
        }
      } catch (error: unknown) {
        const message = error instanceof Error ? error.message : "Invalid appearance settings.";
        return NextResponse.json({ message }, { status: 400 });
      }
    }

    if (presentation) {
      const savedEditorOverrides = switchingTemplate
        ? {}
        : (config?.customization as IWebsiteCustomization | undefined)?.editorOverrides;
      if (savedEditorOverrides !== undefined || switchingTemplate) {
        (presentation as IWebsiteCustomization).editorOverrides = savedEditorOverrides || {};
      }
    }

    if (!config) {
      if (!normalizedUsername) {
        return NextResponse.json(
          { message: "A valid username is required to initialize website configuration." },
          { status: 400 }
        );
      }

      config = new UserWebsiteConfig({
        userId: auth.user._id,
        username: normalizedUsername,
        selectedTemplateId: templateId,
        selectedTemplateVersion: templateVersion,
        customization: presentation || undefined,
        status: "draft",
      });
    } else {
      if (normalizedUsername) config.username = normalizedUsername;
      if (hasTemplateSelection) {
        config.selectedTemplateId = templateId;
        config.selectedTemplateVersion = templateVersion;
      }
      if (presentation) {
        config.customization = presentation;
        if (typeof config.markModified === "function") {
          config.markModified("customization");
        }
      }
      if (body.status === "draft" || body.status === "suspended") {
        config.status = body.status;
      }
    }

    await config.save();

    return NextResponse.json(
      {
        success: true,
        message: "Website configuration saved successfully.",
        config: {
          username: config.username,
          selectedTemplateId: config.selectedTemplateId,
          selectedTemplateVersion: config.selectedTemplateVersion,
          customization: config.customization,
          status: config.status,
          activeRevisionId: config.activeRevisionId,
          publishedAt: config.publishedAt,
          updatedAt: config.updatedAt,
        },
      },
      { status: 200 }
    );
  } catch (error: any) {
    if (error && error.code === 11000) {
      return NextResponse.json(
        { message: "Username conflict: That username is already claimed by another user." },
        { status: 409 }
      );
    }
    const message = error instanceof Error ? error.message : "Internal server error";
    return NextResponse.json({ message }, { status: 500 });
  }
}
