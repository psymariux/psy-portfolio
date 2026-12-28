import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { gunzipSync } from "node:zlib";
import { validateContact } from "../lib/contact.ts";
import { bones, pose, skinMesh, stand } from "../lib/stage/figure.ts";
import { CAPITAL, measure, word } from "../lib/stage/letters.ts";
import { camera, frame, place, project, through, unit, type V3 } from "../lib/stage/math.ts";
import { bake, Build, STRIDE } from "../lib/stage/voxels.ts";

test("a shot puts its subject in the middle of the area it was given, on wide and upright screens", () => {
  for (const [width, height] of [[1440, 900], [390, 844], [2560, 1080]]) {
    const area: [number, number, number, number] = [0.1, 0.3, 0.7, 0.9], target: V3 = [3, 12, -4], cam = camera(frame({ target, yaw: 0.4, pitch: 0.2, box: [20, 14], area }, width / height), width / height), [x, y] = project(cam, target, width, height);
    assert.ok(Math.abs(x - 0.4 * width) < 0.01 && Math.abs(y - 0.6 * height) < 0.01, `${width}x${height}: ${x}, ${y}`);
    const ray = through(cam, x, y, width, height), straight = unit([target[0] - cam.eye[0], target[1] - cam.eye[1], target[2] - cam.eye[2]]);
    ray.forEach((v, i) => assert.ok(Math.abs(v - straight[i]) < 1e-5));
  }
});

test("only the sides that can be seen are kept", () => {
  const one = new Build(), look = { paint: "#ffffff" }; one.put(0, 0, 0, look); assert.equal(bake(one).count, 6);
  one.put(1, 0, 0, look); assert.equal(bake(one).count, 10);
  const solid = new Build(); solid.fill([0, 0, 0], [2, 2, 2], look); assert.equal(bake(solid).count, 54);
  assert.equal(bake(new Build()).count, 0);
});

test("a corner between two walls sees less sky than open ground", () => {
  const b = new Build(), look = { paint: "#ffffff" }; b.fill([-6, 0, -6], [6, 0, 6], look); b.fill([-6, 1, -6], [-6, 6, 6], look); b.fill([-6, 1, -6], [6, 6, -6], look);
  const { sides, count } = bake(b, { quality: 32 }), view = new DataView(sides.buffer), sky = new Map<string, number>();
  for (let i = 0; i < count; i++) { const at = i * STRIDE; if (sides[at + 10] === 0 && view.getInt16(at + 2, true) === 16) sky.set(`${view.getInt16(at, true) / 16},${view.getInt16(at + 4, true) / 16}`, sides[at + 18]); }
  assert.ok(sky.get("-5,-5")! < sky.get("3,3")! * 0.6);
});

test("every name on the page can be written with the blocks", () => {
  for (const text of ["PsyMariux", "Lodatium", "PsyStream", "Psytify", "Your", "turn."]) { const made = word(text, { paint: "#ffffff" }); assert.equal(made.width, measure(text)); assert.ok(made.letters.every(l => l.baked.count > 0)); }
  const { letters } = word("Lodatium", { paint: "#ffffff", leave: "o" }); assert.equal(letters.find(l => l.sign === "o")?.baked.count, 0);
  assert.equal(CAPITAL, 11);
});

test("the skin has six boxes that stay inside the texture, and the feet stand on the floor", () => {
  const mesh = skinMesh(); assert.equal(mesh.length, 6 * 6 * 6 * 9);
  for (let i = 0; i < mesh.length; i += 9) assert.ok(mesh[i + 6] >= 0 && mesh[i + 6] <= 64 && mesh[i + 7] >= 0 && mesh[i + 7] <= 64);
  const all = bones(place([0, 0, 0]), stand); let low = Infinity, high = -Infinity;
  for (let i = 0; i < mesh.length; i += 9) { const m = all.subarray(mesh[i + 8] * 16), y = m[1] * mesh[i] + m[5] * mesh[i + 1] + m[9] * mesh[i + 2] + m[13]; low = Math.min(low, y); high = Math.max(high, y); }
  assert.ok(Math.abs(low) < 0.01 && Math.abs(high - 32) < 0.01, `${low} to ${high}`);
  assert.deepEqual(pose({ bow: 1 }).head, stand.head);
});

test("the packed models are complete", () => {
  for (const [name, needed] of [["kingdom", ["land", "sails", "ship", "boat"]], ["psystream", ["cinema", "factory", "press"]], ["psytify", ["deck", "record", "headphones"]]] as const) {
    const whole = gunzipSync(readFileSync(new URL(`../public/stage/${name}.bin`, import.meta.url))), size = whole.readUInt32LE(0), head = JSON.parse(whole.subarray(4, 4 + size).toString()) as { models: { id: string; count: number }[]; map: number };
    assert.equal(whole.length, 4 + size + head.models.reduce((sum, m) => sum + m.count * STRIDE, 0) + head.map); needed.forEach(id => assert.ok(head.models.some(m => m.id === id && m.count > 0), id));
  }
});

test("the longest letter still passes the check of the server", () => {
  const message = `About a strange idea.\n\n${"a".repeat(1700)}`; assert.ok(validateContact({ name: "Ada", email: "ada@example.com", message }));
});
