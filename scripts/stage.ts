// Builds the large models of the page once, with far more light rays than a phone could afford, and packs them.
import { mkdirSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { bake, STRIDE, type Baked } from "../lib/stage/voxels.ts";
import { cinema, popcorn } from "../lib/stage/builds/cinema.ts";
import { factory, fan, gear, press } from "../lib/stage/builds/factory.ts";
import { arm, deck, headphones, note, record, sleeve } from "../lib/stage/builds/music.ts";
import { boat, kingdom, sails, ship } from "../lib/stage/builds/kingdom.ts";

const out = new URL("../public/stage/", import.meta.url), only = process.argv[2]; mkdirSync(out, { recursive: true });
/** Column by column, so that equal values sit next to each other and pack well. */
const columns = ({ sides, count }: Baked) => { const flat = new Uint8Array(sides.length); for (let c = 0; c < STRIDE; c++) for (let i = 0; i < count; i++) flat[c * count + i] = sides[i * STRIDE + c]; return flat; };
function pack(name: string, models: Record<string, Baked>, extra: object = {}, map?: Uint8Array) {
  const head = Buffer.from(JSON.stringify({ models: Object.entries(models).map(([id, m]) => ({ id, count: m.count, lamps: m.lamps.map(l => [...l.at.map(v => +v.toFixed(2)), l.reach, l.size ?? 0]) })), map: map?.length ?? 0, ...extra })), size = Buffer.alloc(4); size.writeUInt32LE(head.length);
  const packed = gzipSync(Buffer.concat([size, head, ...Object.values(models).map(columns), map ?? new Uint8Array()]), { level: 9 }); writeFileSync(new URL(`${name}.bin`, out), packed);
  console.log(name, Object.entries(models).map(([id, m]) => `${id} ${m.count}`).join(", "), `${(packed.length / 1024).toFixed(0)} kB`);
}

if (!only || only === "psytify") {
  const quality = Number(process.env.RAYS ?? 72);
  pack("psytify", { deck: bake(deck(), { quality, reach: 12 }), record: bake(record(), { quality: 12, reach: 4 }), arm: bake(arm(), { quality: 16, reach: 6 }), headphones: bake(headphones(), { quality: 16, reach: 6 }), sleeve: bake(sleeve(), { quality: 8, reach: 4 }), one: bake(note(), { quality: 12, reach: 4 }), two: bake(note(true), { quality: 12, reach: 4 }) });
}
if (!only || only === "psystream") {
  const quality = Number(process.env.RAYS ?? 72);
  pack("psystream", { cinema: bake(cinema(), { quality, reach: 24 }), popcorn: bake(popcorn(), { quality: 16, reach: 5 }), factory: bake(factory(), { quality, reach: 16, from: -1 }), large: bake(gear(6, 14, "#8d76ff"), { quality: 12, reach: 5 }), small: bake(gear(3.6, 9, "#d9d0ff"), { quality: 12, reach: 5 }), fan: bake(fan(), { quality: 12, reach: 5 }), press: bake(press(), { quality: 12, reach: 5 }) });
}
if (!only || only === "kingdom") {
  const { build, smoke, height } = kingdom(), quality = Number(process.env.RAYS ?? 72);
  // How close every point of the sea is to land: 0 far out, 1 on the shore.
  const N = 128, near = new Uint8Array(N * N);
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const x = i - N / 2, z = j - N / 2; let best = 12; for (let dx = -11; dx <= 11; dx++) for (let dz = -11; dz <= 11; dz++) if ((height.get(`${x + dx},${z + dz}`) ?? -9) >= 0) best = Math.min(best, Math.max(0, Math.hypot(dx, dz) - 0.5)); near[j * N + i] = Math.round(255 * (1 - best / 12)); }
  const t = performance.now(), order = (x: number, y: number, z: number) => (y + 3) / 62 * 0.85 + Math.hypot(x, z) / 60 * 0.15;
  pack("kingdom", { land: bake(build, { quality, reach: 18, ground: -0.2, from: 0, order }), sails: bake(sails(), { quality: 16 }), ship: bake(ship(), { quality: 24, reach: 10 }), boat: bake(boat(), { quality: 16 }) }, { smoke, span: N }, near);
  console.log(`${((performance.now() - t) / 1000).toFixed(1)} s`);
}
