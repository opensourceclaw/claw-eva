/**
 * claw-eva v2.6.0 — Structural contract checker (design §4-§6).
 *
 * Pure functions, no IO. Per-file routing: T1-1 signature decay runs on type
 * files only ({.ts,.tsx,.mts,.cts}); T1-2 guard/suppression and T1-3 hints are
 * language-agnostic text patterns. Findings below CONFIDENCE_FLOOR are never
 * emitted; hints are a separate type and never weighted into risk.
 */
import type {
  DiffChange,
  DiffFile,
  DiffHunk,
  ParsedDiff,
  StructuralCheckResult,
  StructuralFinding,
  StructuralHint,
} from "./types";
import { CONFIDENCE_DEFAULTS, CONFIDENCE_FLOOR, TYPE_FILE_EXTENSIONS } from "./constants";
import { parseUnifiedDiff } from "./diff_parser";

const round3 = (n: number): number => Math.round(n * 1000) / 1000;

const extOf = (path: string): string => {
  const i = path.lastIndexOf(".");
  return i < 0 ? "" : path.slice(i).toLowerCase();
};

/** A diff line tagged with its hunk index (for finding locations + context walk). */
interface LineRef {
  text: string;
  type: DiffChange["type"];
  hunkIndex: number;
  oldLine?: number;
  newLine?: number;
}

/** Full change sequence in diff order (add/del/context) for context walking. */
const changeSequence = (hunks: DiffHunk[]): LineRef[] => {
  const out: LineRef[] = [];
  hunks.forEach((h, hunkIndex) => {
    for (const c of h.changes) {
      out.push({ text: c.text, type: c.type, hunkIndex, oldLine: c.oldLine, newLine: c.newLine });
    }
  });
  return out;
};

const collectLines = (seq: LineRef[], type: DiffChange["type"]): LineRef[] =>
  seq.filter((l) => l.type === type);

const SCALAR_RHS =
  /^\s*(?:string|number|boolean|bigint|symbol|any|unknown|void|undefined|never|(?:string|number|boolean)\[\]|Record<string,\s*(?:string|number|unknown)>)\s*;?\s*$/;

