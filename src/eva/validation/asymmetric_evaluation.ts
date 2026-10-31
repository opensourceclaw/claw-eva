/**
 * claw-eva v2.9.0 — Asymmetric Evaluation Protocol (structural assertion).
 *
 * Builders (CodeAgent / RSI proposers) must not read verifier-only artifacts:
 * acceptance case details, environment-difference notes, historical acceptance
 * scores. Verification signals flow only to selection/ruling (TestAgent /
 * ProductOwner) — never back into the construction loop.
 *
 * This module is the declarative contract + a testable isolation check. The
 * host (devclaw permission matrix) owns enforcement;
 * `asymmetricPermissionRules()` exposes the deny rules it should consume.
 */

export const ASYMMETRIC_PROTOCOL_VERSION = "asymmetric-evaluation@v1";

export interface AsymmetricIsolationConfig {
  readonly proposerRoles: readonly string[];
  /** Paths the proposer may read (its own inbox). */
  readonly proposerInboxPaths: readonly string[];
  /** Paths only the verifier/ruler may read. */
  readonly verifierOnlyPaths: readonly string[];
  /** File-name prefixes in shared inboxes that only the verifier may read. */
  readonly verifierOnlyFilePrefixes?: readonly string[];
}

export interface IsolationViolation {
  readonly proposerPath: string;
  readonly verifierPath: string;
  readonly reason: string;
}

export interface IsolationCheckResult {
  readonly ok: boolean;
  readonly protocol: typeof ASYMMETRIC_PROTOCOL_VERSION;
  readonly violations: readonly IsolationViolation[];
}

export interface AsymmetricPermissionRule {
  readonly id: string;
  readonly role: string;
  readonly resource: string;
  readonly action: "read";
  readonly allowed: false;
  readonly conditions: {
    readonly protocol: typeof ASYMMETRIC_PROTOCOL_VERSION;
    readonly verifierOnly: string;
  };
}

export const DEFAULT_ASYMMETRIC_CONFIG: AsymmetricIsolationConfig = {
  proposerRoles: ["CodeAgent"],
  proposerInboxPaths: ["inbox/inbox-code/", "inbox-code/"],
  verifierOnlyPaths: [
    "inbox/inbox-test/",
    "inbox-test/",
    "inbox/inbox-internal-verify/",
    "docs/acceptance/",
  ],
  // inbox/inbox-results/ is dual-purpose (implementation receipts + acceptance
  // receipts). Block only the acceptance-receipt namespace, not the mailbox.
  verifierOnlyFilePrefixes: [
    "inbox/inbox-results/回执-edith-",
    "inbox/inbox-results/processed/回执-edith-",
    "inbox/inbox-results/acceptance-",
    "inbox/inbox-results/processed/acceptance-",
  ],
};

/** File-prefix normalization keeps the prefix open (no trailing slash). */
export function normalizeIsolationFilePrefix(value: string): string {
  return value
    .trim()
    .replace(/\\/g, "/")
    .replace(/^\.\//, "")
    .replace(/\/{2,}/g, "/")
    .replace(/\/+$/, "");
}

export function normalizeIsolationPath(value: string): string {
  let out = value.trim().replace(/\\/g, "/").replace(/^\.\//, "").replace(/\/{2,}/g, "/");
  if (out !== "" && !out.endsWith("/") && !/\.[a-z0-9]+$/i.test(out)) out = `${out}/`;
  return out;
}

function overlaps(left: string, right: string): boolean {
  const a = normalizeIsolationPath(left);
  const b = normalizeIsolationPath(right);
  if (a === "" || b === "") return false;
  return a === b || a.startsWith(b) || b.startsWith(a);
}

/** A proposer inbox must never overlap a verifier-only path. */
export function checkAsymmetricIsolation(
  config: AsymmetricIsolationConfig = DEFAULT_ASYMMETRIC_CONFIG
): IsolationCheckResult {
  const violations: IsolationViolation[] = [];
  for (const proposerPath of config.proposerInboxPaths ?? []) {
    for (const verifierPath of config.verifierOnlyPaths ?? []) {
      if (!overlaps(proposerPath, verifierPath)) continue;
      violations.push({
        proposerPath,
        verifierPath,
        reason: "proposer inbox overlaps a verifier-only path; the information barrier is broken",
      });
    }
    for (const rawPrefix of config.verifierOnlyFilePrefixes ?? []) {
      const prefix = normalizeIsolationFilePrefix(rawPrefix);
      if (prefix === "") continue;
      const proposer = normalizeIsolationPath(proposerPath);
      if (!(proposer === prefix || proposer.startsWith(prefix) || prefix.startsWith(proposer))) {
        continue;
      }
      violations.push({
        proposerPath,
        verifierPath: prefix,
        reason:
          "proposer inbox overlaps a verifier-only file prefix; the information barrier is broken",
      });
    }
  }
  return {
    ok: violations.length === 0,
    protocol: ASYMMETRIC_PROTOCOL_VERSION,
    violations,
  };
}

/** Deny rules the host permission matrix should install for every verifier path. */
export function asymmetricPermissionRules(
  config: AsymmetricIsolationConfig = DEFAULT_ASYMMETRIC_CONFIG
): AsymmetricPermissionRule[] {
  const rules: AsymmetricPermissionRule[] = [];
  for (const role of config.proposerRoles ?? []) {
    for (const verifierOnly of config.verifierOnlyPaths ?? []) {
      const normalized = normalizeIsolationPath(verifierOnly);
      rules.push({
        id: `asym-verifier-isolation:${role}:${normalized.replace(/\/$/, "")}`,
        role,
        resource: `path:${normalized}**`,
        action: "read",
        allowed: false,
        conditions: { protocol: ASYMMETRIC_PROTOCOL_VERSION, verifierOnly: normalized },
      });
    }
    for (const verifierOnly of config.verifierOnlyFilePrefixes ?? []) {
      const prefix = normalizeIsolationFilePrefix(verifierOnly);
      if (prefix === "") continue;
      rules.push({
        id: `asym-verifier-isolation:${role}:${prefix}`,
        role,
        resource: `path:${prefix}**`,
        action: "read",
        allowed: false,
        conditions: { protocol: ASYMMETRIC_PROTOCOL_VERSION, verifierOnly: prefix },
      });
    }
  }
  return rules;
}
