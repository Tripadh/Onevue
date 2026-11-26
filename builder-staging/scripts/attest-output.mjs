import { createHash } from "node:crypto";
import { lstatSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { inspectStaticOutput } from "./build-template.mjs";
import { validateWorkflowInputs } from "./validate-inputs.mjs";

function filesIn(root) {
  const files = [];
  const visit = (directory, prefix = "") => {
    for (const name of readdirSync(directory)) {
      const absolute = path.join(directory, name);
      const relative = prefix ? `${prefix}/${name}` : name;
      const stat = lstatSync(absolute);
      if (stat.isSymbolicLink() || (!stat.isDirectory() && !stat.isFile())) throw new Error("Attested output contains a link or special file.");
      if (stat.isDirectory()) visit(absolute, relative);
      else files.push({ absolute, relative });
    }
  };
  visit(root);
  return files.sort((a, b) => a.relative.localeCompare(b.relative, "en"));
}

export function attestOutput(distDir, outputRoot, input, context) {
  const validated = validateWorkflowInputs(input);
  const stats = inspectStaticOutput(distDir);
  const entries = filesIn(distDir);
  const checksums = entries.map(({ absolute, relative }) => {
    const digest = createHash("sha256").update(readFileSync(absolute)).digest("hex");
    return `${digest}  dist/${relative}`;
  });
  mkdirSync(outputRoot, { recursive: true });
  const manifest = {
    schemaVersion: 1,
    jobId: validated.job_id,
    submissionId: validated.submission_id,
    templateId: validated.template_id,
    attemptId: validated.attempt_id,
    source: {
      owner: validated.source_owner,
      repository: validated.source_repository,
      commitSha: validated.source_commit_sha,
    },
    framework: validated.framework,
    builderRepository: context.builderRepository,
    workflowPath: context.workflowPath,
    workflowRef: context.workflowRef,
    workflowRunId: context.workflowRunId,
    githubRunAttempt: context.githubRunAttempt,
    builtAt: context.builtAt || new Date().toISOString(),
    outputFileCount: stats.fileCount,
    outputTotalBytes: stats.totalBytes,
  };
  writeFileSync(path.join(outputRoot, "manifest.json"), `${JSON.stringify(manifest, null, 2)}\n`, { flag: "wx" });
  writeFileSync(path.join(outputRoot, "checksums.sha256"), `${checksums.join("\n")}\n`, { flag: "wx" });
  return manifest;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const input = {
      job_id: process.env.INPUT_JOB_ID,
      submission_id: process.env.INPUT_SUBMISSION_ID,
      template_id: process.env.INPUT_TEMPLATE_ID,
      attempt_id: process.env.INPUT_ATTEMPT_ID,
      source_owner: process.env.INPUT_SOURCE_OWNER,
      source_repository: process.env.INPUT_SOURCE_REPOSITORY,
      source_commit_sha: process.env.INPUT_SOURCE_COMMIT_SHA,
      framework: process.env.INPUT_FRAMEWORK,
    };
    attestOutput(
      process.env.DIST_DIRECTORY || "onevue-build-output/dist",
      process.env.ATTESTATION_DIRECTORY || "onevue-build-output",
      input,
      {
        builderRepository: process.env.GITHUB_REPOSITORY,
        workflowPath: process.env.GITHUB_WORKFLOW_REF?.split("@")[0]?.split(":").pop(),
        workflowRef: process.env.GITHUB_WORKFLOW_REF?.split("@").pop(),
        workflowRunId: Number(process.env.GITHUB_RUN_ID),
        githubRunAttempt: Number(process.env.GITHUB_RUN_ATTEMPT),
      }
    );
  } catch (error) {
    console.error(error instanceof Error ? error.message : "Output attestation failed.");
    process.exitCode = 1;
  }
}
