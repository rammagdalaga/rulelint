import { readVisibleText, checkPage } from "../src/page";
import { chromium, expect, test } from "@playwright/test";
import { resolve } from "node:path";

test("Chromium loads RuleLint without persistent site access", async () => {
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
    expect(manifest.permissions).toEqual([
      "sidePanel",
      "activeTab",
      "scripting",
      "storage",
    ]);
    const page = await context.newPage();
    page.on("pageerror", (error) => console.error(error.message));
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
    const upload = page.getByLabel("Upload guide");
    for (const name of ["robotics.pdf", "robotics.docx"]) {
      await upload.setInputFiles(resolve("../data/sample-documents", name));
      await expect(page.getByText(name, { exact: true })).toBeVisible();
    }
    await upload.setInputFiles({
      name: "work.md",
      mimeType: "text/markdown",
      buffer: Buffer.from('Do not use "TBD".\nInvoices require two reviews.'),
    });
    await expect(page.getByText("work.md", { exact: true })).toBeVisible();
    await page.reload();
    await page.getByLabel("Question").fill("Invoices");
    await page.getByLabel("Question").press("Enter");
    await expect(page.locator("article")).toContainText("two reviews");
    await page.route("http://127.0.0.1:8000/answer", async (route) => {
      expect(route.request().headers().authorization).toBe(
        "Bearer test-session",
      );
      expect(route.request().postDataJSON()).toEqual({
        question: "Invoices",
        evidence: [{ id: "R02", text: "Invoices require two reviews." }],
      });
      await route.fulfill({
        json: {
          answer: JSON.stringify([
            { id: "R02", quote: "Invoices require two reviews." },
          ]),
        },
      });
    });
    await page.getByText("Ask my AI").click();
    await page.getByLabel("Session code").fill("test-session");
    await page.getByText("Send to my provider").click();
    await expect(
      page.getByText("Invoices require two reviews. [R02]"),
    ).toBeVisible();
    await upload.setInputFiles({
      name: "bad.pdf",
      mimeType: "application/pdf",
      buffer: Buffer.from("invalid"),
    });
    await expect(page.getByRole("alert")).toContainText("Invalid PDF");
    await expect(page.getByText("work.md", { exact: true })).toBeVisible();
    await page.getByText("Remove guide").click();
    await expect(page.getByText("Robotics sample")).toBeVisible();
    const site = await context.newPage();
    await site.route("https://fixture.example/", (route) =>
      route.fulfill({
        contentType: "text/html",
        body: "<p>TBD</p><form>hidden</form><textarea>secret</textarea><div contenteditable>draft</div><div hidden>other</div>",
      }),
    );
    await site.goto("https://fixture.example/");
    const before = await site.content();
    const visible = await site.evaluate(readVisibleText);
    expect(visible).toBe("TBD");
    expect(await site.content()).toBe(before);
    expect(
      checkPage(visible, [
        { title: "test", id: "R01", terms: "", text: 'Do not use "TBD".' },
      ]),
    ).toHaveLength(1);
  } finally {
    await context.close();
  }
});
