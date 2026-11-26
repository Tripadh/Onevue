import { pathToFileURL } from "node:url";
import { validateWorkflowInputs } from "./validate-inputs.mjs";

export async function verifyPublicSource(input, fetchImpl = fetch) {
  const validated = validateWorkflowInputs(input);
  const base = `https://api.github.com/repos/${encodeURIComponent(validated.source_owner)}/${encodeURIComponent(validated.source_repository)}`;
  const headers = { Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28", "User-Agent": "OneVue-Builder-Staging/1.0" };
  const repositoryResponse = await fetchImpl(base, { headers, signal: AbortSignal.timeout(15000) });
  if (!repositoryResponse.ok) throw new Error("Repository visibility could not be verified.");
  let repository;
  try { repository = await repositoryResponse.json(); }
  catch { throw new Error("GitHub returned malformed repository metadata."); }
  if (!repository || repository.private !== false) throw new Error("Only publicly verified repositories are accepted.");

  const commitResponse = await fetchImpl(`${base}/commits/${validated.source_commit_sha}`, { headers, signal: AbortSignal.timeout(15000) });
  if (!commitResponse.ok) throw new Error("The requested source commit could not be verified.");
  let commit;
  try { commit = await commitResponse.json(); }
  catch { throw new Error("GitHub returned malformed commit metadata."); }
  if (!commit || typeof commit.sha !== "string" || commit.sha.toLowerCase() !== validated.source_commit_sha) {
    throw new Error("GitHub commit SHA does not match the requested source identity.");
  }
  return validated;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    await verifyPublicSource({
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
    console.error(error instanceof Error ? error.message : "Source verification failed.");
    process.exitCode = 1;
  }
}
