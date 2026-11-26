/**
 * OneVue Phase 5 - Mayank Vite (tpl-mayank-vite) Config Injector & Isolated Staging Builder
 * Safely generates isolated React+Vite production builds with dynamic JSON data without mutating canonical sources.
 */

import path from "path";
import fs from "fs";
import { exec } from "child_process";
import { promisify } from "util";
import { MayankVitePayload } from "./types";
import { resolveCanonicalTemplateDir } from "../resolver";

const execAsync = promisify(exec);

export interface MayankStagingBuildResult {
  success: boolean;
  stagingDir: string;
  htmlPath: string;
  htmlContent: string;
  durationMs: number;
  stdout: string;
  payload: MayankVitePayload;
}

export class MayankViteInjector {
  /** Native public JSON files written by the Phase 5 adapter. */
  static runtimeFiles(payload: MayankVitePayload): Record<string, unknown> {
    return {
      "profile/navbar.json": payload.navbar, "profile/routes.json": payload.routes, "profile/home.json": payload.home,
      "profile/social.json": payload.social, "profile/about.json": payload.about, "profile/skills.json": payload.skills,
      "profile/education.json": payload.education, "profile/experiences.json": payload.experiences, "profile/projects.json": payload.projects,
    };
  }

  /** Writes the Phase 5 native payload into an already isolated source tree. */
  static injectPayload(stagingDir: string, payload: MayankVitePayload): void {
    const profileDir = path.join(path.resolve(stagingDir), "public", "profile");
    if (!fs.existsSync(profileDir)) fs.mkdirSync(profileDir, { recursive: true });
    for (const [relativePath, content] of Object.entries(this.runtimeFiles(payload))) {
      fs.writeFileSync(path.join(path.resolve(stagingDir), "public", relativePath), JSON.stringify(content, null, 2), "utf8");
    }
  }

  /**
   * Stages the canonical template into an isolated directory, writes all profile JSONs,
   * and executes a native Vite production build.
   */
  static async stageAndBuild(options: {
    payload: MayankVitePayload;
    stagingDir: string;
    canonicalDir?: string;
  }): Promise<MayankStagingBuildResult> {
    const startTime = Date.now();
    const canonicalDir =
      options.canonicalDir ||
      resolveCanonicalTemplateDir("tpl-mayank-vite");

    if (!fs.existsSync(canonicalDir)) {
      throw new Error(`Canonical template directory not found at: ${canonicalDir}`);
    }

    const stagingDir = path.resolve(options.stagingDir);

    // 1. Stage template into isolated staging directory using robocopy on Windows
    if (!fs.existsSync(stagingDir)) {
      fs.mkdirSync(stagingDir, { recursive: true });
    }

    const excludeDirs = [
      path.join(canonicalDir, "build"),
      path.join(canonicalDir, ".git"),
      path.join(canonicalDir, ".cursor"),
      path.join(canonicalDir, ".vscode"),
    ].map((d) => `"${d}"`).join(" ");

    const robocopyCmd = `robocopy "${canonicalDir}" "${stagingDir}" /E /XD ${excludeDirs} /NFL /NDL /NJH /NJS`;
    try {
      await execAsync(robocopyCmd);
    } catch (err: any) {
      if (typeof err.code === "number" && err.code > 7) {
        throw new Error(`Failed to stage template with robocopy: ${err.message}`);
      }
    }

    // 2. Inject JSON payloads into stagingDir/public/profile/
    MayankViteInjector.injectPayload(stagingDir, options.payload);

    // 3. Execute Native Vite Production Build in Staging Directory
    let stdout = "";
    try {
      const result = await execAsync("npm run build", {
        cwd: stagingDir,
        env: process.env,
        timeout: 90000,
      });
      stdout = result.stdout;
    } catch (err: any) {
      if (err.message && err.message.includes("EPERM")) {
        const retryResult = await execAsync("npm run build", {
          cwd: stagingDir,
          env: process.env,
          timeout: 90000,
        });
        stdout = retryResult.stdout;
      } else {
        throw new Error(`Vite build failed in staging: ${err.message}\n${err.stdout || ""}\n${err.stderr || ""}`);
      }
    }

    const htmlPath = path.join(stagingDir, "build", "index.html");
    if (!fs.existsSync(htmlPath)) {
      throw new Error(`Vite build succeeded but build/index.html was not created.`);
    }

    const htmlContent = fs.readFileSync(htmlPath, "utf8");
    const durationMs = Date.now() - startTime;

    return {
      success: true,
      stagingDir,
      htmlPath,
      htmlContent,
      durationMs,
      stdout,
      payload: options.payload,
    };
  }
}