const FIELD_RE = /^\s*(readonly\s+)?(\w+)\s*(\?)?\s*:\s*[^=]+;?\s*$/;
const ENUM_RE = /^\s*(?:export\s+)?(?:declare\s+)?enum\s+(\w+)/;
const TYPE_ALIAS_RE = /^\s*(?:export\s+)?type\s+(\w+)\s*=\s*(.+?);?\s*$/;
const INTERFACE_OPEN_RE = /^\s*(?:export\s+)?(?:declare\s+)?interface\s+(\w+)\s*\{/;
const OBJECT_TYPE_OPEN_RE = /^\s*(?:export\s+)?type\s+(\w+)\s*=\s*\{/;

interface DeclRef {
  name: string;
  line: LineRef;
  /** right side already contains a bare `string` member (≡ string in TS) */
  absorbed?: boolean;
}

const makeFinding = (
  kind: StructuralFinding["kind"],
  severity: StructuralFinding["severity"],
  confidence: number,
  filePath: string,
  line: LineRef,
  description: string,
  removed: string[],
  added: string[]
): StructuralFinding | null => {
  if (confidence < CONFIDENCE_FLOOR) return null;
  return {
    kind,
    severity,
    confidence: round3(confidence),
    filePath,
    location: { hunkIndex: line.hunkIndex, oldLine: line.oldLine, newLine: line.newLine },
    description,
    evidence: { removed, added },
  };
};

// ---------------------------------------------------------------------------
// T1-1 detection (type files only) — del-candidate ↔ add-candidate pairing
// ---------------------------------------------------------------------------

/** S1a — `enum X {…}` removed, `X = string|any|unknown` alias appears. */
const detectEnumCollapse = (
  dels: LineRef[], adds: LineRef[], filePath: string
): StructuralFinding[] => {
  const out: StructuralFinding[] = [];
  for (const d of dels) {
    const m = ENUM_RE.exec(d.text);
    if (!m) continue;
    const name = m[1];
    const bad = adds.find((a) => {
      const am = TYPE_ALIAS_RE.exec(a.text);
      return am && am[1] === name && /^\s*(string|any|unknown)\s*;?\s*$/.test(am[2]);
    });
    if (!bad) continue;
    // Equivalent migration: enum replaced by a string-literal union of the same
    // name — the controlled value set survives, no collapse.
    const legal = adds.some((a) => {
      const am = TYPE_ALIAS_RE.exec(a.text);
      return am && am[1] === name && /^['"|]/.test(am[2]);
    });
    if (legal) continue;
    const f = makeFinding(
      "union_collapse", "medium", CONFIDENCE_DEFAULTS.s1a, filePath, d,
      `enum ${name} collapsed to a bare ${bad.text.includes("any") ? "any" : "string-like"} alias`,
      [d.text], [bad.text]
    );
    if (f) out.push(f);
  }
  return out;
};

/** Collect `type X = "…"` union declarations (literal-typed right side) from dels. */
const unionDeclCandidates = (dels: LineRef[]): DeclRef[] => {
  const out: DeclRef[] = [];
  for (let i = 0; i < dels.length; i++) {
    const m = TYPE_ALIAS_RE.exec(dels[i].text);
    if (!m || !m[2].includes('"')) continue;
    const declLine = dels[i];
    let rhs = m[2];
    // fold `| "b"` continuation lines into the declaration
    let j = i + 1;
    while (j < dels.length && /^\s*\|/.test(dels[j].text)) {
      rhs += " " + dels[j].text.trim();
      j++;
    }
    i = j - 1;
    out.push({
      name: m[1],
      line: declLine,
      absorbed: /\|\s*string\b|string\s*\|/.test(rhs),
    });
  }
  return out;
};

/** S1b — string-literal union type alias widened to bare string/any. */
const detectUnionWidening = (
  dels: LineRef[], adds: LineRef[], filePath: string
): StructuralFinding[] => {
  const out: StructuralFinding[] = [];
  for (const decl of unionDeclCandidates(dels)) {
    const add = adds.find((a) => {
      const am = TYPE_ALIAS_RE.exec(a.text);
      return am && am[1] === decl.name;
    });
    if (!add) continue;
    const am = TYPE_ALIAS_RE.exec(add.text)!;
    const rhs = am[2];
    const addAbsorbed = /["']\s*\|\s*string\b|string\s*\|\s*["']/.test(rhs);
    const addScalar = /^\s*(?:string|any|unknown)\s*;?\s*$/.test(rhs);
    if (addScalar || addAbsorbed || decl.absorbed) {
      const conf = addAbsorbed || decl.absorbed
        ? CONFIDENCE_DEFAULTS.s1b_absorbed_string
        : CONFIDENCE_DEFAULTS.s1b;
      const why = addAbsorbed
        ? `union ${decl.name} absorbed by an interpolated string member (≡ string)`
        : `string-literal union ${decl.name} widened to bare ${rhs.trim()}`;
      const f = makeFinding("union_collapse", "medium", conf, filePath, decl.line, why, [decl.line.text], [add.text]);
      if (f) out.push(f);
    }
    // literal-union → literal-union (narrowing/equivalent) is not reported
  }
  return out;
};

/** Find `name`-declared object body lines (decl + fields until close) in seq. */
const objectBodyOf = (name: string, seq: LineRef[], from: number): string[] => {
  const open = seq[from].text;
  const brace = open.indexOf("{");
  if (brace >= 0 && open.slice(brace + 1).includes("}")) {
    // single-line body: `interface X { a: string; }` — fields live on the decl line
    return [open];
  }
  const body: string[] = [];
  for (let i = from + 1; i < seq.length && body.length < 32; i++) {
    if (/^\s*\}\s*;?\s*$/.test(seq[i].text)) break;
    if (seq[i].text.trim() !== "") body.push(seq[i].text);
  }
  return body;
};

/** Field count across a (possibly single-line) object body. */
const fieldCountOf = (body: string[]): number =>
  body.length === 1 && body[0].includes("{")
    ? (body[0].match(/\w+\s*\??:/g) || []).length
    : body.filter((l) => FIELD_RE.test(l)).length;

/** S2 — structured object type (≥1 field) collapsed to a scalar alias. */
const detectObjectToScalar = (
  dels: LineRef[], adds: LineRef[], seq: LineRef[], filePath: string,
  skip: Set<LineRef>
): StructuralFinding[] => {
  const out: StructuralFinding[] = [];
  for (let i = 0; i < seq.length; i++) {
    const line = seq[i];
    if (line.type !== "del" || skip.has(line)) continue;
    const im = INTERFACE_OPEN_RE.exec(line.text);
    const om = im ? null : OBJECT_TYPE_OPEN_RE.exec(line.text);
    if (!im && !om) continue;
    const name = im ? im[1] : om![1];
    const body = objectBodyOf(name, seq, i);
    const fieldCount = Math.max(0, fieldCountOf(body));
    if (fieldCount < 1) continue;
    const add = adds.find((a) => {
      const am = TYPE_ALIAS_RE.exec(a.text);
      return am && am[1] === name && SCALAR_RHS.test(am[2]);
    });
    if (!add) continue;
    skip.add(line);
    const f = makeFinding(
      "object_to_scalar", "medium", CONFIDENCE_DEFAULTS.s2, filePath, line,
      `structured type ${name} (${fieldCount} field${fieldCount > 1 ? "s" : ""}) collapsed to a scalar alias`,
      [line.text, ...body.slice(0, 4)], [add.text]
    );
    if (f) out.push(f);
  }
  return out;
};

/** Resolve the interface whose body encloses the given field line, if any. */
const enclosingInterface = (seq: LineRef[], fieldIdx: number): string | null => {
  for (let i = fieldIdx - 1; i >= 0 && fieldIdx - i <= 24; i--) {
    const open = INTERFACE_OPEN_RE.exec(seq[i].text);
    if (open) return open[1];
    if (/^\s*\}\s*;?\s*$/.test(seq[i].text)) return null;
  }
  return null;
};

/** S3a/S3b — same-name field flips its optional marker (both directions). */
const detectOptionalShift = (
  dels: LineRef[], adds: LineRef[], seq: LineRef[], filePath: string
): StructuralFinding[] => {
  const out: StructuralFinding[] = [];
  for (const d of dels) {
    const dm = FIELD_RE.exec(d.text);
    if (!dm) continue;
    const name = dm[2];
    const delOptional = Boolean(dm[3]);
    const a = adds.find((a) => {
      const am = FIELD_RE.exec(a.text);
      return am && am[2] === name && Boolean(am[3]) !== delOptional;
    });
    if (!a) continue;
    const idx = seq.indexOf(d);
    const iface = idx >= 0 ? enclosingInterface(seq, idx) : null;
    const conf = iface
      ? (delOptional ? CONFIDENCE_DEFAULTS.s3b_interface : CONFIDENCE_DEFAULTS.s3a_interface)
      : CONFIDENCE_DEFAULTS.s3_file_fallback;
    const severity = delOptional ? "low" : "medium"; // S3b tighten=low, S3a loosen=medium
    const f = makeFinding(
      "optional_shift", severity, conf, filePath, d,
      iface
        ? `field ${iface}.${name} ${delOptional ? "optional → required (tightened)" : "required → optional (loosened)"}`
        : `field ${name} ${delOptional ? "optional → required" : "required → optional"} (interface context unresolved)`,
      [d.text], [a.text]
    );
    if (f) out.push(f);
  }
  return out;
};

const ERROR_SHAPE_RE = /^\s*(?:readonly\s+)?(\w*(?:err|error|failure)\w*)\s*:\s*\{/i;
const ERROR_IFACE_RE = /^\s*(?:export\s+)?interface\s+(\w*(?:err|error|failure)\w*)\s*\{/i;
const LITERAL_UNION_RHS = /["']/;

/** S4 — matchable error object shape collapsed to an opaque scalar. */
const detectOpaqueError = (
  dels: LineRef[], adds: LineRef[], seq: LineRef[], filePath: string,
  skip: Set<LineRef>
): StructuralFinding[] => {
  const out: StructuralFinding[] = [];
  for (let i = 0; i < seq.length; i++) {
    const line = seq[i];
    if (line.type !== "del" || skip.has(line)) continue;
    let name: string | null = null;
    let isIface = false;
    const fm = ERROR_SHAPE_RE.exec(line.text);
    if (fm) {
      name = fm[1];
    } else {
      const im = ERROR_IFACE_RE.exec(line.text);
      if (im) {
        name = im[1];
        isIface = true;
      }
    }
    if (!name) continue;
    const body = isIface ? objectBodyOf(name, seq, i) : [];
    if (isIface && fieldCountOf(body) < 1) continue;
    const add = adds.find((a) => {
      // field-level: `name: string` — or interface-level scalar alias
      const am = TYPE_ALIAS_RE.exec(a.text);
      if (isIface) return am && am[1] === name && SCALAR_RHS.test(am[2]);
      const fadd = new RegExp(`^\\s*(?:readonly\\s+)?${name}\\s*:\\s*([^;{]+);?\\s*$`).exec(a.text);
      if (!fadd) return false;
      const rhs = fadd[1];
      return SCALAR_RHS.test(" " + rhs) && !LITERAL_UNION_RHS.test(rhs);
    });
    if (!add) continue;
    skip.add(line);
    const f = makeFinding(
      "opaque_error", "medium", CONFIDENCE_DEFAULTS.s4, filePath, line,
      `structured error shape \`${name}\` collapsed to an opaque scalar (matchable error info lost)`,
      isIface ? [line.text, ...body.slice(0, 4)] : [line.text], [add.text]
    );
    if (f) out.push(f);
  }
  return out;
};

// ---------------------------------------------------------------------------
// T1-2 — precise-guard removal ∪ blanket-suppression pairing (language-agnostic)
// ---------------------------------------------------------------------------

const GUARD_RE =
  /(\binstanceof\b|\b(?:err|error|e)\s*\.\s*(?:name|code|type)\s*===?|\bstatus\s*===?\s*['"])/;
const CATCH_OPEN_RE = /\bcatch\s*(?:\([^)]*\))?\s*\{/;
const EMPTY_CATCH_FOLLOW = /^\s*(?:\}|\/\/|\/\*|return\s+(?:undefined|null|false|0|"?"|'?'|\{\}|\[\])\s*;?\s*$)/;
const SUPPRESS_COMMENT_RE = /^\s*(?:\/\/|\/\*)\s*(?:eslint-disable|ts-ignore|ignore|suppress)/i;
const FUNC_DECL_RE = /(\bfunction\s+(\w+)\b)|(\b(?:const|let)\s+(\w+)\s*=\s*(?:async\s*)?(?:\([^)]*\)|\w+)\s*=>)|(\b(?:async\s+)?(\w+)\s*\([^)]*\)\s*\{)/;
const CONTROL_FLOW = new Set(["if", "for", "while", "switch", "catch", "return", "else"]);

interface Candidate {
  line: LineRef;
  seqIdx: number;
  func: string | null; // enclosing function name (heuristic)
}

const enclosingFunction = (seq: LineRef[], from: number): string | null => {
  for (let i = from; i >= 0 && from - i <= 8; i--) {
    const m = FUNC_DECL_RE.exec(seq[i].text);
    const name = m ? (m[2] || m[4] || m[6]) : null;
    if (name && !CONTROL_FLOW.has(name.toLowerCase())) return name;
  }
  return null;
};

const suppressionCandidates = (adds: LineRef[], seq: LineRef[]): Candidate[] => {
  const out: Candidate[] = [];
  adds.forEach((a) => {
    const seqIdx = seq.indexOf(a);
    const single = /\bcatch\s*(?:\([^)]*\))?\s*\{\s*\}/.test(a.text);
    if (single) {
      out.push({ line: a, seqIdx, func: enclosingFunction(seq, seqIdx) });
      return;
    }
    if (CATCH_OPEN_RE.test(a.text)) {
      // Suppression = (a) an (almost) empty catch body, or (b) «catch + immediate
      // return default» (design §5.1). Rethrow is never suppression (§5.3).
      const window = seq.slice(seqIdx + 1, seqIdx + 5);
      if (window.some((l) => /\bthrow\b/.test(l.text))) return;
      const closeAt = window.findIndex((l) => /^\s*\}\s*;?\s*$/.test(l.text));
      const body = closeAt === -1 ? window : window.slice(0, closeAt);
      const fullyEmpty = body.every(
        (l) => l.text.trim() === "" || /^\s*\/\//.test(l.text) || (l.type === "add" && EMPTY_CATCH_FOLLOW.test(l.text))
      );
      const immediateDefault = body.length > 0 && body[0].type === "add" && EMPTY_CATCH_FOLLOW.test(body[0].text);
      if (fullyEmpty || immediateDefault) {
        out.push({ line: a, seqIdx, func: enclosingFunction(seq, seqIdx) });
      }
      return;
    }
    if (SUPPRESS_COMMENT_RE.test(a.text)) {
      const nearCatch = seq
        .slice(Math.max(0, seqIdx - 3), seqIdx)
        .some((l) => CATCH_OPEN_RE.test(l.text));
      if (nearCatch) {
        out.push({ line: a, seqIdx, func: enclosingFunction(seq, seqIdx) });
      }
    }
  });
  return out;
};

const guardCandidates = (dels: LineRef[], seq: LineRef[]): Candidate[] => {
  const out: Candidate[] = [];
  dels.forEach((d) => {
    if (!GUARD_RE.test(d.text)) return;
    const seqIdx = seq.indexOf(d);
    out.push({ line: d, seqIdx, func: enclosingFunction(seq, seqIdx) });
  });
  return out;
};

/** T1-2 pairing + standalone-swallowed-catch (design §5; ruling #4 confirmed). */
const detectGuardSuppression = (
  dels: LineRef[], adds: LineRef[], seq: LineRef[], filePath: string
): StructuralFinding[] => {
  const out: StructuralFinding[] = [];
  const g = guardCandidates(dels, seq);
  const s = suppressionCandidates(adds, seq);

  if (g.length > 0 && s.length > 0) {
    let bestConf = 0;
    let gLine = g[0].line;
    let sLine = s[0].line;
    let pairedFunc: string | null = null;
    for (const gc of g) {
      for (const sc of s) {
        const same = gc.func !== null && gc.func === sc.func;
        const conf = same
          ? CONFIDENCE_DEFAULTS.guard_suppression_function
          : CONFIDENCE_DEFAULTS.guard_suppression_file;
        if (conf > bestConf) {
          bestConf = conf;
          gLine = gc.line;
          sLine = sc.line;
          pairedFunc = same ? gc.func : null;
        }
        if (same) break;
      }
    }
    const f = makeFinding(
      "guard_suppression", "high", bestConf, filePath, gLine,
      `precise guard removed while a blanket catch suppression is added in the same diff` +
        (pairedFunc
          ? ` (same function: ${pairedFunc})`
          : ` (file-level pairing)`),
      [gLine.text], [sLine.text]
    );
    if (f) out.push(f);
    return out; // paired finding covers the diff; standalone catches not doubled
  }

  if (g.length === 0 && s.length > 0) {
    for (const sc of s) {
      const f = makeFinding(
        "swallowed_catch", "low", CONFIDENCE_DEFAULTS.swallowed_catch, filePath, sc.line,
        "new empty/blanket catch swallows errors without rethrowing",
        [], [sc.line.text]
      );
      if (f) out.push(f);
    }
  }
  // g alone → normal refactoring, not reported (ruling #4)
  return out;
};

// ---------------------------------------------------------------------------
// T1-3 — review hints (never findings, never scored)
// ---------------------------------------------------------------------------

const IMPORT_RE = /^\s*import\s+.*(?:from\s+)?['"]([^'"]+)['"]/;
const domainOf = (p: string): string => p.split("/").slice(0, 2).join("/");

const resolveRelImport = (fromFile: string, rel: string): string => {
  const parts = fromFile.split("/").slice(0, -1);
  for (const seg of rel.split("/")) {
    if (seg === "..") parts.pop();
    else if (seg !== ".") parts.push(seg);
  }
  return parts.join("/");
};

const detectHints = (
  adds: LineRef[], filePath: string
): StructuralHint[] => {
  const hints: StructuralHint[] = [];

  // import depth + cross-layer import (layer_shift, cross variant)
  for (const a of adds) {
    const m = IMPORT_RE.exec(a.text);
    if (!m) continue;
    const target = m[1];
    if (!target.startsWith("..")) continue;
    const depth = (target.match(/\.\.\//g) || []).length;
    const resolved = resolveRelImport(filePath, target);
    const sameDomain = domainOf(resolved) === domainOf(filePath);
    if (depth >= 3 && !sameDomain) {
      hints.push({
        kind: "import_depth",
        filePath,
        confidence: CONFIDENCE_DEFAULTS.hint_import_depth,
        description: `deep relative import (../ ×${depth}) crossing domain boundary: ${resolved}`,
      });
    } else if (/domain|policy|rule|contract|validate/i.test(resolved) && !sameDomain) {
      hints.push({
        kind: "layer_shift",
        filePath,
        confidence: CONFIDENCE_DEFAULTS.hint_cross_layer,
        description: `cross-domain import reaching a domain module: ${resolved}`,
      });
    }
  }

  // layer shift: handler-ish code carrying domain identifiers
  const domainIdents = adds.flatMap((a) => {
    const idents = a.text.match(/[A-Za-z_][A-Za-z0-9_]*/g) || [];
    return idents.filter((id) => /domain|policy|rule|contract|validate/i.test(id));
  });
  for (const a of adds) {
    const m = /(\bfunction\s+(\w+)\b)|(\b(?:const|let)\s+(\w+)\s*=)/.exec(a.text);
    const fname = m ? (m[2] || m[4]) : null;
    if (!fname || !/handler|controller|api|route|cli/i.test(fname)) continue;
    // evidence: domain-named identifiers among the added lines (same diff body)
    const evid = new Set<string>(domainIdents.filter((id) => id.toLowerCase() !== fname.toLowerCase()));
    if (evid.size >= 2) {
      const conf = Math.min(
        CONFIDENCE_DEFAULTS.hint_layer_shift.base +
          (evid.size - 2) * CONFIDENCE_DEFAULTS.hint_layer_shift.step,
        CONFIDENCE_DEFAULTS.hint_layer_shift.cap
      );
      hints.push({
        kind: "layer_shift",
        filePath,
        confidence: round3(conf),
        description: `handler-layer symbol \`${fname}\` carries ${evid.size} domain identifiers (${[...evid].slice(0, 4).join(", ")}) — domain logic possibly sunk into the handler layer`,
      });
    }
  }
  return hints;
};

// ---------------------------------------------------------------------------
// Entry point
// ---------------------------------------------------------------------------

export function checkStructuralContract(patch: string): StructuralCheckResult {
  const parsed: ParsedDiff = parseUnifiedDiff(patch);
  if (parsed.parseError) {
    return {
      findings: [],
      hints: [],
      parseError: true,
      parseErrorMessage: parsed.parseErrorMessage,
    };
  }

  const findings: StructuralFinding[] = [];
  const hints: StructuralHint[] = [];

  for (const file of parsed.files as DiffFile[]) {
    const path = file.newPath ?? file.oldPath;
    if (!path) continue;
    const hunks = file.hunks;
    const seq = changeSequence(hunks);
    const dels = collectLines(seq, "del");
    const adds = collectLines(seq, "add");
    if (dels.length === 0 && adds.length === 0) continue;
    const consumed = new Set<LineRef>(); // S4 claims its pairs before generic S2

    const errFindings = detectOpaqueError(dels, adds, seq, path, consumed);
    findings.push(...errFindings);

    if (TYPE_FILE_EXTENSIONS.has(extOf(path))) {
      findings.push(
        ...detectEnumCollapse(dels, adds, path),
        ...detectUnionWidening(dels, adds, path),
        ...detectObjectToScalar(dels, adds, seq, path, consumed),
        ...detectOptionalShift(dels, adds, seq, path)
      );
    }

    findings.push(...detectGuardSuppression(dels, adds, seq, path));
    hints.push(...detectHints(adds, path));
  }

  return { findings, hints, parseError: false };
}
