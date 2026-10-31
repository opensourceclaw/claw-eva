/** claw-eva v2.9.0 — asymmetric evaluation isolation (plan §1). */
import { describe, it, expect } from "vitest";
import * as fs from "fs";
import * as path from "path";
import {
  ASYMMETRIC_PROTOCOL_VERSION,
  DEFAULT_ASYMMETRIC_CONFIG,
  asymmetricPermissionRules,
  checkAsymmetricIsolation,
  normalizeIsolationFilePrefix,
  normalizeIsolationPath,
} from "../../src/eva/validation/asymmetric_evaluation";

describe("asymmetric evaluation — isolation contract", () => {
  it("the default proposer/verifier paths are disjoint", () => {
    const result = checkAsymmetricIsolation();
    expect(result.ok).toBe(true);
    expect(result.violations).toEqual([]);
    expect(result.protocol).toBe(ASYMMETRIC_PROTOCOL_VERSION);
  });

  it("an overlapping proposer inbox is a violation", () => {
    const result = checkAsymmetricIsolation({
      proposerRoles: ["CodeAgent"],
      proposerInboxPaths: ["inbox/inbox-test/"],
      verifierOnlyPaths: ["inbox/inbox-test/acceptance/"],
    });
    expect(result.ok).toBe(false);
    expect(result.violations).toHaveLength(1);
    expect(result.violations[0].reason).toContain("information barrier");
  });

  it("normalizes separators and directory markers", () => {
    expect(normalizeIsolationPath(".\\inbox\\inbox-test\\")).toBe("inbox/inbox-test/");
    expect(normalizeIsolationPath("inbox//inbox-test")).toBe("inbox/inbox-test/");
    expect(normalizeIsolationPath("docs/acceptance/receipt.md")).toBe("docs/acceptance/receipt.md");
    expect(normalizeIsolationFilePrefix(".\\inbox\\inbox-results\\acceptance-")).toBe(
      "inbox/inbox-results/acceptance-"
    );
  });

  it("an acceptance-receipt prefix inside a shared inbox is isolated (F3)", () => {
    const result = checkAsymmetricIsolation({
      proposerRoles: ["CodeAgent"],
      proposerInboxPaths: ["inbox/inbox-results/"],
      verifierOnlyPaths: [],
      verifierOnlyFilePrefixes: ["inbox/inbox-results/acceptance-"],
    });
    expect(result.ok).toBe(false);
    expect(result.violations[0].verifierPath).toBe("inbox/inbox-results/acceptance-");
  });

  it("emits one deny rule per proposer role × verifier-only path and prefix", () => {
    const rules = asymmetricPermissionRules();
    expect(rules).toHaveLength(
      DEFAULT_ASYMMETRIC_CONFIG.proposerRoles.length *
        (DEFAULT_ASYMMETRIC_CONFIG.verifierOnlyPaths.length +
          (DEFAULT_ASYMMETRIC_CONFIG.verifierOnlyFilePrefixes?.length ?? 0))
    );
    for (const rule of rules) {
      expect(rule).toMatchObject({
        role: "CodeAgent",
        action: "read",
        allowed: false,
        conditions: { protocol: ASYMMETRIC_PROTOCOL_VERSION },
      });
      expect(rule.resource.startsWith("path:")).toBe(true);
      expect(rule.resource.endsWith("**")).toBe(true);
    }
    const receiptRule = rules.find(
      (rule) => rule.conditions.verifierOnly === "inbox/inbox-results/acceptance-"
    );
    expect(receiptRule?.resource).toBe("path:inbox/inbox-results/acceptance-**");
    const edithRule = rules.find(
      (rule) => rule.conditions.verifierOnly === "inbox/inbox-results/回执-edith-"
    );
    expect(edithRule?.resource).toBe("path:inbox/inbox-results/回执-edith-**");
  });

  it("current Edith receipt names are denied; Jarvis receipts stay readable (v2.9.1)", () => {
    const rules = asymmetricPermissionRules();
    const denied = (file: string): boolean =>
      rules.some((rule) => file.startsWith(rule.conditions.verifierOnly));
    expect(denied("inbox/inbox-results/回执-edith-claweva-p1-reverify-20261031.md")).toBe(true);
    expect(denied("inbox/inbox-results/processed/回执-edith-claweva-v280-v290-acceptance-20261031.md")).toBe(true);
    expect(denied("inbox/inbox-results/acceptance-v260-result.md")).toBe(true);
    expect(denied("inbox/inbox-results/回执-jarvis-claweva-p1-closeout-20261031.md")).toBe(false);
  });

  it("the protocol document records the required commitments", () => {
    const doc = fs.readFileSync(
      path.resolve(__dirname, "../../docs/protocol/asymmetric-evaluation.md"),
      "utf-8"
    );
    for (const phrase of [
      "insufficient-repeats",
      "OBS-L25-1",
      "verifier-only",
      "VALIDATION_REPEATS",
      "never flow back into construction",
    ]) {
      expect(doc).toContain(phrase);
    }
  });
});
