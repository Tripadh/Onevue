/**
 * OneVue Canonical Template Path Resolver
 * Shared, robust resolver that finds canonical template directories regardless of
 * whether the process was launched from repository root (D:\company),
 * backend directory (D:\company\Onevue\backend), or any nested directory.
 */

import path from "path";
import fs from "fs";

/**
 * Resolves the absolute directory of a canonical template.
 *
 * @param templateId - The canonical template identifier (e.g. "tpl-devportfolio")
 * @returns The verified absolute path to the canonical template directory.
 * @throws Error if the canonical template directory cannot be found.
 */
export function resolveCanonicalTemplateDir(templateId: string): string {
  if (!templateId || typeof templateId !== "string") {
    throw new Error(`Invalid templateId provided to resolveCanonicalTemplateDir: "${templateId}"`);
  }

  // 1. Check explicit environment override (useful in custom CI or docker environments)
  if (process.env.ONEVUE_TEMPLATES_DIR) {
    const envCandidate = path.resolve(process.env.ONEVUE_TEMPLATES_DIR, "canonical", templateId);
    if (fs.existsSync(envCandidate)) {
      return envCandidate;
    }
    const directEnv = path.resolve(process.env.ONEVUE_TEMPLATES_DIR, templateId);
    if (fs.existsSync(directEnv)) {
      return directEnv;
    }
  }

  // 2. Fast candidate search relative to process.cwd() and __dirname
  const candidateBases: string[] = [
    process.cwd(),
    path.resolve(process.cwd(), ".."),
    path.resolve(process.cwd(), "..", ".."),
    path.resolve(process.cwd(), "..", "..", ".."),
    __dirname,
    path.resolve(__dirname, ".."),
    path.resolve(__dirname, "..", ".."),
    path.resolve(__dirname, "..", "..", ".."),
    path.resolve(__dirname, "..", "..", "..", ".."),
    path.resolve(__dirname, "..", "..", "..", "..", ".."),
  ];

  for (const base of candidateBases) {
    const candidate = path.resolve(base, "templates", "canonical", templateId);
    if (fs.existsSync(candidate)) {
      return candidate;
    }
  }

  // 3. Upward walk from process.cwd() to root
  let curr = path.resolve(process.cwd());
  while (true) {
    const candidate = path.resolve(curr, "templates", "canonical", templateId);
    if (fs.existsSync(candidate)) {
      return candidate;
    }
    const parent = path.dirname(curr);
    if (parent === curr) break;
    curr = parent;
  }

  // 4. Upward walk from __dirname to root
  curr = path.resolve(__dirname);
  while (true) {
    const candidate = path.resolve(curr, "templates", "canonical", templateId);
    if (fs.existsSync(candidate)) {
      return candidate;
    }
    const parent = path.dirname(curr);
    if (parent === curr) break;
    curr = parent;
  }

  throw new Error(
    `Canonical template directory not found for '${templateId}'. ` +
    `Searched relative to process.cwd() ("${process.cwd()}") and __dirname ("${__dirname}"). ` +
    `Expected location: templates/canonical/${templateId}`
  );
}

/**
 * Resolves the root directory containing canonical templates.
 */
export function resolveCanonicalTemplatesRoot(): string {
  if (process.env.ONEVUE_TEMPLATES_DIR && fs.existsSync(process.env.ONEVUE_TEMPLATES_DIR)) {
    const can = path.resolve(process.env.ONEVUE_TEMPLATES_DIR, "canonical");
    if (fs.existsSync(can)) return can;
    return path.resolve(process.env.ONEVUE_TEMPLATES_DIR);
  }

  const candidateBases = [
    process.cwd(),
    path.resolve(process.cwd(), ".."),
    path.resolve(process.cwd(), "..", ".."),
    __dirname,
    path.resolve(__dirname, ".."),
    path.resolve(__dirname, "..", ".."),
    path.resolve(__dirname, "..", "..", ".."),
    path.resolve(__dirname, "..", "..", "..", ".."),
  ];

  for (const base of candidateBases) {
    const can = path.resolve(base, "templates", "canonical");
    if (fs.existsSync(can)) {
      return can;
    }
  }

  throw new Error("Canonical templates root directory 'templates/canonical' could not be found.");
}

