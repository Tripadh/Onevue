import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { validateWorkflowInputs } from "./validate-inputs.mjs";

function runGit(args, cwd, env) {
  const result = spawnSync("git", ["-c", "core.hooksPath=/dev/null", ...args], {
    cwd,
    env,
    encoding: "utf8",
    timeout: 120000,
    maxBuffer: 1024 * 1024,
    windowsHide: true,
  });
  if (result.error || result.status !== 0) throw new Error("Pinned public source checkout failed.");
  return result.stdout.trim();
}

export function checkoutPinnedSource(input, destination, options = {}) {
  const validated = validateWorkflowInputs(input);
  const baseDir = options.baseDir || os.tmpdir();
  const isolatedHome = mkdtempSync(path.join(baseDir, "onevue-git-home-"));
  try {
    mkdirSync(destination, { recursive: true });
    const env = {
      PATH: process.env.PATH || "",
      HOME: isolatedHome,
      GIT_CONFIG_NOSYSTEM: "1",
      GIT_CONFIG_GLOBAL: path.join(isolatedHome, "empty-gitconfig"),
      GIT_TERMINAL_PROMPT: "0",
      GIT_LFS_SKIP_SMUDGE: "1",
      LANG: "C.UTF-8",
    };
    runGit(["init", "--quiet"], destination, env);
    const remote = `https://github.com/${validated.source_owner}/${validated.source_repository}.git`;
    runGit(["fetch", "--no-tags", "--depth=1", remote, validated.source_commit_sha], destination, env);
    runGit(["checkout", "--quiet", "--detach", validated.source_commit_sha], destination, env);
    const head = runGit(["rev-parse", "HEAD"], destination, env).toLowerCase();
    if (head !== validated.source_commit_sha) throw new Error("Checked-out source commit does not match the requested SHA.");
    return head;
  } finally {
    rmSync(isolatedHome, { recursive: true, force: true });
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const checkedOutSha = checkoutPinnedSource({
      job_id: process.env.INPUT_JOB_ID,
      submission_id: process.env.INPUT_SUBMISSION_ID,
      template_id: process.env.INPUT_TEMPLATE_ID,
      attempt_id: process.env.INPUT_ATTEMPT_ID,
      source_owner: process.env.INPUT_SOURCE_OWNER,
      source_repository: process.env.INPUT_SOURCE_REPOSITORY,
      source_commit_sha: process.env.INPUT_SOURCE_COMMIT_SHA,
      framework: process.env.INPUT_FRAMEWORK,
    }, process.env.SOURCE_DIRECTORY || "source");
    console.log(`Verified source checkout HEAD: ${checkedOutSha}`);
  } catch (error) {
    console.error(error instanceof Error ? error.message : "Pinned source checkout failed.");
    process.exitCode = 1;
  }
}
