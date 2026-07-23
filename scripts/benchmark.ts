import { readFile } from "node:fs/promises";
import { cpus, platform, release } from "node:os";
import { resolve } from "node:path";

import { generateProject } from "../src/domain/index";

const exampleNames = ["ecommerce-refund", "team-leave", "event-registration"] as const;
const iterationsPerExample = 1_000;
const warmupIterations = 50;
const fixedNow = () => "2026-07-23T00:00:00.000Z";

interface BenchmarkResult {
  machine: {
    cpu: string;
    logicalCores: number;
    node: string;
    os: string;
  };
  dataset: {
    examples: number;
    inputBytes: number;
    iterationsPerExample: number;
    totalIterations: number;
  };
  latencyMilliseconds: {
    median: number;
    p95: number;
    maximum: number;
  };
  throughputPerSecond: number;
}

function percentile(sortedValues: number[], fraction: number): number {
  const index = Math.min(sortedValues.length - 1, Math.ceil(sortedValues.length * fraction) - 1);
  return sortedValues[index] ?? 0;
}

function round(value: number): number {
  return Number(value.toFixed(3));
}

const examples = await Promise.all(
  exampleNames.map(async (name) => readFile(resolve("examples", `${name}.md`), "utf8")),
);

for (const notes of examples) {
  for (let index = 0; index < warmupIterations; index += 1) {
    generateProject(notes, { now: fixedNow });
  }
}

const durations: number[] = [];
const suiteStart = performance.now();
for (const notes of examples) {
  for (let index = 0; index < iterationsPerExample; index += 1) {
    const start = performance.now();
    generateProject(notes, { now: fixedNow });
    durations.push(performance.now() - start);
  }
}
const suiteDuration = performance.now() - suiteStart;
durations.sort((left, right) => left - right);

const cpu = cpus()[0]?.model.trim() || "Unknown CPU";
const result: BenchmarkResult = {
  machine: {
    cpu,
    logicalCores: cpus().length,
    node: process.version,
    os: `${platform()} ${release()}`,
  },
  dataset: {
    examples: examples.length,
    inputBytes: examples.reduce((total, notes) => total + Buffer.byteLength(notes), 0),
    iterationsPerExample,
    totalIterations: durations.length,
  },
  latencyMilliseconds: {
    median: round(percentile(durations, 0.5)),
    p95: round(percentile(durations, 0.95)),
    maximum: round(durations.at(-1) ?? 0),
  },
  throughputPerSecond: round((durations.length / suiteDuration) * 1_000),
};

if (process.argv.includes("--json")) {
  console.log(JSON.stringify(result, null, 2));
} else {
  console.log("Meeting Mocker deterministic generation benchmark");
  console.log(`Machine: ${result.machine.cpu} (${result.machine.logicalCores} logical cores)`);
  console.log(`Runtime: ${result.machine.node} on ${result.machine.os}`);
  console.log(
    `Dataset: ${result.dataset.examples} examples, ${result.dataset.inputBytes} input bytes, ${result.dataset.totalIterations} measured generations`,
  );
  console.log(
    `Latency: median ${result.latencyMilliseconds.median} ms, p95 ${result.latencyMilliseconds.p95} ms, max ${result.latencyMilliseconds.maximum} ms`,
  );
  console.log(`Throughput: ${result.throughputPerSecond} generations/second`);
}
