import { chromium, expect, test } from "@playwright/test";
import { resolve } from "node:path";

test("Chromium loads RuleLint without site access", async () => {
  const path = resolve(".output/chrome-mv3");
  const context = await chromium.launchPersistentContext("", {
    channel: "chromium",
    args: [`--disable-extensions-except=${path}`, `--load-extension=${path}`],
  });
  try {
    const worker =
      context.serviceWorkers()[0] ??
      (await context.waitForEvent("serviceworker"));
    const manifest = await worker.evaluate(() => chrome.runtime.getManifest());
    expect(manifest.name).toBe("RuleLint");
    expect(manifest.manifest_version).toBe(3);
    expect(manifest.host_permissions ?? []).toEqual([]);
    expect(manifest.permissions).toEqual(["sidePanel"]);
    const page = await context.newPage();
    await page.setViewportSize({ width: 360, height: 720 });
    await page.goto(
      "chrome-extension://" +
        new URL(worker.url()).host +
        "/" +
        manifest.side_panel!.default_path,
    );
    await page.getByText("What if the hand is hidden?").click();
    await expect(page.getByText("R06 / Hidden hands")).toBeVisible();
    await page.getByRole("textbox").fill("R99");
    await page.getByRole("textbox").press("Enter");
    await expect(page.getByText(/couldn't find support/)).toBeVisible();
    await page.getByText("View guide").click();
    await expect(page.locator("article")).toHaveCount(12);
    expect(
      await page.evaluate(() => document.body.scrollWidth),
    ).toBeLessThanOrEqual(360);
  } finally {
    await context.close();
  }
});
