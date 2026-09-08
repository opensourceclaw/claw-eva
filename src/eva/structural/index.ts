/** claw-eva v2.6.0 — structural contract checker module surface. */
export * from "./types";
export { parseUnifiedDiff } from "./diff_parser";
export { checkStructuralContract } from "./contract_checker";
export { aggregateRisk, contractRiskScore } from "./aggregate";
export {
  SEVERITY_WEIGHT,
  CONFIDENCE_FLOOR,
  RISK_SCORE_CAP,
  HUMAN_REVIEW_THRESHOLD_DEFAULT,
  UNAVAILABLE_QUALITY_SCORE,
} from "./constants";
