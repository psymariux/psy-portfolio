import { blend, Build, dice, type Look } from "../voxels.ts";
import { DARK, disc, GOLD, house, IRON, LAMP, lantern, look, oak, spruce, T, tower, WINDOW, WOOD } from "./parts.ts";

/**
 * The kingdom of Lodatium: a rock in the sea with a road that winds up to a castle, houses along it,
 * a gorge with a waterfall, a harbour, a lighthouse and a windmill. The sea is at y = 0; the front looks towards +z.
 */
const TURN = Math.PI * 2, R0 = 28.5, WIDE = 8.6, RISE = 7, TURNS = 2.12, KEEP = 12, GORGE = 0.895;
const TOP = 2 + Math.round(RISE * TURNS);
const angle = (x: number, z: number) => { const a = Math.atan2(x, z) / TURN; return a < 0 ? a + 1 : a; };
const warp = (a: number) => 1.3 * Math.sin(a * TURN * 3 + 0.6) + 0.8 * Math.sin(a * TURN * 7 + 2) + 0.4 * Math.sin(a * TURN * 13);
/** Height of the rock, distance from the middle of the road, and which turn of the spiral this is. */
export function ground(x: number, z: number) {
  const a = angle(x, z), r = Math.hypot(x / 1.08, z) + warp(a) * (Math.hypot(x, z) > KEEP + 1 ? 1 : 0), s = (R0 - r) / WIDE, k = Math.round(s - a), turn = k + a, off = (s - turn) * WIDE;
  if (r <= KEEP || turn > TURNS) return { h: TOP, off: 0, turn: TURNS, r, a, top: true };
  return { h: k < 0 ? -9 : 2 + Math.round(RISE * turn), off, turn: k < 0 ? -1 : turn, r, a, top: false };
}
const gorge = (x: number, z: number) => { const dx = Math.sin(GORGE * TURN), dz = Math.cos(GORGE * TURN); return { far: x * dx + z * dz, side: x * dz - z * dx }; };

const greens = ["#6cbb4b", "#63b046", "#76c454"], pines = ["#2f7350", "#286547", "#38805a"], oaks = ["#58ad48", "#4c9d40", "#69bb52"], pinks = ["#f7a9ca", "#fbc3d9", "#f08db8", "#ffd8e6"];
const roofs = ["#2f8fe8", "#2a7fd2", "#25609f", "#1f4f86", "#f0bd36"], plasters = ["#f6f1e6", "#eef3f7", "#f9ecd2", "#e4eef6"];

