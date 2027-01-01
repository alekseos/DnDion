import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { chromium } from "playwright";
import { preview } from "vite";

test("the built catalog renders the useDraggable stories", async (t) => {
  const { entries } = JSON.parse(
    await readFile("storybook-static/index.json", "utf8"),
  );
  const server = await preview({
    build: { outDir: "storybook-static" },
    preview: { host: "127.0.0.1", port: 0 },
  });
  t.after(() => server.close());
  const browser = await chromium.launch();
  t.after(() => browser.close());
  const page = await browser.newPage();
  page.setDefaultTimeout(10_000);

  for (const [slug, heading] of [
    ["move-a-record", "Move a record"],
    ["drop-zones", "Drop zones"],
    ["cancel-a-drag", "Cancel a drag"],
  ]) {
    const id = `dndion-usedraggable--${slug}`;
    assert.equal(entries[id]?.type, "story", `Missing story: ${id}`);
    await page.goto(`${server.resolvedUrls.local[0]}?path=/story/${id}`);
    const frame = page.frameLocator("#storybook-preview-iframe");
    await frame.getByRole("heading", { name: heading, exact: true }).waitFor();
    const record = frame.locator(".record").first();
    await record.press("Space");
    await record.press("Escape");
    await frame.getByRole("status").filter({ hasText: "Cancelled." }).waitFor();
  }
});
