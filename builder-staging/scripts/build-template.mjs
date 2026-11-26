import { spawnSync } from "node:child_process";
import { cpSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { validateWorkflowInputs } from "./validate-inputs.mjs";

const MAX_FILES = 500;
const MAX_FILE_BYTES = 10 * 1024 * 1024;
const MAX_TOTAL_BYTES = 50 * 1024 * 1024;
const OUTPUT_DIRS = { "react-vite": "dist", "create-react-app": "build" };

export function detectSupportedProject(sourceDir, framework) {
  const entries = readdirSync(sourceDir);
  if (entries.includes("yarn.lock") || entries.includes("pnpm-lock.yaml")) {
    throw new Error("Conflicting or unsupported lockfile detected; npm lockfiles only are supported in staging.");
  }
  if (!entries.includes("package-lock.json")) throw new Error("A committed package-lock.json is required.");

  let pkg;
  try { pkg = JSON.parse(readFileSync(path.join(sourceDir, "package.json"), "utf8")); }
  catch { throw new Error("A valid package.json is required."); }
  if (!pkg || typeof pkg !== "object" || !pkg.scripts || typeof pkg.scripts.build !== "string") {
    throw new Error("A package.json build script is required.");
  }
  if (pkg.packageManager && !/^npm@\d/.test(pkg.packageManager)) throw new Error("Only npm packageManager declarations are supported.");
  if ("prebuild" in pkg.scripts || "postbuild" in pkg.scripts) throw new Error("prebuild and postbuild scripts require manual review.");

  const dependencies = { ...(pkg.dependencies || {}), ...(pkg.devDependencies || {}) };
  if (framework === "react-vite") {
    if (typeof dependencies.vite !== "string" || pkg.scripts.build.trim() !== "vite build" || !entries.includes("index.html")) {
      throw new Error("The repository does not match the supported React + Vite structure.");
    }
    return { framework, outputDirectory: "dist", packageManager: "npm", buildCommand: "npm run build" };
  }
  if (framework === "create-react-app") {
    const sourceEntries = entries.includes("src") ? readdirSync(path.join(sourceDir, "src")) : [];
    const publicEntries = entries.includes("public") ? readdirSync(path.join(sourceDir, "public")) : [];
    const hasEntry = sourceEntries.some((name) => /^index\.(js|jsx|ts|tsx)$/.test(name));
    if (typeof dependencies["react-scripts"] !== "string" || pkg.scripts.build.trim() !== "react-scripts build" || !publicEntries.includes("index.html") || !hasEntry) {
      throw new Error("The repository does not match the supported Create React App structure.");
    }
    return { framework, outputDirectory: "build", packageManager: "npm", buildCommand: "npm run build" };
  }
  throw new Error("Unsupported framework.");
}

export function inspectStaticOutput(root) {
  const rootStat = lstatSync(root);
  if (!rootStat.isDirectory() || rootStat.isSymbolicLink()) throw new Error("Build output must be a regular directory.");
  let fileCount = 0;
  let totalBytes = 0;
  let hasIndex = false;
  const visit = (directory, prefix = "") => {
    for (const name of readdirSync(directory)) {
      if (name === "." || name === ".." || name.includes("\\") || name.includes("\0")) throw new Error("Invalid build output path.");
      const absolute = path.join(directory, name);
      const relative = prefix ? `${prefix}/${name}` : name;
      const stat = lstatSync(absolute);
      if (stat.isSymbolicLink() || (!stat.isDirectory() && !stat.isFile())) throw new Error("Build output contains a link or special file.");
      if (stat.isDirectory()) {
        if (name === ".git" || name === "node_modules") throw new Error("Build output contains a forbidden directory.");
        visit(absolute, relative);
      } else {
        if (/^\.env(?:\.|$)/i.test(name) || /(^|\/)\.git(\/|$)/i.test(relative)) throw new Error("Build output contains a forbidden secret or repository file.");
        fileCount += 1;
        totalBytes += stat.size;
        if (stat.size > MAX_FILE_BYTES || totalBytes > MAX_TOTAL_BYTES || fileCount > MAX_FILES) throw new Error("Build output exceeds file or size limits.");
        if (relative === "index.html") hasIndex = true;
      }
    }
  };
  visit(root);
  if (!hasIndex || fileCount < 1) throw new Error("Build output must contain a root index.html entry point.");
  return { fileCount, totalBytes };
}

function runNpm(args, cwd, env, timeout) {
  const result = spawnSync("npm", args, {
    cwd,
    env,
    encoding: "utf8",
    timeout,
    maxBuffer: 4 * 1024 * 1024,
    windowsHide: true,
  });
  if (result.error?.code === "ETIMEDOUT") throw new Error("Template dependency installation or build timed out.");
  if (result.error || result.status !== 0) throw new Error("Template dependency installation or build failed.");
}

export function buildTemplate(sourceDir, stagingDir, framework, options = {}) {
  const descriptor = detectSupportedProject(sourceDir, framework);
  const isolatedHome = mkdtempSync(path.join(options.tempRoot || os.tmpdir(), "onevue-npm-home-"));
  const outputDir = path.join(stagingDir, "dist");
  try {
    mkdirSync(stagingDir, { recursive: true });
    const env = {
      PATH: process.env.PATH || "",
      HOME: isolatedHome,
      TMPDIR: isolatedHome,
      CI: "true",
      LANG: "C.UTF-8",
      npm_config_ignore_scripts: "true",
      npm_config_userconfig: path.join(isolatedHome, "empty-npmrc"),
      npm_config_globalconfig: path.join(isolatedHome, "empty-global-npmrc"),
      npm_config_cache: path.join(isolatedHome, "cache"),
      npm_config_audit: "false",
      npm_config_fund: "false",
    };
    runNpm(["ci", "--ignore-scripts", "--no-audit", "--no-fund"], sourceDir, env, options.installTimeoutMs || 5 * 60 * 1000);
    runNpm(["run", "build"], sourceDir, env, options.buildTimeoutMs || 5 * 60 * 1000);
    const sourceOutput = path.join(sourceDir, descriptor.outputDirectory);
    const stats = statSync(sourceOutput);
    if (!stats.isDirectory()) throw new Error("Expected framework build output directory is missing.");
    const outputStats = inspectStaticOutput(sourceOutput);
    cpSync(sourceOutput, outputDir, { recursive: true, dereference: false, errorOnExist: true });
    inspectStaticOutput(outputDir);
    return { ...descriptor, outputDir, ...outputStats };
  } finally {
    rmSync(isolatedHome, { recursive: true, force: true });
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const input = validateWorkflowInputs({
      job_id: process.env.INPUT_JOB_ID,
      submission_id: process.env.INPUT_SUBMISSION_ID,
      template_id: process.env.INPUT_TEMPLATE_ID,
      attempt_id: process.env.INPUT_ATTEMPT_ID,
      source_owner: process.env.INPUT_SOURCE_OWNER,
      source_repository: process.env.INPUT_SOURCE_REPOSITORY,
      source_commit_sha: process.env.INPUT_SOURCE_COMMIT_SHA,
      framework: process.env.INPUT_FRAMEWORK,
    });
    buildTemplate(process.env.SOURCE_DIRECTORY || "source", process.env.OUTPUT_DIRECTORY || "staging", input.framework);
  } catch (error) {
    console.error(error instanceof Error ? error.message : "Template build failed.");
    process.exitCode = 1;
  }
}
