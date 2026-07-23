import { execFile as execFileCallback } from "node:child_process";
import { readFile } from "node:fs/promises";
import { promisify } from "node:util";

const execFile = promisify(execFileCallback);
const { stdout } = await execFile("git", ["ls-files", "-z"], {
  encoding: "buffer",
  maxBuffer: 10 * 1024 * 1024,
});
const trackedFiles = stdout.toString("utf8").split("\0").filter(Boolean);

const forbiddenTrackedNames = trackedFiles.filter(
  (filePath) =>
    /(?:^|\/)\.env(?:\.|$)/i.test(filePath) && !filePath.toLowerCase().endsWith(".env.example"),
);
if (forbiddenTrackedNames.length > 0) {
  throw new Error(`Tracked environment files are forbidden: ${forbiddenTrackedNames.join(", ")}`);
}

const patterns = [
  {
    label: "private key",
    expression: new RegExp("-----BEGIN " + "(?:RSA |EC |OPENSSH )?PRIVATE KEY-----", "g"),
  },
  { label: "AWS access key", expression: /\bAKIA[A-Z0-9]{16}\b/g },
  { label: "GitHub token", expression: /\bgh[pousr]_[A-Za-z0-9]{20,}\b/g },
  { label: "provider token", expression: /\bsk-[A-Za-z0-9_-]{20,}\b/g },
  { label: "bearer credential", expression: /\bBearer\s+[A-Za-z0-9._~+/=-]{20,}\b/gi },
] as const;
const syntheticFixturePath = "tests/unit/privacy.test.ts";
const findings: string[] = [];
let scannedTextFiles = 0;

for (const filePath of trackedFiles) {
  const bytes = await readFile(filePath);
  if (bytes.includes(0)) continue;
  const text = bytes.toString("utf8");
  scannedTextFiles += 1;
  for (const pattern of patterns) {
    pattern.expression.lastIndex = 0;
    for (const match of text.matchAll(pattern.expression)) {
      if (filePath === syntheticFixturePath && pattern.label !== "private key") continue;
      const line = text.slice(0, match.index).split(/\r?\n/).length;
      findings.push(`${filePath}:${line} ${pattern.label}`);
    }
  }
}

if (findings.length > 0) {
  throw new Error(`Potential secrets found:\n${findings.join("\n")}`);
}

console.log(`Secret scan passed for ${scannedTextFiles} tracked text files.`);
