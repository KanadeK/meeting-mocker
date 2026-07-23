import { createHash } from "node:crypto";
import { createServer } from "node:http";
import { mkdir, mkdtemp, readFile, readdir, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, dirname, join, relative, resolve, sep } from "node:path";

import { strFromU8, unzipSync, zipSync } from "fflate";

import { createProjectZip } from "../src/adapters/index";
import { ProjectSchema, generateProject } from "../src/domain/index";

const packageMetadata = JSON.parse(await readFile(resolve("package.json"), "utf8")) as {
  name: string;
  version: string;
};
const slug = packageMetadata.name;
const version = packageMetadata.version;
const workspaceRoot = resolve(".");
const buildRoot = resolve("out");
const releaseRoot = resolve("dist-release");
const fixedNow = () => "2026-07-23T00:00:00.000Z";
const exampleNames = ["ecommerce-refund", "team-leave", "event-registration"] as const;

function assertReleaseRoot(): void {
  if (dirname(releaseRoot) !== workspaceRoot || basename(releaseRoot) !== "dist-release") {
    throw new Error(`Refusing to clear unexpected release path: ${releaseRoot}`);
  }
}

async function listFiles(root: string, current = root): Promise<string[]> {
  const entries = await readdir(current, { withFileTypes: true });
  const files = await Promise.all(
    entries.map(async (entry) => {
      const path = join(current, entry.name);
      return entry.isDirectory() ? listFiles(root, path) : [path];
    }),
  );
  return files.flat().sort();
}

function portablePath(value: string): string {
  return value.split(sep).join("/");
}

async function makeStaticArchive(): Promise<Uint8Array> {
  if (!(await stat(buildRoot).catch(() => undefined))?.isDirectory()) {
    throw new Error("Static build output is missing. Run npm run build before packaging.");
  }

  const files: Record<string, Uint8Array> = {};
  for (const filePath of await listFiles(buildRoot)) {
    const archivePath = `${slug}/${portablePath(relative(buildRoot, filePath))}`;
    files[archivePath] = new Uint8Array(await readFile(filePath));
  }
  files[`${slug}/LICENSE`] = new Uint8Array(await readFile(resolve("LICENSE")));
  files[`${slug}/README.md`] = new Uint8Array(await readFile(resolve("README.md")));
  return zipSync(files, { level: 9 });
}

function sha256(bytes: Uint8Array): string {
  return createHash("sha256").update(bytes).digest("hex");
}

async function unpackArchive(bytes: Uint8Array, targetRoot: string): Promise<void> {
  const files = unzipSync(bytes);
  for (const [archivePath, contents] of Object.entries(files)) {
    if (
      archivePath.startsWith("/") ||
      archivePath.includes("../") ||
      archivePath.includes(`..${sep}`)
    ) {
      throw new Error(`Unsafe archive entry: ${archivePath}`);
    }
    const destination = resolve(targetRoot, archivePath);
    if (!destination.startsWith(`${resolve(targetRoot)}${sep}`)) {
      throw new Error(`Archive entry escaped the smoke-test directory: ${archivePath}`);
    }
    await mkdir(dirname(destination), { recursive: true });
    await writeFile(destination, contents);
  }
}

function contentType(filePath: string): string {
  if (filePath.endsWith(".html")) return "text/html; charset=utf-8";
  if (filePath.endsWith(".js")) return "text/javascript; charset=utf-8";
  if (filePath.endsWith(".css")) return "text/css; charset=utf-8";
  if (filePath.endsWith(".svg")) return "image/svg+xml";
  return "application/octet-stream";
}

async function smokeStaticSite(siteRoot: string): Promise<void> {
  const resolvedSiteRoot = resolve(siteRoot);
  const server = createServer(async (request, response) => {
    try {
      const requestUrl = new URL(request.url ?? "/", "http://127.0.0.1");
      const relativeRequest = decodeURIComponent(
        requestUrl.pathname === "/" ? "index.html" : requestUrl.pathname.replace(/^\/+/, ""),
      );
      const filePath = resolve(resolvedSiteRoot, relativeRequest);
      if (
        filePath !== resolve(resolvedSiteRoot, "index.html") &&
        !filePath.startsWith(`${resolvedSiteRoot}${sep}`)
      ) {
        response.writeHead(403).end();
        return;
      }
      const bytes = await readFile(filePath);
      response.writeHead(200, { "content-type": contentType(filePath) }).end(bytes);
    } catch {
      response.writeHead(404).end();
    }
  });

  await new Promise<void>((resolveListen, rejectListen) => {
    server.once("error", rejectListen);
    server.listen(0, "127.0.0.1", resolveListen);
  });

  try {
    const address = server.address();
    if (!address || typeof address === "string") throw new Error("Smoke server has no TCP port.");
    const origin = `http://127.0.0.1:${address.port}`;
    const pageResponse = await fetch(origin);
    if (!pageResponse.ok) throw new Error(`Packaged site returned HTTP ${pageResponse.status}.`);
    const html = await pageResponse.text();
    if (!html.includes("Meeting Mocker") || !html.includes("Northstar Shop")) {
      throw new Error("Packaged site response did not contain the generated application.");
    }
    const assetPath = html.match(/(?:src|href)="([^"]*\/_next\/static\/[^"]+)"/)?.[1];
    if (!assetPath) throw new Error("Packaged site did not reference a Next.js static asset.");
    const assetResponse = await fetch(new URL(assetPath, origin));
    if (!assetResponse.ok) {
      throw new Error(`Packaged static asset returned HTTP ${assetResponse.status}.`);
    }
  } finally {
    await new Promise<void>((resolveClose, rejectClose) => {
      server.close((reason) => (reason ? rejectClose(reason) : resolveClose()));
    });
  }
}

