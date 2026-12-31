import test from "node:test";
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { createServer } from "vite";
test("scaled gestures, scroll, cancellation, keyboard and controls", async (t) => {
  const server = await createServer({ server: { host: "127.0.0.1", port: 0 } });
  await server.listen();
  t.after(() => server.close());
  const browser = await chromium.launch();
  t.after(() => browser.close());
  const page = await browser.newPage({ hasTouch: true });
  await page.goto(server.resolvedUrls.local[0] + "tests/fixture.html");
  const box = page.getByRole("group", { name: "Box" });
  await box.waitFor();
  const state = () =>
    page.evaluate(() => [
      rect.x,
      rect.y,
      rect.width,
      rect.height,
      commits.length,
    ]);
  const m = page.mouse,
    k = page.keyboard;
  await m.move(220, 240);
  await m.down();
  await m.move(250, 255);
  await page.evaluate(() => scrollBy(0, 30));
  await page.waitForFunction(() => rect.y === 130, null, { timeout: 3000 });
  await m.up();
  assert.deepEqual(await state(), [120, 130, 240, 160, 1]);
  for (const cancel of ["Escape", "pointercancel"]) {
    await m.down();
    await m.move(310, 300);
    if (cancel === "Escape") await k.press(cancel);
    else await box.dispatchEvent(cancel, { pointerId: 1 });
    await m.up();
    assert.deepEqual(await state(), [120, 130, 240, 160, 1]);
  }
  await box.focus();
  await k.press("Shift+ArrowLeft");
  await k.press("Alt+ArrowDown");
  assert.deepEqual(await state(), [110, 130, 240, 161, 3]);
  await page.locator("input").fill("abc");
  await page.getByRole("button").click();
  assert.ok(await page.evaluate(() => window.clicked));
  const handle = await page.locator("[data-resize=nw]").boundingBox();
  await m.move(handle.x + 6, handle.y + 6);
  await m.down();
  await m.move(handle.x + 36, handle.y + 36);
  await m.up();
  assert.deepEqual(await state(), [130, 150, 220, 141, 4]);
  const client = await page.context().newCDPSession(page);
  for (const [type, x] of [
    ["touchStart", 280],
    ["touchMove", 310],
    ["touchEnd", 0],
  ])
    await client.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: x ? [{ x, y: 310 }] : [],
    });
  assert.deepEqual(await state(), [150, 150, 220, 141, 5]);
});
