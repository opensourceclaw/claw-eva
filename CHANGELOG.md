# Changelog

## [2.0.0] - 2026-08-01

### Added
- **Capability Layer** — `IEvaluationCapability` interface for OpenClaw Runtime
  - `evaluate(spec, options?)` — Full 5-stage evaluation pipeline
  - `score(trace, expectedPatch?)` — Score an execution trace (0-1)
  - `compare(traceA, traceB)` — A/B comparison
  - `dispose()` — Resource cleanup
- **EvaluationCapability** class wrapping all 5 evaluation stages

### Changed
- All v1.0.1 public API remains backward-compatible

## [1.0.1] - 2026-07-01

- Initial release
