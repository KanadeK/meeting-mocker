import { execFile as execFileCallback } from "node:child_process";
import { createHash } from "node:crypto";
import { readFile, stat } from "node:fs/promises";
import { resolve } from "node:path";
import { promisify } from "node:util";

const execFile = promisify(execFileCallback);
const expectedIdentity = "KanadeK <121669563+KanadeK@users.noreply.github.com>";
const npmCommand = process.platform === "win32" ? process.execPath : "npm";
const npmPrefixArgs =
  process.platform === "win32" && process.env.npm_execpath ? [process.env.npm_execpath] : [];

async function run(command: string, args: string[]): Promise<string> {
  const { stdout, stderr } = await execFile(command, args, {
    cwd: resolve("."),
    encoding: "utf8",
    maxBuffer: 20 * 1024 * 1024,
  });
  if (stdout.trim()) process.stdout.write(stdout);
  if (stderr.trim()) process.stderr.write(stderr);
  return stdout;
}

async function requireCleanWorktree(stage: string): Promise<void> {
  const { stdout } = await execFile("git", ["status", "--porcelain"], { encoding: "utf8" });
  if (stdout.trim()) throw new Error(`Worktree is not clean ${stage}:\n${stdout}`);
}

const packageMetadata = JSON.parse(await readFile(resolve("package.json"), "utf8")) as {
  name: string;
  version: string;
};
const version = packageMetadata.version;
const expectedAssets = [
  `${packageMetadata.name}-v${version}-web-static.zip`,
  `${packageMetadata.name}-v${version}-portable-ecommerce-refund.zip`,
  `${packageMetadata.name}-v${version}-portable-event-registration.zip`,
  `${packageMetadata.name}-v${version}-portable-team-leave.zip`,
];

await requireCleanWorktree("before release checks");

const [changelog, readme, engine, screenshotStatus] = await Promise.all([
  readFile(resolve("CHANGELOG.md"), "utf8"),
  readFile(resolve("README.md"), "utf8"),
  readFile(resolve("src/domain/engine.ts"), "utf8"),
  stat(resolve("docs/assets/meeting-mocker-workbench.png")).catch(() => undefined),
]);
if (!changelog.includes(`## [${version}]`)) {
  throw new Error(`CHANGELOG.md has no ${version} release entry.`);
}
if (!readme.includes(`v${version}`) || !engine.includes(`productVersion: "${version}"`)) {
  throw new Error("Version values do not agree across package, README, and domain model.");
}
if (!screenshotStatus?.isFile() || screenshotStatus.size < 10_000) {
  throw new Error("The CI-generated product screenshot is missing or unexpectedly small.");
}
if (process.env.GITHUB_REF_NAME && process.env.GITHUB_REF_NAME !== `v${version}`) {
  throw new Error(`Tag ${process.env.GITHUB_REF_NAME} does not match package version v${version}.`);
}

const forbiddenMarkers = [
  "TO" + "DO",
  "FIX" + "ME",
  "Not" + "Implemented",
  "place" + "holder",
  "coming " + "soon",
  "lorem " + "ipsum",
];
const { stdout: trackedOutput } = await execFile("git", ["ls-files", "-z"], {
  encoding: "buffer",
});
const trackedFiles = trackedOutput.toString("utf8").split("\0").filter(Boolean);
const markerFindings: string[] = [];
for (const filePath of trackedFiles) {
  const bytes = await readFile(filePath);
  if (bytes.includes(0)) continue;
  const text = bytes.toString("utf8");
  for (const marker of forbiddenMarkers) {
    if (text.toLowerCase().includes(marker.toLowerCase())) {
      markerFindings.push(`${filePath}: ${marker}`);
    }
  }
}
if (markerFindings.length > 0) {
  throw new Error(`Unfinished markers found:\n${markerFindings.join("\n")}`);
}

const { stdout: authorOutput } = await execFile("git", ["log", "--format=%an <%ae>|%cn <%ce>"], {
  encoding: "utf8",
});
for (const identityLine of authorOutput.trim().split(/\r?\n/)) {
  const [author, committer] = identityLine.split("|");
  if (author !== expectedIdentity || committer !== expectedIdentity) {
    throw new Error(`Unexpected commit identity: ${identityLine}`);
  }
}
const { stdout: bodyOutput } = await execFile("git", ["log", "--format=%B"], {
  encoding: "utf8",
});
if (/^Co-authored-by:/im.test(bodyOutput)) {
  throw new Error("Co-author trailers are not permitted in this release history.");
}

await run(npmCommand, [...npmPrefixArgs, "run", "scan:secrets"]);
await run(npmCommand, [...npmPrefixArgs, "run", "verify"]);

const checksumFile = resolve("dist-release", "SHA256SUMS.txt");
const checksumText = await readFile(checksumFile, "utf8");
const checksumLines = checksumText.trim().split(/\r?\n/);
if (checksumLines.length !== expectedAssets.length) {
  throw new Error("SHA256SUMS.txt does not list the expected release assets.");
}
const listedAssets = new Set<string>();
for (const line of checksumLines) {
  const match = line.match(/^([a-f0-9]{64}) {2}(.+)$/);
  if (!match?.[1] || !match[2]) throw new Error(`Invalid checksum line: ${line}`);
  const bytes = await readFile(resolve("dist-release", match[2]));
  const actual = createHash("sha256").update(bytes).digest("hex");
  if (actual !== match[1]) throw new Error(`Checksum mismatch for ${match[2]}.`);
  listedAssets.add(match[2]);
}
for (const expectedAsset of expectedAssets) {
  if (!listedAssets.has(expectedAsset)) throw new Error(`Missing release asset ${expectedAsset}.`);
}

await requireCleanWorktree("after release checks");
console.log(
  `Release check passed for v${version}: tests, assets, checksums, secrets, markers, and authors.`,
);
