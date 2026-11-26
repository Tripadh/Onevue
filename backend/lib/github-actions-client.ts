import { createPrivateKey } from "node:crypto";
import jwt from "jsonwebtoken";
import { validateGitHubRepoUrl, validateCommitSha, verifyGitHubRepositoryIsPublic } from "./github-ingestion";

const API_BASE = "https://api.github.com";
const API_VERSION = "2022-11-28";
const APP_JWT_LIFETIME_SECONDS = 8 * 60;
const IDENTIFIER = /^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/;
const FRAMEWORKS = new Set(["react-vite", "create-react-app"]);
const WORKFLOW_PATH = /^\.github\/workflows\/[A-Za-z0-9_.-]+\.ya?ml$/;
const OWNER = /^[A-Za-z0-9](?:[A-Za-z0-9]|-(?=[A-Za-z0-9])){0,38}$/;
const REPOSITORY = /^[A-Za-z0-9_.-]{1,100}$/;
const SHA = /^[a-f0-9]{40}$/;

export type ActionsErrorCode =
  | "DISABLED"
  | "CONFIGURATION_INVALID"
  | "INVALID_INPUT"
  | "PRIVATE_REPOSITORY_NOT_SUPPORTED"
  | "REPOSITORY_VISIBILITY_UNKNOWN"
  | "GITHUB_API_UNAVAILABLE"
  | "GITHUB_RATE_LIMITED"
  | "GITHUB_UNAUTHORIZED"
  | "GITHUB_FORBIDDEN"
  | "GITHUB_NOT_FOUND"
  | "GITHUB_CONFLICT"
  | "GITHUB_INVALID_REQUEST"
  | "GITHUB_SERVER_ERROR"
  | "GITHUB_MALFORMED_RESPONSE"
  | "NETWORK_TIMEOUT"
  | "NETWORK_ERROR"
  | "AMBIGUOUS_DISPATCH"
  | "BUILDER_REPOSITORY_NOT_PRIVATE"
  | "WORKFLOW_IDENTITY_MISMATCH"
  | "RUN_PROVENANCE_MISMATCH";

export class GitHubActionsClientError extends Error {
  readonly code: ActionsErrorCode;
  readonly status?: number;
  readonly retryable: boolean;

  constructor(code: ActionsErrorCode, message: string, options: { status?: number; retryable?: boolean } = {}) {
    super(message);
    this.name = "GitHubActionsClientError";
    this.code = code;
    this.status = options.status;
    this.retryable = options.retryable ?? false;
  }
}

export interface GitHubActionsConfig {
  enabled: boolean;
  appId: string;
  installationId: string;
  privateKey: string;
  builderOwner: string;
  builderRepository: string;
  workflowPath: string;
  workflowRef: string;
  timeoutMs: number;
}

export interface GitHubActionsConfigResult {
  enabled: boolean;
  valid: boolean;
  config?: GitHubActionsConfig;
  errors: ActionsErrorCode[];
}

export interface TemplateBuildDispatchInput {
  jobId: string;
  submissionId: string;
  templateId: string;
  attemptId: string;
  sourceOwner: string;
  sourceRepository: string;
  sourceCommitSha: string;
  framework: "react-vite" | "create-react-app";
}

export interface DispatchResult {
  state: "accepted" | "ambiguous" | "rejected";
  code?: ActionsErrorCode;
  builderRepository: string;
  workflowPath: string;
  workflowRef: string;
  dispatchedAt: string;
  requestId?: string;
  runId?: number;
  runUrl?: string;
  htmlUrl?: string;
}

export type WorkflowRunStatus =
  | "queued"
  | "in_progress"
  | "success"
  | "failure"
  | "cancelled"
  | "timed_out"
  | "unknown";

