import { expect, test } from "@playwright/test";

test.describe("Meeting Mocker workbench", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
  });

  test("turns a selected example into traceable artifacts and reports invalid notes", async ({
    page,
  }) => {
    await expect(page.getByTestId("project-title")).toContainText("Northstar Shop Refund Review");

    await page.getByTestId("example-leave").click();
    await expect(page.getByTestId("project-title")).toContainText("Lantern Studio Leave Planning");
    await expect(page.getByRole("status")).toContainText("Team leave example loaded.");

    await page.getByTestId("notes-input").fill("A discussion without an explicit user action.");
    await page.getByTestId("generate-project").click();
    await expect(page.getByRole("status")).toContainText(
      "No actionable requirement was found. Add an actor and an explicit action.",
    );
    await expect(page.getByTestId("project-title")).toContainText("Lantern Studio Leave Planning");
  });

  test("synchronizes an object edit across schema, prototype, tickets, and evidence", async ({
    page,
  }) => {
    await page.getByTestId("tab-schema").click();
    const primaryObject = page.getByTestId("edit-primary-object");
    await primaryObject.fill("Return case");
    await primaryObject.press("Tab");

    await page.getByTestId("tab-prototype").click();
    await page.getByRole("button", { name: "Return case", exact: true }).click();
    await expect(page.getByTestId("prototype-window")).toContainText("Return case");

    await page.getByTestId("tab-tickets").click();
    await expect(page.getByRole("tabpanel")).toContainText("Return case");

    await page.getByTestId("tab-evidence").click();
    await expect(page.getByRole("tabpanel")).toContainText("Refund request");
    await expect(page.getByRole("tabpanel")).toContainText("Return case");
  });

  test("persists locally, reloads a saved project, and exports a real ZIP", async ({ page }) => {
    const saveButton = page.getByRole("button", { name: "Save local" });
    await expect(saveButton).toBeEnabled();
    await saveButton.click();
    await expect(page.getByRole("status")).toContainText("Project saved to this browser.");

    await page.getByTestId("example-event").click();
    await page.getByRole("button", { name: "Northstar Shop Refund Review" }).click();
    await expect(page.getByRole("status")).toContainText(
      "Northstar Shop Refund Review loaded from this browser.",
    );

    const downloadPromise = page.waitForEvent("download");
    await page.getByTestId("export-project").click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toMatch(/^project_[a-f0-9]+\.zip$/);
    await expect(page.getByRole("status")).toContainText(
      "Export ZIP created from the current project.",
    );
  });

  test("supports keyboard tab navigation and a narrow viewport without horizontal overflow", async ({
    page,
  }) => {
    await page.getByTestId("tab-prototype").focus();
    await page.getByTestId("tab-prototype").press("ArrowRight");
    await expect(page.getByTestId("tab-schema")).toHaveAttribute("aria-selected", "true");

    await page.setViewportSize({ width: 390, height: 844 });
    const metrics = await page.evaluate(() => ({
      bodyWidth: document.body.scrollWidth,
      viewportWidth: document.documentElement.clientWidth,
      labelledControls: [...document.querySelectorAll("input, textarea, button")].every(
        (element) =>
          element instanceof HTMLButtonElement ||
          Boolean(element.getAttribute("aria-label")) ||
          Boolean(element.closest("label")),
      ),
      duplicateIds:
        [...document.querySelectorAll("[id]")].length -
        new Set([...document.querySelectorAll("[id]")].map((element) => element.id)).size,
    }));

    expect(metrics.bodyWidth).toBeLessThanOrEqual(metrics.viewportWidth);
    expect(metrics.labelledControls).toBe(true);
    expect(metrics.duplicateIds).toBe(0);
  });
});
