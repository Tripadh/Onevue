import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { validateWorkflowInputs } from "../../builder-staging/scripts/validate-inputs.mjs";
import { detectSupportedProject, inspectStaticOutput } from "../../builder-staging/scripts/build-template.mjs";
import { attestOutput } from "../../builder-staging/scripts/attest-output.mjs";

const valid = {
  job_id: "job-1", submission_id: "submission-1", template_id: "template-1", attempt_id: "attempt-1",
  source_owner: "example", source_repository: "react-app", source_commit_sha: "a".repeat(40), framework: "react-vite",
};

describe("builder staging contracts", () => {
  it("accepts only the supported frameworks and immutable commit format", () => {
    assert.equal(validateWorkflowInputs(valid).source_commit_sha, valid.source_commit_sha);
    assert.throws(() => validateWorkflowInputs({ ...valid, framework: "unknown" }));
    assert.throws(() => validateWorkflowInputs({ ...valid, source_commit_sha: "main" }));
  });

  it("requires npm lockfiles and exact supported build scripts", () => {
    const root = mkdtempSync(path.join(os.tmpdir(), "onevue-builder-test-"));
    try {
      writeFileSync(path.join(root, "package.json"), JSON.stringify({ scripts: { build: "vite build" }, devDependencies: { vite: "5" } }));
      mkdirSync(path.join(root, "src"));
      writeFileSync(path.join(root, "index.html"), "<div id=\"root\"></div>");
      assert.throws(() => detectSupportedProject(root, "react-vite"), /package-lock/);
      writeFileSync(path.join(root, "package-lock.json"), "{}");
      assert.equal(detectSupportedProject(root, "react-vite").outputDirectory, "dist");
      writeFileSync(path.join(root, "yarn.lock"), "");
      assert.throws(() => detectSupportedProject(root, "react-vite"), /unsupported lockfile/);
    } finally { rmSync(root, { recursive: true, force: true }); }
  });

  it("checks output limits and emits checksums plus a correlation manifest", () => {
    const root = mkdtempSync(path.join(os.tmpdir(), "onevue-builder-test-"));
    try {
      const dist = path.join(root, "dist");
      const attestation = path.join(root, "attestation");
      mkdirSync(dist);
      writeFileSync(path.join(dist, "index.html"), "<!doctype html>");
      writeFileSync(path.join(dist, "app.js"), "console.log('ok')");
      assert.equal(inspectStaticOutput(dist).fileCount, 2);
      const manifest = attestOutput(dist, attestation, valid, {
        builderRepository: "onevue-platform/private-builder", workflowPath: ".github/workflows/build-template.yml",
        workflowRef: "refs/heads/main", workflowRunId: 42, githubRunAttempt: 1, builtAt: "2026-11-09T00:00:00.000Z",
      });
      assert.equal(manifest.workflowRunId, 42);
      assert.match(readFileSync(path.join(attestation, "checksums.sha256"), "utf8"), /dist\/index\.html/);
      assert.equal(JSON.parse(readFileSync(path.join(attestation, "manifest.json"), "utf8")).source.commitSha, valid.source_commit_sha);
    } finally { rmSync(root, { recursive: true, force: true }); }
  });
});