export interface VerifiedWorkflowRun {
  runId: number;
  githubRunAttempt: number;
  status: WorkflowRunStatus;
  conclusion: string | null;
  builderRepository: string;
  workflowId: number;
  workflowPath: string;
  workflowRef: string;
  event: string;
  displayTitle: string;
  sourceCommitSha: string;
  runUrl?: string;
  htmlUrl?: string;
}

export interface WorkflowArtifactMetadata {
  id: number;
  name: string;
  sizeInBytes: number;
  expired: boolean;
  createdAt: string;
  expiresAt?: string;
  digest?: string;
}

export type SafeActionsLogEvent =
  | "dispatch_initiated"
  | "dispatch_accepted"
  | "dispatch_ambiguous"
  | "run_verified"
  | "run_completed"
  | "github_api_failure";

export type SafeActionsLogger = (event: SafeActionsLogEvent, fields: Record<string, string | number>) => void;

function value(env: Record<string, string | undefined>, key: string): string {
  return env[key]?.trim() || "";
}

function isBranchRef(ref: string): boolean {
  return ref.length <= 128 && !ref.startsWith("-") && !ref.startsWith("/") &&
    !ref.endsWith("/") && !ref.includes("..") && !ref.includes("//") &&
    !/[~^:?*\[\\\s]/.test(ref) && !ref.endsWith(".lock");
}

export function resolveGitHubActionsConfig(
  env: Record<string, string | undefined> = process.env
): GitHubActionsConfigResult {
  const enabled = value(env, "ONEVUE_ACTIONS_ENABLED") === "true";
  if (!enabled) return { enabled: false, valid: true, errors: [] };

  const config: GitHubActionsConfig = {
    enabled: true,
    appId: value(env, "ONEVUE_GITHUB_APP_ID"),
    installationId: value(env, "ONEVUE_GITHUB_APP_INSTALLATION_ID"),
    privateKey: value(env, "ONEVUE_GITHUB_APP_PRIVATE_KEY").replace(/\\n/g, "\n"),
    builderOwner: value(env, "ONEVUE_BUILDER_REPOSITORY_OWNER"),
    builderRepository: value(env, "ONEVUE_BUILDER_REPOSITORY_NAME"),
    workflowPath: value(env, "ONEVUE_BUILDER_WORKFLOW_PATH"),
    workflowRef: value(env, "ONEVUE_BUILDER_WORKFLOW_REF"),
    timeoutMs: Number(value(env, "ONEVUE_ACTIONS_API_TIMEOUT_MS") || "15000"),
  };

  const invalid =
    !/^\d{1,20}$/.test(config.appId) ||
    !/^\d{1,20}$/.test(config.installationId) ||
    !OWNER.test(config.builderOwner) ||
    !REPOSITORY.test(config.builderRepository) ||
    !WORKFLOW_PATH.test(config.workflowPath) ||
    !isBranchRef(config.workflowRef) ||
    !Number.isSafeInteger(config.timeoutMs) || config.timeoutMs < 1000 || config.timeoutMs > 60000;
  if (invalid) return { enabled: true, valid: false, errors: ["CONFIGURATION_INVALID"] };

  try {
    createPrivateKey(config.privateKey);
  } catch {
    return { enabled: true, valid: false, errors: ["CONFIGURATION_INVALID"] };
  }

  return { enabled: true, valid: true, config, errors: [] };
}

export function buildRunCorrelationTitle(input: TemplateBuildDispatchInput): string {
  return [
    "onevue",
    input.jobId,
    input.submissionId,
    input.templateId,
    input.attemptId,
    input.sourceOwner,
    input.sourceRepository,
    input.sourceCommitSha.toLowerCase(),
    input.framework,
  ].join("|");
}

function validateDispatchInput(input: TemplateBuildDispatchInput): void {
  for (const [name, identifier] of [
    ["job ID", input.jobId],
    ["submission ID", input.submissionId],
    ["template ID", input.templateId],
    ["attempt ID", input.attemptId],
  ] as const) {
    if (!IDENTIFIER.test(identifier)) throw new GitHubActionsClientError("INVALID_INPUT", `Invalid ${name}.`);
  }
  if (!OWNER.test(input.sourceOwner) || !REPOSITORY.test(input.sourceRepository)) {
    throw new GitHubActionsClientError("INVALID_INPUT", "Invalid public source repository identity.");
  }
  if (!SHA.test(input.sourceCommitSha.toLowerCase())) {
    throw new GitHubActionsClientError("INVALID_INPUT", "A full immutable source commit SHA is required.");
  }
  if (!FRAMEWORKS.has(input.framework)) {
    throw new GitHubActionsClientError("INVALID_INPUT", "The requested template framework is not supported.");
  }
  if (buildRunCorrelationTitle(input).length > 240) {
    throw new GitHubActionsClientError("INVALID_INPUT", "The dispatch identity exceeds the supported GitHub run title length.");
  }
}

function normalizeStatus(status: unknown, conclusion: unknown): WorkflowRunStatus {
  if (status === "queued" || status === "requested" || status === "waiting" || status === "pending") return "queued";
  if (status === "in_progress") return "in_progress";
  if (status !== "completed") return "unknown";
  if (conclusion === "success") return "success";
  if (conclusion === "failure" || conclusion === "action_required" || conclusion === "stale") return "failure";
  if (conclusion === "cancelled") return "cancelled";
  if (conclusion === "timed_out") return "timed_out";
  return "unknown";
}

function safeGitHubError(status: number, headers: Headers): GitHubActionsClientError {
  const rateLimited = status === 429 || (status === 403 && (headers.get("x-ratelimit-remaining") === "0" || Boolean(headers.get("retry-after"))));
  if (rateLimited) return new GitHubActionsClientError("GITHUB_RATE_LIMITED", "GitHub API rate limit reached.", { status, retryable: true });
  if (status === 401) return new GitHubActionsClientError("GITHUB_UNAUTHORIZED", "GitHub App authentication was rejected.", { status });
  if (status === 403) return new GitHubActionsClientError("GITHUB_FORBIDDEN", "GitHub App lacks required repository permissions.", { status });
  if (status === 404) return new GitHubActionsClientError("GITHUB_NOT_FOUND", "The configured GitHub resource was not found or is inaccessible.", { status });
  if (status === 409) return new GitHubActionsClientError("GITHUB_CONFLICT", "GitHub rejected the operation because of a resource conflict.", { status, retryable: true });
  if (status === 422) return new GitHubActionsClientError("GITHUB_INVALID_REQUEST", "GitHub rejected the configured workflow request.", { status });
  if (status >= 500) return new GitHubActionsClientError("GITHUB_SERVER_ERROR", "GitHub Actions API is temporarily unavailable.", { status, retryable: true });
  return new GitHubActionsClientError("GITHUB_API_UNAVAILABLE", `GitHub API request failed with status ${status}.`, { status });
}

function objectRecord(value: unknown): Record<string, unknown> | undefined {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : undefined;
}

export class GitHubActionsClient {
  private readonly config: GitHubActionsConfig;
  private readonly fetchImpl: typeof fetch;
  private readonly now: () => Date;
  private readonly logger?: SafeActionsLogger;
  private readonly resolvePublicSource: typeof verifyGitHubRepositoryIsPublic;

  constructor(options: {
    config: GitHubActionsConfig;
    fetchImpl?: typeof fetch;
    now?: () => Date;
    logger?: SafeActionsLogger;
    resolvePublicSource?: typeof verifyGitHubRepositoryIsPublic;
  }) {
    this.config = options.config;
    if (this.config.enabled && (
      !/^\d{1,20}$/.test(this.config.appId) ||
      !/^\d{1,20}$/.test(this.config.installationId) ||
      !OWNER.test(this.config.builderOwner) ||
      !REPOSITORY.test(this.config.builderRepository) ||
      !WORKFLOW_PATH.test(this.config.workflowPath) ||
      !isBranchRef(this.config.workflowRef) ||
      !Number.isSafeInteger(this.config.timeoutMs) || this.config.timeoutMs < 1000 || this.config.timeoutMs > 60000
    )) throw new GitHubActionsClientError("CONFIGURATION_INVALID", "GitHub Actions configuration is invalid.");
    if (this.config.enabled) {
      try { createPrivateKey(this.config.privateKey); }
      catch { throw new GitHubActionsClientError("CONFIGURATION_INVALID", "GitHub App private key configuration is invalid."); }
    }
    this.fetchImpl = options.fetchImpl || globalThis.fetch;
    this.now = options.now || (() => new Date());
    this.logger = options.logger;
    this.resolvePublicSource = options.resolvePublicSource || verifyGitHubRepositoryIsPublic;
  }

  private log(event: SafeActionsLogEvent, fields: Record<string, string | number>): void {
    this.logger?.(event, fields);
  }

  private createAppJwt(): string {
    const iat = Math.floor(this.now().getTime() / 1000) - 30;
    return jwt.sign(
      { iat, exp: iat + APP_JWT_LIFETIME_SECONDS, iss: this.config.appId },
      this.config.privateKey,
      { algorithm: "RS256" }
    );
  }

  private async request(
    method: string,
    url: string,
    token: string,
    body?: unknown
  ): Promise<{ response: Response; json?: unknown; requestId?: string }> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.config.timeoutMs);
    try {
      const response = await this.fetchImpl(url, {
        method,
        headers: {
          Accept: "application/vnd.github+json",
          Authorization: `Bearer ${token}`,
          "X-GitHub-Api-Version": API_VERSION,
          "User-Agent": "OneVue-GitHub-Actions-Builder/1.0",
          ...(body === undefined ? {} : { "Content-Type": "application/json" }),
        },
        body: body === undefined ? undefined : JSON.stringify(body),
        signal: controller.signal,
      });
      const requestId = response.headers.get("x-github-request-id") || undefined;
      if (!response.ok) throw safeGitHubError(response.status, response.headers);
      if (response.status === 204) return { response, requestId };
      let json: unknown;
      try {
        json = await response.json();
      } catch {
        throw new GitHubActionsClientError("GITHUB_MALFORMED_RESPONSE", "GitHub returned an invalid JSON response.");
      }
      return { response, json, requestId };
    } catch (error) {
      if (error instanceof GitHubActionsClientError) throw error;
      if (error instanceof Error && error.name === "AbortError") {
        throw new GitHubActionsClientError("NETWORK_TIMEOUT", "GitHub API request timed out.", { retryable: true });
      }
      throw new GitHubActionsClientError("NETWORK_ERROR", "GitHub API request could not be completed.", { retryable: true });
    } finally {
      clearTimeout(timer);
    }
  }

  private async createInstallationToken(): Promise<string> {
    const appJwt = this.createAppJwt();
    const url = `${API_BASE}/app/installations/${encodeURIComponent(this.config.installationId)}/access_tokens`;
    const { json } = await this.request("POST", url, appJwt, {
      permissions: { actions: "write", contents: "read" },
    });
    const record = objectRecord(json);
    if (typeof record?.token !== "string" || record.token.length < 20 || typeof record.expires_at !== "string") {
      throw new GitHubActionsClientError("GITHUB_MALFORMED_RESPONSE", "GitHub returned invalid installation token metadata.");
    }
    const expiry = Date.parse(record.expires_at);
    if (!Number.isFinite(expiry) || expiry <= this.now().getTime() + 30_000) {
      throw new GitHubActionsClientError("GITHUB_MALFORMED_RESPONSE", "GitHub returned an expired installation token.");
    }
    return record.token;
  }

  private async apiToken(): Promise<string> {
    if (!this.config.enabled) throw new GitHubActionsClientError("DISABLED", "GitHub Actions build execution is disabled.");
    return this.createInstallationToken();
  }

  private builderRepoPath(): string {
    return `/repos/${encodeURIComponent(this.config.builderOwner)}/${encodeURIComponent(this.config.builderRepository)}`;
  }

  private async assertTrustedBuilder(token: string): Promise<number> {
    const repoResponse = await this.request("GET", `${API_BASE}${this.builderRepoPath()}`, token);
    const repository = objectRecord(repoResponse.json);
    if (repository?.private !== true || objectRecord(repository.owner)?.login?.toString().toLowerCase() !== this.config.builderOwner.toLowerCase() || repository.name !== this.config.builderRepository) {
      throw new GitHubActionsClientError("BUILDER_REPOSITORY_NOT_PRIVATE", "The configured builder repository is not the expected private repository.");
    }

    const workflowUrl = `${API_BASE}${this.builderRepoPath()}/actions/workflows/${encodeURIComponent(this.config.workflowPath)}`;
    const workflowResponse = await this.request("GET", workflowUrl, token);
    const workflow = objectRecord(workflowResponse.json);
    if (workflow?.path !== this.config.workflowPath || workflow.state !== "active" || !Number.isSafeInteger(workflow.id)) {
      throw new GitHubActionsClientError("WORKFLOW_IDENTITY_MISMATCH", "The configured central workflow is missing, inactive, or has an unexpected path.");
    }
    return workflow.id as number;
  }

  async dispatchTemplateBuild(input: TemplateBuildDispatchInput): Promise<DispatchResult> {
    const dispatchedAt = this.now().toISOString();
    const base = {
      builderRepository: `${this.config.builderOwner}/${this.config.builderRepository}`,
      workflowPath: this.config.workflowPath,
      workflowRef: this.config.workflowRef,
      dispatchedAt,
    };
    let token: string;
    try {
      validateDispatchInput(input);
      const sourceUrl = `https://github.com/${input.sourceOwner}/${input.sourceRepository}`;
      if (!validateGitHubRepoUrl(sourceUrl).valid) throw new GitHubActionsClientError("INVALID_INPUT", "Invalid source repository.");
      const sha = validateCommitSha(input.sourceCommitSha);
      if (!sha.valid) throw new GitHubActionsClientError("INVALID_INPUT", "A full immutable source commit SHA is required.");
      if (!this.config.enabled) throw new GitHubActionsClientError("DISABLED", "GitHub Actions build execution is disabled.");

      const visibility = await this.resolvePublicSource({
        owner: input.sourceOwner,
        repo: input.sourceRepository,
        fetchImpl: this.fetchImpl,
        // Builder submissions are public-only. Keep this boundary anonymous
        // so it cannot fall back to unrelated legacy read credentials.
        authToken: null,
      });
      if (!visibility.success) {
        const code = visibility.code || "REPOSITORY_VISIBILITY_UNKNOWN";
        throw new GitHubActionsClientError(code, visibility.error || "The source repository is not verified as public.");
      }

      this.log("dispatch_initiated", { jobId: input.jobId, submissionId: input.submissionId });
      token = await this.apiToken();
      const workflowId = await this.assertTrustedBuilder(token);
      const dispatchUrl = `${API_BASE}${this.builderRepoPath()}/actions/workflows/${workflowId}/dispatches`;
      const dispatchBody = {
        ref: this.config.workflowRef,
        return_run_details: true,
        inputs: {
          job_id: input.jobId,
          submission_id: input.submissionId,
          template_id: input.templateId,
          attempt_id: input.attemptId,
          source_owner: input.sourceOwner,
          source_repository: input.sourceRepository,
          source_commit_sha: input.sourceCommitSha.toLowerCase(),
          framework: input.framework,
        },
      };

      let response: Response;
      let payload: unknown;
      let requestId: string | undefined;
      try {
        const result = await this.request("POST", dispatchUrl, token, dispatchBody);
        response = result.response;
        payload = result.json;
        requestId = result.requestId;
      } catch (error) {
        if (error instanceof GitHubActionsClientError && [
          "NETWORK_TIMEOUT", "NETWORK_ERROR", "GITHUB_SERVER_ERROR", "GITHUB_MALFORMED_RESPONSE",
        ].includes(error.code)) {
          this.log("dispatch_ambiguous", { jobId: input.jobId, submissionId: input.submissionId });
          return { ...base, state: "ambiguous", code: "AMBIGUOUS_DISPATCH" };
        }
        throw error;
      }

      const result = objectRecord(payload);
      const runId = result?.workflow_run_id;
      if (response.status === 204) {
        this.log("dispatch_accepted", { jobId: input.jobId, submissionId: input.submissionId });
        return { ...base, state: "accepted", requestId };
      }
      if (response.status !== 200 || !Number.isSafeInteger(runId) || (runId as number) <= 0) {
        // A successful dispatch with malformed run metadata is ambiguous: a
        // new request must not be issued blindly by the caller.
        this.log("dispatch_ambiguous", { jobId: input.jobId, submissionId: input.submissionId });
        return { ...base, state: "ambiguous", code: "AMBIGUOUS_DISPATCH", requestId };
      }
      const runUrl = typeof result?.run_url === "string" && result.run_url.startsWith(API_BASE + "/") ? result.run_url : undefined;
      const htmlUrl = typeof result?.html_url === "string" && result.html_url.startsWith("https://github.com/") ? result.html_url : undefined;
      this.log("dispatch_accepted", { jobId: input.jobId, submissionId: input.submissionId });
      return { ...base, state: "accepted", requestId, runId: runId as number, runUrl, htmlUrl };
    } catch (error) {
      const typed = error instanceof GitHubActionsClientError
        ? error
        : new GitHubActionsClientError("GITHUB_API_UNAVAILABLE", "GitHub Actions request failed safely.");
      this.log("github_api_failure", { code: typed.code, status: typed.status || 0 });
      return { ...base, state: "rejected", code: typed.code };
    }
  }

  async getWorkflowRun(runId: number, attempt?: number): Promise<Record<string, unknown>> {
    if (!Number.isSafeInteger(runId) || runId <= 0) throw new GitHubActionsClientError("INVALID_INPUT", "Invalid workflow run ID.");
    const token = await this.apiToken();
    const attemptPath = attempt === undefined ? "" : `/attempts/${attempt}`;
    if (attempt !== undefined && (!Number.isSafeInteger(attempt) || attempt <= 0)) {
      throw new GitHubActionsClientError("INVALID_INPUT", "Invalid workflow run attempt number.");
    }
    const url = `${API_BASE}${this.builderRepoPath()}/actions/runs/${runId}${attemptPath}`;
    const { json } = await this.request("GET", url, token);
    const run = objectRecord(json);
    if (!run) throw new GitHubActionsClientError("GITHUB_MALFORMED_RESPONSE", "GitHub returned invalid workflow run metadata.");
    return run;
  }

  async verifyWorkflowRun(runId: number, expected: TemplateBuildDispatchInput, expectedRunAttempt?: number): Promise<VerifiedWorkflowRun> {
    validateDispatchInput(expected);
    const token = await this.apiToken();
    const workflowId = await this.assertTrustedBuilder(token);
    if (!Number.isSafeInteger(runId) || runId <= 0) throw new GitHubActionsClientError("INVALID_INPUT", "Invalid workflow run ID.");
    const url = `${API_BASE}${this.builderRepoPath()}/actions/runs/${runId}`;
    const { json } = await this.request("GET", url, token);
    const run = objectRecord(json);
    if (!run) throw new GitHubActionsClientError("GITHUB_MALFORMED_RESPONSE", "GitHub returned invalid workflow run metadata.");

    const builderRepository = `${this.config.builderOwner}/${this.config.builderRepository}`;
    const workflowPathWithRef = `${this.config.workflowPath}@${this.config.workflowRef}`;
    const correlation = buildRunCorrelationTitle(expected);
    const repository = objectRecord(run.repository);
    const githubRunAttempt = run.run_attempt;
    const runPath = typeof run.path === "string" ? run.path : "";
    const sourceCommitSha = expected.sourceCommitSha.toLowerCase();
    const provenanceMatches =
      run.id === runId &&
      run.workflow_id === workflowId &&
      run.event === "workflow_dispatch" &&
      runPath === workflowPathWithRef &&
      run.head_branch === this.config.workflowRef &&
      repository?.full_name === builderRepository &&
      run.display_title === correlation &&
      Number.isSafeInteger(githubRunAttempt) && (githubRunAttempt as number) > 0 &&
      (expectedRunAttempt === undefined || githubRunAttempt === expectedRunAttempt);
    if (!provenanceMatches) {
      this.log("github_api_failure", { code: "RUN_PROVENANCE_MISMATCH", runId });
      throw new GitHubActionsClientError("RUN_PROVENANCE_MISMATCH", "Workflow run does not match the trusted OneVue dispatch identity.");
    }

    const status = normalizeStatus(run.status, run.conclusion);
    const result: VerifiedWorkflowRun = {
      runId,
      githubRunAttempt: githubRunAttempt as number,
      status,
      conclusion: typeof run.conclusion === "string" ? run.conclusion : null,
      builderRepository,
      workflowId,
      workflowPath: this.config.workflowPath,
      workflowRef: this.config.workflowRef,
      event: "workflow_dispatch",
      displayTitle: correlation,
      sourceCommitSha,
      runUrl: typeof run.url === "string" && run.url.startsWith(API_BASE + "/") ? run.url : undefined,
      htmlUrl: typeof run.html_url === "string" && run.html_url.startsWith("https://github.com/") ? run.html_url : undefined,
    };
    this.log(status === "queued" || status === "in_progress" || status === "unknown" ? "run_verified" : "run_completed", {
      jobId: expected.jobId,
      runId,
      status,
    });
    return result;
  }

  async listWorkflowArtifacts(runId: number): Promise<WorkflowArtifactMetadata[]> {
    if (!Number.isSafeInteger(runId) || runId <= 0) throw new GitHubActionsClientError("INVALID_INPUT", "Invalid workflow run ID.");
    const token = await this.apiToken();
    const url = `${API_BASE}${this.builderRepoPath()}/actions/runs/${runId}/artifacts?per_page=100`;
    const { json } = await this.request("GET", url, token);
    const body = objectRecord(json);
    if (!body || !Array.isArray(body.artifacts)) {
      throw new GitHubActionsClientError("GITHUB_MALFORMED_RESPONSE", "GitHub returned invalid artifact metadata.");
    }
    return body.artifacts.map((item: unknown) => {
      const artifact = objectRecord(item);
      if (
        !artifact || !Number.isSafeInteger(artifact.id) ||
        typeof artifact.name !== "string" || artifact.name.length < 1 || artifact.name.length > 200 ||
        !Number.isSafeInteger(artifact.size_in_bytes) || (artifact.size_in_bytes as number) < 0 ||
        typeof artifact.expired !== "boolean" || typeof artifact.created_at !== "string"
      ) throw new GitHubActionsClientError("GITHUB_MALFORMED_RESPONSE", "GitHub returned an invalid artifact record.");
      return {
        id: artifact.id as number,
        name: artifact.name,
        sizeInBytes: artifact.size_in_bytes as number,
        expired: artifact.expired,
        createdAt: artifact.created_at,
        expiresAt: typeof artifact.expires_at === "string" ? artifact.expires_at : undefined,
        digest: typeof artifact.digest === "string" && /^sha256:[a-f0-9]{64}$/.test(artifact.digest) ? artifact.digest : undefined,
      };
    });
  }
}
