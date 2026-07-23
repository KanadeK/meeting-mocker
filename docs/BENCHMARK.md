# Benchmark

The benchmark runs the deterministic parser and artifact generator against all repository-bundled
examples with a fixed clock. It records machine, Node version, sample size, iterations, median,
and p95 latency.

Run:

```bash
npm run benchmark
```

Release results are recorded after the domain implementation is complete.
