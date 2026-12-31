import test from "node:test";
import assert from "node:assert/strict";
import { adjust, directions } from "../dist/geometry.js";
const r = { x: 10, y: 20, width: 100, height: 80 };
for (const d of directions)
  test(d, () => {
    const next = adjust(
      r,
      d,
      d.includes("w") ? 200 : -200,
      d.includes("n") ? 200 : -200,
      30,
      40,
    );
    assert.deepEqual(next, {
      x: d.includes("w") ? 80 : 10,
      y: d.includes("n") ? 60 : 20,
      width: /w|e/.test(d) ? 30 : 100,
      height: /n|s/.test(d) ? 40 : 80,
    });
  });
