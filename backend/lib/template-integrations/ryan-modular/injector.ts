/**
 * OneVue Phase 5 - Ryan Modular (tpl-ryan-modular) Config Injector & Isolated Staging Builder
 * Safely generates isolated React+Vite+Swiper production builds with dynamic modular JSON data without mutating canonical sources.
 */

import path from "path";
import fs from "fs";
import { exec } from "child_process";
import { promisify } from "util";
import { RyanModularPayload } from "./types";
import { resolveCanonicalTemplateDir } from "../resolver";

const execAsync = promisify(exec);

export interface RyanStagingBuildResult {
  success: boolean;
  stagingDir: string;
  htmlPath: string;
  htmlContent: string;
  durationMs: number;
  stdout: string;
  payload: RyanModularPayload;
}

export class RyanModularInjector {
  /** Native JSON files written by the Phase 5 adapter; undefined sections stay absent. */
  static runtimeFiles(payload: RyanModularPayload): Record<string, unknown> {
    const files: Record<string, unknown> = {
      "data/profile.json": payload.profile,
      "data/sections.json": payload.sections,
      "data/sections/cover.json": payload.coverSection,
      "data/sections/contact.json": payload.contactSection,
    };
    for (const [name, value] of [["education", payload.educationSection], ["experience", payload.experienceSection], ["portfolio", payload.portfolioSection], ["skills", payload.skillsSection]] as const) {
      if (value) files[`data/sections/${name}.json`] = value;
    }
    return files;
  }

  /** Writes the Phase 5 native payload into an already isolated source tree. */
  static injectPayload(stagingDir: string, payload: RyanModularPayload): void {
    const dataDir = path.join(path.resolve(stagingDir), "public", "data");
    const sectionsDir = path.join(dataDir, "sections");
    fs.mkdirSync(sectionsDir, { recursive: true });
    for (const name of ["education.json", "experience.json", "portfolio.json", "skills.json"]) {
      fs.rmSync(path.join(sectionsDir, name), { force: true });
    }
    for (const [relativePath, value] of Object.entries(this.runtimeFiles(payload))) {
      const target = path.join(path.resolve(stagingDir), "public", relativePath);
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.writeFileSync(target, JSON.stringify(value, null, 2), "utf8");
    }
  }

  /**
   * Stages the canonical template into an isolated directory, writes modular JSON files,
   * and executes a native Vite production build.
   */
  static async stageAndBuild(options: {
    payload: RyanModularPayload;
    stagingDir: string;
    canonicalDir?: string;
  }): Promise<RyanStagingBuildResult> {
    const startTime = Date.now();
    const canonicalDir =
      options.canonicalDir ||
      resolveCanonicalTemplateDir("tpl-ryan-modular");

    if (!fs.existsSync(canonicalDir)) {
      throw new Error(`Canonical template directory not found at: ${canonicalDir}`);
    }

    const stagingDir = path.resolve(options.stagingDir);

    // 1. Stage template into isolated staging directory using robocopy on Windows
    if (!fs.existsSync(stagingDir)) {
      fs.mkdirSync(stagingDir, { recursive: true });
    }

    const excludeDirs = [
      path.join(canonicalDir, "dist"),
      path.join(canonicalDir, ".git"),
      path.join(canonicalDir, ".github"),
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

    // 2. Inject modular JSON files into stagingDir/public/data/
    RyanModularInjector.injectPayload(stagingDir, options.payload);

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

    const htmlPath = path.join(stagingDir, "dist", "index.html");
    if (!fs.existsSync(htmlPath)) {
      throw new Error(`Vite build succeeded but dist/index.html was not created.`);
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

