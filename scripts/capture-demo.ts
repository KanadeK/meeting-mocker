import { mkdir } from "node:fs/promises";
import { dirname, resolve } from "node:path";

import { chromium } from "@playwright/test";

const baseUrl = process.env.MEETING_MOCKER_BASE_URL ?? "http://127.0.0.1:3000";
const outputPath = resolve(
  process.env.MEETING_MOCKER_SCREENSHOT ?? "docs/assets/meeting-mocker-workbench.png",
);

await mkdir(dirname(outputPath), { recursive: true });

const browser = await chromium.launch();
try {
  const page = await browser.newPage({
    colorScheme: "light",
    reducedMotion: "reduce",
    viewport: { width: 1440, height: 1_000 },
  });
  await page.goto(baseUrl, { waitUntil: "networkidle" });
  await page.getByTestId("project-title").waitFor({ state: "visible" });
  await page.screenshot({ path: outputPath, fullPage: true });
  console.log(`Captured ${outputPath}`);
} finally {
  await browser.close();
}
