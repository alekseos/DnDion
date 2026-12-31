import test from "node:test";
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { createServer } from "vite";
test("drag, leave, drop, cancel, keyboard and touch", async (t) => {
  const server = await createServer({
    root: "demo",
    base: "/DnDion/",
    server: { host: "127.0.0.1", port: 0 },
  });
  await server.listen();
  t.after(() => server.close());
  const browser = await chromium.launch();
  t.after(() => browser.close());
  for (const width of [1200, 390]) {
    const page = await browser.newPage({
      viewport: { width, height: 900 },
      hasTouch: true,
    });
    await page.goto(process.env.DEMO_URL || server.resolvedUrls.local[0]);
    const item = page.locator(".record").first(),
      zone = page.locator('[data-dnd-drop="1"]');
    await item.waitFor({ timeout: 5000 });
    const center = async (l) => {
      const b = await l.boundingBox();
      return [b.x + b.width / 2, b.y + b.height / 2];
    };
    const a = await center(item),
      b = await center(zone);
    const m = page.mouse,
      k = page.keyboard;
    const count = () => zone.locator(".record").count();
    await m.move(...a);
    await m.down();
    await m.move(a[0] + 3, a[1]);
    assert.equal(await page.locator(".over").count(), 0);
    await m.move(...b);
    assert.equal(await zone.evaluate((el) => el.className), "over");
    await m.move(5, 5);
    assert.equal(await page.locator(".over").count(), 0);
    await k.press("Escape");
    await m.up();
    assert.equal(await count(), 2);
    await m.move(...a);
    await m.down();
    await m.move(...b);
    await m.up();
    assert.equal(await count(), 3);
    await page.getByText("Reset", { exact: false }).first().click();
    await item.focus();
    await k.press("Space");
    for (const [axis, key] of [
      [0, "Right"],
      [1, "Down"],
    ])
      for (let i = 0; i < Math.round((b[axis] - a[axis]) / 10); i++)
        await k.press("Arrow" + key);
    await k.press("Enter");
    assert.equal(await count(), 3);
    await page.locator("button").click();
    const client = await page.context().newCDPSession(page);
    const touch = (type, pos) =>
      client.send("Input.dispatchTouchEvent", {
        type,
        touchPoints: pos ? [{ x: pos[0], y: pos[1] }] : [],
      });
    const pen = (type, [x, y], buttons) =>
      client.send("Input.dispatchMouseEvent", {
        type,
        x,
        y,
        pointerType: "pen",
        button: "left",
        buttons,
      });
    await pen("mousePressed", a, 1);
    await pen("mouseMoved", b, 1);
    await pen("mouseReleased", b, 0);
    assert.equal(await count(), 3);
    await page.locator("button").click();
    await touch("touchStart", a);
    await page.waitForTimeout(210);
    await touch("touchMove", b);
    await touch("touchCancel");
    assert.equal(await count(), 2);
    assert.equal(await page.locator(".over").count(), 0);
    await touch("touchStart", a);
    await page.waitForTimeout(210);
    await touch("touchMove", b);
    await touch("touchEnd");
    assert.equal(await count(), 3);
    await page.close();
  }
});