export type Smoke = readonly [number, number, number];
export function kingdom() {
  const b = new Build(), rand = dice(23), smoke: Smoke[] = [], pick = <V,>(list: V[]) => list[Math.floor(rand() * list.length)];
  const rock = (y: number): Look => { const t = Math.min(1, Math.max(0, (y + 2) / 19)) + (rand() - 0.5) * 0.28, moss = rand() < 0.1 + t * 0.06; return look(moss ? pick(["#7f9a78", "#6f8f6c"]) : blend("#5c6877", "#b3bdc7", t), T.rock); };
  const masonry = (y: number) => look(blend("#8e9aa8", "#c9d2da", Math.min(1, y / 18 + (rand() - 0.5) * 0.2)), T.brick);
  const white = (y: number) => look(blend("#e6ecf2", "#ffffff", Math.min(1, y / 9 + (rand() - 0.5) * 0.16)), T.brick), trim = look("#c3cfda", T.brick), azure = look("#2f8fe8", T.roof), navy = look("#22588f", T.roof);
  const road = () => look(pick(["#d3c5a4", "#c9b993", "#dccfb2", "#c1b28f"]), T.rock);

  // The rock, the spiral road and the gorge.
  const height = new Map<string, number>(), at = (x: number, z: number) => height.get(`${x},${z}`) ?? -9;
  for (let x = -40; x <= 40; x++) for (let z = -40; z <= 40; z++) {
    const g = ground(x, z), cut = gorge(x, z), open = !g.top && cut.far > KEEP - 1 && Math.abs(cut.side) < 4.3 + 0.6 * Math.sin(cut.far * 0.9) + Math.max(0, cut.far - 22) * 0.16; let h = g.h;
    if (g.turn < 0) { const beach = g.r - (R0 + WIDE * (0.5 - g.a)); if (beach < 3.4) h = beach < 1.6 ? 1 : 0; else continue; }
    if (open) h = cut.far > KEEP + 4 || Math.abs(cut.side) < 2 ? -2 : -1;
    height.set(`${x},${z}`, h);
  }
  for (const [place, h] of height) {
    const [x, z] = place.split(",").map(Number), g = ground(x, z); if (h < 0) continue;
    const lowest = Math.min(at(x + 1, z), at(x - 1, z), at(x, z + 1), at(x, z - 1)), wayside = !g.top && g.turn >= 0 && g.off < -WIDE / 2 + 1.05, way = !g.top && g.turn >= 0 && g.off < -WIDE / 2 + 4 && g.off >= -WIDE / 2 + 1.05;
    const built = Math.sin(g.a * TURN * 5 + g.turn * 2) > -0.35 && h > 3;
    for (let y = Math.max(-2, Math.min(lowest, h - 1)); y < h; y++) b.put(x, y, z, built && y > lowest + 1 ? masonry(y) : rock(y));
    b.put(x, h, z, g.turn < 0 ? look(pick(["#efdfae", "#e9d6a0", "#f3e6bd"]), T.sand) : g.top ? look(pick(["#d8dee4", "#cdd5dd", "#e2e7ec"]), T.brick) : way ? road() : wayside ? masonry(h) : look(pick(greens), T.grass));
    // A low wall on the outer edge of the road, with gaps like teeth.
    if (wayside && lowest < h - 2) { b.put(x, h + 1, z, masonry(h + 3)); if ((x + z) % 3 === 0) b.part(x + 0.1, h + 2, z + 0.1, 0.8, 0.45, 0.8, trim); }
    if (!built && h > 3 && lowest < h - 3 && rand() < 0.3) for (let i = 0; i < 2 + rand() * 4; i++) if (h - i > 0) for (const [dx, dz] of [[0, 1], [1, 0], [-1, 0]]) if (at(x + dx, z + dz) < h - i) b.part(x + (dx > 0 ? 1 : dx < 0 ? -0.18 : 0.08), h - i, z + (dz > 0 ? 1 : 0.08), dz ? 0.84 : 0.18, 1, dz ? 0.18 : 0.84, look(pick(oaks), T.leaves));
  }
  // Two bridges carry the road over the gorge.
  for (let x = -40; x <= 0; x++) for (let z = -5; z <= 40; z++) {
    const g = ground(x, z), cut = gorge(x, z); if (at(x, z) >= 0 || g.top || g.turn < 0 || cut.far < KEEP) continue;
    const band = g.off + WIDE / 2; if (band < 0 || band > 4.6) continue; 
    // The upper one is only planks and rope, so that the water stays in sight.
    if (g.turn > 1) { b.part(x, g.h + 0.6, z, 1, 0.3, 1, look(pick(["#a9855c", "#9c794f"]), T.planks)); if (band < 1.05 || band > 3.6) { b.part(x, g.h + 1.7, z + 0.4, 1, 0.14, 0.14, DARK); b.part(x + 0.4, g.h + 0.9, z + 0.4, 0.14, 0.9, 0.14, DARK); } continue; }
    const u = Math.min(1, Math.abs(cut.side) / 5), deep = 1 + Math.round(3.4 * (1 - Math.sqrt(1 - u * u)));
    for (let y = g.h - deep; y < g.h; y++) b.put(x, y, z, masonry(y)); b.put(x, g.h, z, road()); if (band < 1.05 || band > 3.6) { b.put(x, g.h + 1, z, masonry(g.h + 4)); }
  }
  // The waterfall comes out of the castle rock.
  const [fx, fz] = [Math.sin(GORGE * TURN) * (KEEP + 0.4), Math.cos(GORGE * TURN) * (KEEP + 0.4)];
  for (let i = -2; i <= 2; i++) { const x = Math.round(fx + Math.cos(GORGE * TURN) * i * 1.1), z = Math.round(fz - Math.sin(GORGE * TURN) * i * 1.1); for (let y = 0; y <= TOP - 2; y++) { b.put(x, y, z, look(y % 5 === 4 ? "#e6f5ff" : "#bfe5ff", T.fall, { glow: 0.3 })); b.put(x, y, z + 1, look("#d4eeff", T.fall, { glow: 0.3 })); } }
  for (let i = 0; i < 44; i++) b.part(fx - 3.5 + rand() * 6 - 1, 0, fz + 1 + rand() * 5, 0.5 + rand() * 0.7, 0.2 + rand() * 0.6, 0.5 + rand() * 0.7, look("#eaf7ff", T.plain, { glow: 0.2 }));

  // And a wide one leaves the town through a vault below the road, next to the harbour.
  for (let x = -11; x <= -6; x++) {
    let z = 34; while (z > 10 && at(x, z) < 5) z--; const h = at(x, z), side = x === -11 || x === -6; for (let i = z + 1; i < z + 5; i++) for (let y = -2; y < h; y++) b.clear(x, y, i);
    if (side) { for (let y = -1; y <= h; y++) b.put(x, y, z + 1, look("#c3cfda", T.brick)); continue; }
    b.put(x, h, z + 1, look("#c3cfda", T.brick)); b.put(x, h - 1, z, look("#101a2c")); b.put(x, h - 2, z, look("#101a2c")); for (let y = 0; y <= h - 2; y++) b.put(x, y, z + 1, look(y % 4 === 3 ? "#eef8ff" : rand() < 0.3 ? "#d4eeff" : "#bfe5ff", T.fall, { glow: 0.3 }));
    for (let i = 0; i < 5; i++) b.part(x + rand() * 0.6, 0, z + 2 + rand() * 2.4, 0.4 + rand() * 0.5, 0.2 + rand() * 0.6, 0.4 + rand() * 0.5, look("#eaf7ff", T.plain, { glow: 0.3 }));
    height.set(`${x},${z + 1}`, -9); height.set(`${x},${z + 2}`, -9);
  }

  // Houses along the road, looking out to sea.
  const spots: [number, number, number][] = [[0, 0.055, 0], [0, 0.112, 1], [0, 0.168, 0], [0, 0.224, 2], [0, 0.282, 0], [0, 0.34, 1], [0, 0.4, 0], [0, 0.6, 0], [0, 0.655, 1], [0, 0.71, 0], [0, 0.762, 1], [0, 0.82, 2], [0, 0.965, 0], [1, 0.03, 1], [1, 0.11, 0], [1, 0.2, 1], [1, 0.285, 0], [1, 0.37, 0], [1, 0.63, 0], [1, 0.715, 1], [1, 0.8, 0]];
  for (const [k, a, kind] of spots) {
    const turn = k + a, r = R0 - turn * WIDE - 0.9 - warp(a), x = Math.sin(a * TURN) * r * 1.08, z = Math.cos(a * TURN) * r, facing = Math.abs(x) > Math.abs(z) * 1.15 ? (x > 0 ? 2 : 3) : z > 0 ? 0 : 1, sideways = facing > 1;
    const w = sideways ? 5 : 5 + kind, d = sideways ? 5 + kind : 5, floors = k ? 1 + (kind ? 1 : 0) : kind === 1 ? 1 : 2, low: [number, number] = [Math.round(x - w / 2), Math.round(z - d / 2)], y = 3 + Math.round(RISE * turn);
    for (let i = low[0] - 1; i <= low[0] + w; i++) for (let j = low[1] - 1; j <= low[1] + d; j++) for (let q = y; q < y + 14; q++) if (ground(i, j).turn - turn < 0.5) b.clear(i, q, j);
    const pot = house(b, low[0], y, low[1], { w, d, floors, wall: look(pick(plasters)), frame: look("#5a4433", T.log), roof: look(roofs[Math.floor(rand() * (kind === 2 ? 5 : 4.35))], T.roof), along: (kind + k) % 2 ? (sideways ? "x" : "z") : sideways ? "z" : "x", face: facing as 0 | 1 | 2 | 3, dice: rand, chimney: rand() < 0.7 });
    if (pot) smoke.push(pot);
  }
  // Lanterns, trees and bushes in between.
  for (let k = 0; k < 2; k++) for (let a = 0.01; a < 1; a += 0.052 + k * 0.02) { if (Math.abs(a - GORGE) < 0.04) continue; const turn = k + a, r = R0 - turn * WIDE + 2.9 - warp(a), x = Math.round(Math.sin(a * TURN) * r * 1.08), z = Math.round(Math.cos(a * TURN) * r), h = at(x, z); if (h > 0 && !b.has(x, h + 1, z)) lantern(b, x, h + 1, z); }
  for (const [place, h] of height) {
    const [x, z] = place.split(",").map(Number), g = ground(x, z); if (h < 2 || g.top || g.turn < 0 || g.off < -0.2 || b.has(x, h + 1, z) || b.get(x, h, z)?.texture !== T.grass) continue; const luck = rand();
    if (luck < 0.035 && g.off < 2.4) spruce(b, x, h + 1, z, 6 + Math.floor(rand() * 5), pines, rand); else if (luck < 0.05 && g.off < 2.4) oak(b, x, h + 1, z, 1.7 + rand() * 0.8, oaks, rand);
    else if (luck < 0.2) b.part(x + 0.1, h + 1, z + 0.1, 0.8, 0.6 + rand() * 0.4, 0.8, look(pick(oaks), T.leaves)); else if (luck < 0.3) b.part(x + 0.3, h + 1, z + 0.3, 0.4, 0.5, 0.4, look(pick(["#f7c532", "#ffffff", "#f7a9ca"])));
  }
  { const a = 0.045, r = R0 - (1 + a) * WIDE + 0.4, x = Math.round(Math.sin(a * TURN) * r * 1.08) - 6, z = Math.round(Math.cos(a * TURN) * r), h = Math.max(at(x, z), 9); oak(b, x, h + 1, z, 3.5, pinks, rand, look("#6b4a3a", T.log)); }

  // The castle: a wall with towers, a gate, the hall, and the great tower over everything.
  const y = TOP + 1;
  disc(0, 0, KEEP - 0.4, (x, z, away) => { if (away < KEEP - 1.7) return; if (at(x, z) < 0 && gorge(x, z).far < KEEP - 2) return; for (let i = 0; i < 4; i++) if (!(Math.abs(x) <= 1 && z > 0)) b.put(x, y + i, z, i === 3 ? trim : white(i)); if ((Math.round(Math.atan2(x, z) * KEEP) & 1) === 0) b.put(x, y + 4, z, trim); });
  for (const s of [-1, 1]) { tower(b, s * 3 + (s > 0 ? 0 : 0), y, KEEP - 1, { r: 1.9, h: 7, wall: white, trim, windows: [3] }); b.part(s * 3 + 0.1 - (s > 0 ? 0 : 0), y + 1.2, KEEP + 1.2, 0.8, 3, 0.12, look("#f7c532", T.cloth)); }
  for (let x = -1; x <= 1; x++) { for (let i = 4; i < 6; i++) b.put(x, y + i, KEEP - 1, white(i)); b.put(x, y + 6, KEEP - 1, trim); for (let i = 0; i < 4; i++) b.part(x + 0.4, y + i, KEEP - 1.4, 0.2, 1, 0.2, IRON); }
  b.part(-0.15, y + 4.1, KEEP, 1.3, 1.3, 0.25, GOLD); b.lamp([0.5, y + 2, KEEP + 1.5], 9, 2); b.lamp([0.5, y + 2, KEEP - 3], 8, 1);
  for (const [a, h, roof, r] of [[0.14, 5, undefined, 1.9], [0.27, 10, azure, 2.2], [0.44, 10, navy, 1.9], [0.57, 11, azure, 1.9], [0.72, 11, navy, 2.2], [0.9, 5, undefined, 1.9]] as const) tower(b, Math.round(Math.sin(a * TURN) * (KEEP - 1.4)), y, Math.round(Math.cos(a * TURN) * (KEEP - 1.4)), { r, h, wall: white, trim, roof, top: r * 3.4, windows: h > 6 ? [h - 5] : [], flag: h > 10 ? look("#f7c532", T.cloth) : undefined });
  // The hall with its tall windows.
  for (let x = -9; x <= 1; x++) for (let z = -3; z <= 4; z++) if (x === -9 || x === 1 || z === -3 || z === 4) for (let i = 0; i < 9; i++) { const tall = z === 4 && [-7, -5, -3, -1].includes(x) && i > 2 && i < 7, post = z === 4 && [-8, -6, -4, -2, 0].includes(x); b.put(x, y + i, z, i === 0 || i === 8 ? trim : tall ? WINDOW : post ? trim : white(i)); }
  for (const x of [-7, -5, -3, -1]) b.lamp([x + 0.5, y + 5, 6], 7);
  for (let i = 0; i < 6; i++) for (let x = -10; x <= 2; x++) for (const z of [-4 + i, 5 - i]) { b.put(x, y + 9 + i * 2, z, azure); b.put(x, y + 10 + i * 2, z, azure); if ((x === -9 || x === 1) && i > 0) for (let q = y + 9; q < y + 9 + i * 2; q++) if (!b.has(x, q, z)) b.put(x, q, z, q === y + 11 && Math.abs(z - 0.5) < 1 ? WINDOW : white(8)); b.part(x, y + 9 + i * 2, i > 4 ? z : z < 0.5 ? z - 0.5 : z + 1, 1, 0.6, 0.5, azure); }
  for (let x = -10; x <= 2; x += 2) b.part(x + 0.3, y + 20.8, 0.4, 0.4, 0.9, 0.4, GOLD);
  tower(b, -8, y, -5, { r: 2.4, h: 21, wall: white, trim, roof: navy, top: 9, windows: [8, 13, 17], flag: look("#2f8fe8", T.cloth) });
  // The great tower and the small ones that hang on it.
  tower(b, 4, y, -3, { r: 3.6, h: 27, wall: white, trim, roof: azure, top: 14, windows: [6, 11, 16, 21, 24], flag: look("#f7c532", T.cloth) });
  for (const [dx, dz, h, base] of [[4, 2, 9, 14], [-4, 1, 8, 17], [1, 4, 7, 9]] as const) { for (let i = 0; i < 3; i++) disc(4 + dx, -3 + dz, 0.5 + i * 0.45, (x, z) => b.put(x, y + base - 3 + i, z, trim)); tower(b, 4 + dx, y + base, -3 + dz, { r: 1.5, h, wall: white, trim, roof: navy, top: 6, crown: false, windows: [3, 5] }); }
  disc(4, -3, 5, (x, z, away) => { if (away > 3.4) { b.put(x, y + 18, z, trim); if (away > 4.3) b.part(x + 0.2, y + 19, z + 0.2, 0.6, 0.9, 0.6, trim); } });
  for (const [x, z] of [[4, 2], [8, -3], [0, -3]]) b.lamp([x + 0.5, y + 20.5, z + 0.5], 7, 1);
  for (const [x, z] of [[-4, 8], [6, 7], [0, 7]] as const) lantern(b, x, y, z, 2.6, 9); oak(b, 7, y, 5, 1.9, oaks, rand); spruce(b, -10 + 4, y, 7, 7, pines, rand);

  // The harbour: a quay of stone, a long pier, a crane, stalls and crates.
  const plank = (x: number, h: number, z: number) => b.put(x, h, z, look(pick(["#a9855c", "#9c794f", "#b38f66"]), T.planks));
  for (let x = -4; x <= 14; x++) for (let z = 25; z <= 36; z++) { if (at(x, z) > 2 || Math.hypot(x - 4, z - 24) > 13.2) continue; for (let i = -2; i < 2; i++) b.put(x, i, z, masonry(i + 6)); b.put(x, 2, z, look(pick(["#cfd6dc", "#c3ccd4", "#dbe1e6"]), T.brick)); for (let i = 3; i < 9; i++) if (b.get(x, i, z)?.texture === T.leaves) b.clear(x, i, z); }
  for (let z = 36; z <= 49; z++) for (let x = 1; x <= 3; x++) { plank(x, 1, z); if (z % 4 === 0 && x !== 2) { b.part(x + 0.25, -2, z + 0.25, 0.5, 4.8, 0.5, DARK); } } for (let x = 4; x <= 9; x++) for (let z = 45; z <= 47; z++) { plank(x, 1, z); if (x === 9 && z !== 46) b.part(x + 0.25, -2, z + 0.25, 0.5, 4.6, 0.5, DARK); }
  for (const [x, z] of [[1, 40], [3, 44], [1, 48], [9, 46]]) lantern(b, x, 2, z, 2.6, 9);
  const crate = (x: number, z: number, s = 1) => b.part(x, 3, z, s, s, s, WOOD); crate(-2, 32); crate(-1, 32.2, 0.9); crate(-1.6, 31, 1.1); b.part(-1.8, 4, 32, 0.9, 0.9, 0.9, WOOD); crate(8, 31); crate(8.2, 32.1, 0.8); crate(9.2, 31.2, 0.9);
  for (let i = 0; i < 9; i++) b.part(10.35, 3 + i, 32.35, 0.5, 1, 0.5, DARK); for (let i = 0; i < 6; i++) b.part(10.4 + i * 0.4, 11.4 + i * 0.35, 32.4 + i, 0.45, 0.5, 1, DARK); b.part(12.55, 7.4, 37.5, 0.12, 6, 0.12, IRON); b.part(12.1, 6.4, 37.05, 1, 1, 1, WOOD);
  for (const [x, z, paint] of [[-3, 28, "#2f8fe8"], [5, 30, "#f7c532"]] as const) { for (const [i, j] of [[0, 0], [3, 0], [0, 2], [3, 2]]) b.part(x + i + 0.35, 3, z + j + 0.35, 0.3, 3, 0.3, DARK); for (let i = 0; i < 4; i++) b.part(x + i, 6, z - 0.3, 1, 0.35, 3.6, look(i % 2 ? "#ffffff" : paint, T.cloth)); b.part(x + 0.3, 3, z + 2.1, 3.4, 1.1, 0.8, WOOD); b.lamp([x + 2, 5.4, z + 2], 7, 1); b.part(x + 1.8, 5.4, z + 1.4, 0.4, 0.5, 0.4, LAMP); }

  // The lighthouse on its own rock, tied to the island by a bridge.
  const islet = (cx: number, cz: number, r: number, h: number, top: () => Look) => disc(cx, cz, r + 2.5, (x, z, away) => { const edge = r + 0.9 * Math.sin(Math.atan2(z - cz, x - cx) * 5 + cx), up = away < edge - 1.6 ? h : away < edge ? h - 1 - Math.floor(rand() * 2) : away < edge + 1.4 ? 0 : -9; if (up < 0) return; height.set(`${x},${z}`, Math.max(at(x, z), up)); for (let i = -2; i < up; i++) if (!b.has(x, i, z)) b.put(x, i, z, rock(i + 2)); if (!b.has(x, up, z)) b.put(x, up, z, up < h ? rock(up + 4) : top()); });
  islet(-42, 15, 6, 5, () => look(pick(greens), T.grass));
  tower(b, -42, 6, 14, { r: 3, h: 21, wall: i => look(Math.floor(i / 4) % 2 ? "#2f8fe8" : "#f6f8fa", T.plain), trim: look("#e2e8ee", T.brick), windows: [4, 12] });
  disc(-42, 14, 2, (x, z, away) => { for (let i = 0; i < 3; i++) b.put(x, 28 + i, z, away > 1.3 ? LAMP : look("#fff1c4", T.lamp, { glow: 1 })); }); disc(-42, 14, 3, (x, z) => b.put(x, 31, z, azure)); disc(-42, 14, 2, (x, z) => b.put(x, 32, z, azure)); disc(-42, 14, 1, (x, z) => b.put(x, 33, z, azure)); b.part(-41.7, 34, 14.3, 0.4, 2.4, 0.4, GOLD); b.lamp([-41.5, 29, 18], 12, 9); b.lamp([-37.5, 29, 14.5], 10, 0);
  for (let x = -37; x <= -25; x++) for (let z = 12; z <= 14; z++) { const u = Math.abs(((x + 31) % 6 + 6) % 6 - 3) / 3; for (let q = 3 - Math.round((1 - Math.sqrt(1 - u * u)) * 3); q < 5; q++) if (!b.has(x, q, z)) b.put(x, q, z, masonry(q + 4)); if (!b.has(x, 5, z)) b.put(x, 5, z, road()); if (z !== 13 && !b.has(x, 6, z)) b.part(x, 6, z + 0.2, 1, 0.7, 0.6, trim); if (u === 1 && at(x, z) < 0) for (let q = -2; q < 2; q++) b.put(x, q, z, masonry(q + 4)); }

  // The windmill among its fields.
  islet(41, 7, 9.5, 3, () => look(pick(greens), T.grass));
  disc(41, 7, 7.6, (x, z) => { if (b.get(x, 3, z)?.texture !== T.grass) return; if (x > 41 && (x - 41) % 5 !== 0) { b.put(x, 3, z, look("#7b5b3b", T.planks)); for (let i = 0; i < 3; i++) b.part(x + rand() * 0.7, 4, z + rand() * 0.7, 0.24, 0.7 + rand() * 0.5, 0.24, look(pick(["#f0c23c", "#e6b22e", "#f7d25e"]))); } else if (rand() < 0.12) b.part(x + 0.2, 4, z + 0.2, 0.6, 0.6, 0.6, look(pick(oaks), T.leaves)); });
  for (let i = 0; i < 11; i++) disc(37, 6, 3.2 - i * 0.11, (x, z, away) => { if (away > 1.4) b.put(x, 4 + i, z, i === 0 ? trim : (i === 3 || i === 7) && (x === 37 || z === 6) && (z > 6 || x > 37) ? WINDOW : look(pick(["#f6f1e6", "#efe8d8"]))); }); disc(37, 6, 3.3, (x, z) => b.put(x, 15, z, navy)); disc(37, 6, 2.4, (x, z) => b.put(x, 16, z, navy)); disc(37, 6, 1.3, (x, z) => b.put(x, 17, z, navy)); b.part(37.2, 14.4, 9, 0.6, 0.6, 1.4, DARK); b.lamp([37.5, 8, 11.5], 8, 1); spruce(b, 34, 4, 1, 8, pines, rand); oak(b, 47, 4, 1, 2.1, oaks, rand); lantern(b, 40, 4, 12);
  for (let x = 26; x <= 33; x++) for (let z = 7; z <= 8; z++) if (!b.has(x, 3, z) || at(x, z) < 3) { if (!b.has(x, 3, z)) plank(x, 3, z); if (x % 3 === 0) b.part(x + 0.3, -2, z + 0.3, 0.4, 5, 0.4, DARK); b.part(x, 4, z === 7 ? 7.05 : 8.8, 1, 0.55, 0.15, DARK); }

  // Single rocks in the sea.
  for (const [x, z, r, h] of [[-27, 33, 2.2, 3], [24, 36, 2.6, 4], [29, 32, 1.5, 2], [-20, 43, 1.4, 1], [-52, 28, 1.8, 2], [52, 22, 2.2, 3], [30, -30, 3, 6], [-34, -24, 3, 7], [-48, 2, 1.5, 2]] as const) islet(x, z, r, h, () => rand() < 0.5 ? look(pick(greens), T.grass) : rock(12));
  return { build: b, smoke, height };
}

