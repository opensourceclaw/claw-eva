#!/usr/bin/env node
/**
 * claw-eva v2.4.0 — Performance Baseline
 *
 * Paths:
 *   1. Plugin cold load  — require(compiled openclaw_plugin/index.js) + new + initialize (10 subprocess samples)
 *   2. Tool call         — eva_execute (evaluate full pipeline, 20 in-process samples)
 *
 * Usage: node scripts/perf-baseline.mjs
 * No new npm dependencies (node:child_process / node:perf_hooks / tsc from devDeps).
 */

import { execFileSync } from "node:child_process";
import { performance } from "node:perf_hooks";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const PLUGIN_TS = path.join(ROOT, "openclaw_plugin", "index.ts");

function stats(samples) {
  const sorted = [...samples].sort((a, b) => a - b);
  const mean = samples.reduce((a, b) => a + b, 0) / samples.length;
  const q = (p) => sorted[Math.min(sorted.length - 1, Math.ceil(p * sorted.length) - 1)];
  return {
    n: samples.length,
    meanMs: Number(mean.toFixed(3)),
    p95Ms: Number(q(0.95).toFixed(3)),
    p99Ms: Number(q(0.99).toFixed(3)),
    minMs: Number(sorted[0].toFixed(3)),
    maxMs: Number(sorted[sorted.length - 1].toFixed(3)),
  };
}

function runNode(code, cwd = ROOT) {
  return execFileSync(process.execPath, ["-e", `(async () => {\n${code}\n})().catch((e) => { console.error(e); process.exit(1); });`], {
    cwd, encoding: "utf-8", stdio: ["ignore", "pipe", "pipe"],
  }).trim();
}

// Compile openclaw_plugin/index.ts (not in tsconfig include) to a tmp dir.
function compilePlugin() {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), "perf-plugin-"));
  execFileSync("npx", ["tsc", PLUGIN_TS, "--outDir", out, "--module", "commonjs",
    "--target", "es2022", "--moduleResolution", "node", "--esModuleInterop",
    "--skipLibCheck", "--strict", "false"], { cwd: ROOT, stdio: "ignore" });
  const entry = path.join(out, "openclaw_plugin", "index.js");
  if (!fs.existsSync(entry)) throw new Error(`compiled plugin entry missing: ${entry}`);
  return entry;
}

function measureColdLoad(entry, n = 10) {
  const code = `
    const t0 = performance.now();
    const mod = require(${JSON.stringify(entry)});
    const Plugin = mod.default ?? mod.EvaluationPlugin;
    if (!Plugin) { console.error("no plugin class found"); process.exit(1); }
    const plugin = new Plugin();
    await plugin.initialize({});
    console.log(Number((performance.now() - t0).toFixed(3)));
  `;
  const samples = [];
  for (let i = 0; i < n; i++) samples.push(Number(runNode(code)));
  return samples;
}

function measureTools(entry) {
  const code = `
    const mod = require(${JSON.stringify(entry)});
    const Plugin = mod.default ?? mod.EvaluationPlugin;
    const plugin = new Plugin();
    await plugin.initialize({});

    const spec = { id: "perf-" + Date.now(), description: "perf baseline", difficulty: "easy", tags: ["perf"] };
    const opts = { availableTools: ["read_file", "write_file", "search", "bash"], permissions: ["filesystem", "network"] };

    // warmup
    await plugin.evaluate(spec, opts);

    let samples = [];
    for (let i = 0; i < 20; i++) {
      const t0 = performance.now();
      await plugin.evaluate(spec, opts);
      samples.push(performance.now() - t0);
    }
    const sorted = [...samples].sort((a, b) => a - b);
    const mean = samples.reduce((a, b) => a + b, 0) / samples.length;
    const q = (p) => sorted[Math.min(sorted.length - 1, Math.ceil(p * sorted.length) - 1)];
    console.log(JSON.stringify({ n: 20, meanMs: Number(mean.toFixed(3)), p95Ms: Number(q(0.95).toFixed(3)), p99Ms: Number(q(0.99).toFixed(3)), minMs: Number(sorted[0].toFixed(3)), maxMs: Number(sorted[sorted.length - 1].toFixed(3)) }));
  `;
  return { eva_execute: JSON.parse(runNode(code)) };
}

function main() {
  console.log("=== claw-eva Performance Baseline ===\n");
  console.log(`Environment: ${process.platform} / Node ${process.version}`);
  const entry = compilePlugin();
  console.log("[1/2] Plugin cold load (10 subprocess samples) ...");
  const load = stats(measureColdLoad(entry));
  console.log(`      mean=${load.meanMs}ms p95=${load.p95Ms}ms p99=${load.p99Ms}ms`);
  console.log("[2/2] eva_execute (20 in-process samples) ...");
  const tools = measureTools(entry);
  for (const [k, v] of Object.entries(tools)) console.log(`      ${k}: mean=${v.meanMs}ms p95=${v.p95Ms}ms p99=${v.p99Ms}ms`);

  const result = {
    generatedAt: new Date().toISOString(),
    environment: { platform: process.platform, arch: process.arch, node: process.version, cpus: os.cpus().length },
    paths: { pluginColdLoad: load, tools },
  };
  fs.rmSync(path.dirname(entry), { recursive: true, force: true });
  console.log("\n=== JSON ===\n" + JSON.stringify(result, null, 2));
  return result;
}

main();
