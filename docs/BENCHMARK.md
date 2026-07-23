# Benchmark

The benchmark measures the pure deterministic parser and artifact generator. File reads and
process startup are outside the measured region.

## v0.1.0 result

Run date: 2026-07-23

| Dimension            | Value                                      |
| -------------------- | ------------------------------------------ |
| CPU                  | Intel Core i9-14900HX                      |
| Logical cores        | 32                                         |
| Operating system     | Windows 10.0.26200                         |
| Runtime              | Node.js v24.18.0                           |
| Examples             | 3 committed synthetic note files           |
| Combined input       | 2,042 bytes                                |
| Warmup               | 50 generations per example                 |
| Measured work        | 1,000 generations per example, 3,000 total |
| Median latency       | 0.230 ms                                   |
| p95 latency          | 0.477 ms                                   |
| Maximum latency      | 1.538 ms                                   |
| Aggregate throughput | 3,910.794 generations/second               |

Each call generated the complete validated project, including source ledger, roles, objects,
actions, constraints, questions, pages, forms, issues, and Given/When/Then criteria. The benchmark
used a fixed injected clock and executed examples sequentially in one Node.js process.

These numbers describe one local run on small v0.1.0 examples, not a cross-device service-level
promise. Browser rendering, IndexedDB, ZIP compression, and network delivery are not included.

## Reproduce

```bash
npm ci
npm run benchmark
npm run benchmark -- --json
```

The script is [scripts/benchmark.ts](../scripts/benchmark.ts). It contains no network calls and
uses only repository-bundled inputs.