/** Turns around (0, 0, 0): four sails of the windmill. */
export function sails() {
  const b = new Build(); b.part(-0.6, -0.6, -0.3, 1.2, 1.2, 0.8, DARK);
  for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) for (let i = 1; i < 9; i++) { b.part(dx * i - (dx ? 0.5 : 0.15), dy * i - (dy ? 0.5 : 0.15), 0, dx ? 1 : 0.3, dy ? 1 : 0.3, 0.3, DARK); if (i > 1) b.part(dx ? dx * i - 0.5 : dy > 0 ? 0.15 : -1.85, dy ? dy * i - 0.5 : dx > 0 ? -1.85 : 0.15, 0.05, dx ? 0.96 : 1.7, dy ? 0.96 : 1.7, 0.14, look(i % 2 ? "#ffffff" : "#eaf1f7", T.cloth)); }
  return b;
}

/** A two-masted ship, bow towards +x, water line at y = 0. */
export function ship() {
  const b = new Build(), hull = look("#7c5637", T.planks), belt = look("#f7c532"), sail = (x: number, y: number, w: number, h: number) => { for (let i = 0; i < h; i++) { const belly = Math.sin(Math.PI * (i + 0.5) / h) * 1.3; b.part(x + belly, y + i, -w / 2 + 0.5, 0.3, 1, w, look(i === Math.floor(h / 2) ? "#2f8fe8" : "#fbfcfd", T.cloth, { glow: 0.03 })); } };
  for (let x = -8; x <= 8; x++) { const half = Math.min(2.6, 1 + (9 - Math.abs(x)) * (x > 0 ? 0.42 : 0.7)), lift = x > 5 ? 1 : x < -4 ? 2 : 0; for (let z = -Math.floor(half); z <= Math.floor(half); z++) for (let y = -1; y <= 1 + lift; y++) { const side = Math.abs(z) === Math.floor(half) || x === -8 || x === 8; if (y < 1 || side || y === 1 + lift) b.put(x, y, z, y === 1 ? belt : side ? hull : look("#b08a5e", T.planks)); } if (lift || true) for (const s of [-1, 1]) b.part(x, 2 + lift, s * Math.floor(half) + 0.35, 1, 0.5, 0.3, DARK); }
  for (const z of [-1, 1]) b.put(-8, 2, z, WINDOW); b.put(-8, 2, 0, WINDOW); b.lamp([-9.4, 3, 0.5], 6, 1.2); b.lamp([0, 4, 0.5], 6, 0);
  for (const [x, h] of [[-2, 15], [4, 13]]) { b.part(x + 0.3, 1, 0.3, 0.4, h, 0.4, DARK); for (const at of [h - 1.5, h - 7.6]) b.part(x + 0.35, at, -3, 0.3, 0.3, 7, DARK); sail(x + 0.6, h - 6.6, 6, 5); if (h > 13) sail(x + 0.6, 3.2, 7, 4); b.part(x + 0.4, h + 0.6, 0.45, 1.8, 0.9, 0.1, look("#f7c532", T.cloth, { wave: true, glow: 0.1 })); }
  for (let i = 0; i < 6; i++) b.part(8.5 + i * 0.7, 2.6 + i * 0.35, 0.35, 0.8, 0.3, 0.3, DARK); b.part(-8.4, 5, 0.3, 0.4, 0.6, 0.4, LAMP);
  return b;
}
export function boat() { const b = new Build(); for (let x = 0; x < 4; x++) for (let z = 0; z < 2; z++) b.part(x, -0.3, z, 1, 0.4, 1, WOOD); b.part(0, 0.1, 0, 4, 0.5, 0.25, DARK); b.part(0, 0.1, 1.75, 4, 0.5, 0.25, DARK); b.part(-0.2, 0.1, 0, 0.3, 0.6, 2, DARK); b.part(3.9, 0.1, 0, 0.3, 0.7, 2, DARK); b.part(1.7, 0.1, 0.2, 0.5, 0.25, 1.6, WOOD); return b; }