function smokeProjectArchive(bytes: Uint8Array, expectedTitle: string): void {
  const files = unzipSync(bytes);
  const required = [
    "README.txt",
    "navigation.mmd",
    "project.json",
    "prototype.html",
    "schema.json",
    "tickets.md",
  ];
  for (const fileName of required) {
    if (!files[fileName]) throw new Error(`Portable export is missing ${fileName}.`);
  }
  const project = ProjectSchema.parse(JSON.parse(strFromU8(files["project.json"]!)));
  if (project.title !== expectedTitle || project.pages.length < 2 || project.issues.length < 3) {
    throw new Error(`Portable export smoke check failed for ${expectedTitle}.`);
  }
  if (!strFromU8(files["prototype.html"]!).includes("<form>")) {
    throw new Error(`Portable export has no rendered form for ${expectedTitle}.`);
  }
}

assertReleaseRoot();
await rm(releaseRoot, { recursive: true, force: true });
await mkdir(releaseRoot, { recursive: true });

const assets = new Map<string, Uint8Array>();
const staticName = `${slug}-v${version}-web-static.zip`;
assets.set(staticName, await makeStaticArchive());

for (const exampleName of exampleNames) {
  const notes = await readFile(resolve("examples", `${exampleName}.md`), "utf8");
  const project = generateProject(notes, { now: fixedNow });
  assets.set(`${slug}-v${version}-portable-${exampleName}.zip`, createProjectZip(project));
}

for (const [fileName, bytes] of assets) {
  await writeFile(resolve(releaseRoot, fileName), bytes);
}

const checksumText = `${[...assets.entries()]
  .sort(([left], [right]) => left.localeCompare(right))
  .map(([fileName, bytes]) => `${sha256(bytes)}  ${fileName}`)
  .join("\n")}\n`;
await writeFile(resolve(releaseRoot, "SHA256SUMS.txt"), checksumText, "utf8");

const temporaryRoot = await mkdtemp(join(tmpdir(), "meeting-mocker-package-"));
const resolvedTemporaryRoot = resolve(temporaryRoot);
const resolvedSystemTemporaryRoot = resolve(tmpdir());
if (!resolvedTemporaryRoot.startsWith(`${resolvedSystemTemporaryRoot}${sep}`)) {
  throw new Error(`Unexpected smoke-test directory: ${resolvedTemporaryRoot}`);
}

try {
  await unpackArchive(assets.get(staticName)!, temporaryRoot);
  await smokeStaticSite(resolve(temporaryRoot, slug));

  for (const [fileName, bytes] of assets) {
    if (!fileName.includes("-portable-")) continue;
    const exampleName = exampleNames.find((candidate) => fileName.includes(candidate));
    if (!exampleName) throw new Error(`Could not identify packaged example: ${fileName}`);
    const notes = await readFile(resolve("examples", `${exampleName}.md`), "utf8");
    smokeProjectArchive(bytes, generateProject(notes, { now: fixedNow }).title);
  }

  const forbiddenEntries = (await listFiles(resolve(temporaryRoot, slug))).filter((filePath) =>
    /(?:^|[\\/])(?:node_modules|\.env|coverage|test-results)(?:[\\/]|$)|\.(?:sqlite3?|log)$/i.test(
      filePath,
    ),
  );
  if (forbiddenEntries.length > 0) {
    throw new Error(`Release archive contains forbidden files: ${forbiddenEntries.join(", ")}`);
  }
} finally {
  await rm(resolvedTemporaryRoot, { recursive: true, force: true });
}

console.log(`Created and smoke-tested ${assets.size} release archives in ${releaseRoot}`);
console.log(checksumText.trimEnd());
