import { pathToFileURL } from "node:url";

const SAFE_ID = /^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/;
const OWNER = /^[A-Za-z0-9](?:[A-Za-z0-9]|-(?=[A-Za-z0-9])){0,38}$/;
const REPOSITORY = /^[A-Za-z0-9_.-]{1,100}$/;
const SHA = /^[a-f0-9]{40}$/;
const FRAMEWORKS = new Set(["react-vite", "create-react-app"]);

export function validateWorkflowInputs(input) {
  for (const name of ["job_id", "submission_id", "template_id", "attempt_id"]) {
    if (typeof input[name] !== "string" || !SAFE_ID.test(input[name])) throw new Error(`Invalid ${name}.`);
  }
  if (!OWNER.test(input.source_owner || "") || !REPOSITORY.test(input.source_repository || "")) {
    throw new Error("Invalid source repository identity.");
  }
  if (!SHA.test((input.source_commit_sha || "").toLowerCase())) throw new Error("A full commit SHA is required.");
  if (!FRAMEWORKS.has(input.framework)) throw new Error("Unsupported framework.");
  return { ...input, source_commit_sha: input.source_commit_sha.toLowerCase() };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    validateWorkflowInputs({
      job_id: process.env.INPUT_JOB_ID,
      submission_id: process.env.INPUT_SUBMISSION_ID,
      template_id: process.env.INPUT_TEMPLATE_ID,
      attempt_id: process.env.INPUT_ATTEMPT_ID,
      source_owner: process.env.INPUT_SOURCE_OWNER,
      source_repository: process.env.INPUT_SOURCE_REPOSITORY,
      source_commit_sha: process.env.INPUT_SOURCE_COMMIT_SHA,
      framework: process.env.INPUT_FRAMEWORK,
    });
  } catch (error) {
    console.error(error instanceof Error ? error.message : "Invalid workflow inputs.");
    process.exitCode = 1;
  }
}
