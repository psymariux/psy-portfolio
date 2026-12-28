import { test } from "node:test";
import assert from "node:assert/strict";
import { skinFaces } from "../lib/skin-uv.ts";

test("skin atlas maps head and classic limbs to Minecraft's 64x64 layout", () => {
  assert.deepEqual(skinFaces(0, 0, 8, 8, 8)[4], [8, 8, 8, 8]);
  assert.deepEqual(skinFaces(32, 0, 8, 8, 8)[4], [40, 8, 8, 8]);
  for (const [x, y, w, h, d] of [[0, 0, 8, 8, 8], [32, 0, 8, 8, 8], [16, 16, 8, 12, 4], [16, 32, 8, 12, 4], [40, 16, 4, 12, 4], [40, 32, 4, 12, 4], [32, 48, 4, 12, 4], [48, 48, 4, 12, 4], [0, 16, 4, 12, 4], [0, 32, 4, 12, 4], [16, 48, 4, 12, 4], [0, 48, 4, 12, 4]]) {
    const faces = skinFaces(x, y, w, h, d);
    assert.equal(faces.length, 6);
    for (const [u, v, width, height] of faces) assert.ok(u >= 0 && v >= 0 && u + width <= 64 && v + height <= 64);
  }
});
