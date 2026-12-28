import { blend, Build, dice } from "../voxels.ts";
import { disc, GOLD, IRON, look, T } from "./parts.ts";

/** What stands behind the picture: five machines on one long floor, joined by a belt. Everything runs from left to right. */
export const STATIONS = { website: 0, api: 31, data: 61, video: 93, rooms: 134 } as const, BELT = { y: 4, z: 7, from: 9, to: 112 };
export const WALL = { columns: 9, rows: 5, w: 4.8, h: 3.2, x: STATIONS.rooms, y: 15, z: -2 };
const body = ["#3b2ca0", "#4231b0", "#362892"], pale = look("#d9d0ff", T.brick), violet = look("#7154f5"), glow = look("#a996ff", T.lamp, { glow: 0.9 }), white = look("#f4f1ff"), ink = look("#130e30");

export function factory() {
  const b = new Build(), rand = dice(31), pick = (l: string[]) => l[Math.floor(rand() * l.length)], shell = (y: number) => look(blend(pick(body), "#6a52e6", y / 34), T.brick);
  const block = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, l: ReturnType<typeof look> | ((y: number) => ReturnType<typeof look>) = shell) => { for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) if (x === x0 || x === x1 || y === y0 || y === y1 || z === z0 || z === z1) b.put(x, y, z, typeof l === "function" ? l(y) : l); };
  // The floor: tiles, a walkway with a light line in front, columns and pipes behind.
  for (let x = -22; x <= 162; x++) for (let z = -13; z <= 15; z++) { b.put(x, -1, z, z === 10 ? glow : z > 10 ? look(pick(["#2a2166", "#2e2470"]), T.planks) : look((x + z) % 8 < 1 || x % 8 === 0 ? "#1b1547" : pick(["#221a56", "#251d5c", "#1f1850"]), T.plain)); if (z === 15) b.put(x, -2, z, look("#171139")); }
  for (let x = -20; x <= 160; x += 12) { for (let y = 0; y < 34; y++) for (const o of [0, 1]) b.put(x + o, y, -13, look(blend("#2b2070", "#1a1346", y / 34), T.brick)); b.part(x + 0.4, 20, -11.9, 1.2, 3, 0.8, look("#ffd98a", T.lamp, { glow: 1 })); b.lamp([x + 1, 21.5, -10], 13, 2.4); }
  for (const [y, z, paint] of [[27, -10, "#5a44cc"], [29, -11, "#7154f5"], [25, -11, "#3f2fa6"]] as const) for (let x = -22; x <= 162; x++) { b.put(x, y, z, look(paint)); if (x % 9 === 0) for (const [dy, dz] of [[1, 0], [-1, 0], [0, 1]]) b.part(x, y + dy * 0.6 + (dy < 0 ? 0.35 : 0), z + dz * 0.6, 1, dy ? 0.65 : 1, dz ? 0.65 : 1, pale); }

  // The belt on its legs.
  for (let x = BELT.from; x <= BELT.to; x++) { for (let z = BELT.z - 1; z <= BELT.z + 1; z++) b.part(x, BELT.y - 1, z, 1, 1, 1, look("#4b3cae", T.belt)); for (const z of [BELT.z - 1.35, BELT.z + 2]) b.part(x, BELT.y - 1.1, z, 1, 1.4, 0.35, pale); if (x % 7 === 0) for (const z of [BELT.z - 1, BELT.z + 1.4]) b.part(x + 0.3, 0, z, 0.5, 3, 0.5, IRON); }

  // Website: a screen as large as a house, with a play button.
  { const x = STATIONS.website; block(x - 11, 4, -5, x + 10, 19, -3, white); for (let i = x - 10; i <= x + 9; i++) for (let y = 5; y <= 18; y++) b.put(i, y, -3, ink); b.part(x - 2, 0, -5, 4, 4, 2, pale); b.part(x - 6, 0, -6, 12, 0.8, 4, pale);
    b.part(x - 9.4, 16.6, -2, 5, 1, 0.3, violet); for (let i = 0; i < 3; i++) b.part(x + 3 + i * 2, 16.7, -2, 1.4, 0.7, 0.3, look("#5a49a8")); b.part(x - 9.4, 9.4, -2, 18.8, 6.4, 0.3, look("#5b41e0", T.plain, { glow: 0.35 })); for (let i = 0; i < 5; i++) b.part(x - 9.4 + i * 3.85, 5.8, -2, 3.4, 2.8, 0.35, look(["#8a70ff", "#6a51ea", "#a893ff", "#5a40d8", "#7f66fb"][i], T.plain, { glow: 0.3 }));
    for (let i = 0; i < 5; i++) b.part(x - 1.6 + i * 0.7, 10.3 + i * 0.44, -1.7, 0.72, 4.6 - i * 0.88, 0.5, look("#f7c532", T.lamp, { glow: 0.9 })); b.lamp([x, 12, 2], 20, 0); }

  // API: a housing with an open front for the wheels, funnels on top, three ways out.
  { const x = STATIONS.api; block(x - 10, 0, -7, x + 10, 19, -1); for (let i = x - 8; i <= x + 8; i++) for (let y = 3; y <= 17; y++) { b.clear(i, y, -1); b.put(i, y, -4, ink); } for (let i = x - 9; i <= x + 9; i++) { b.put(i, 2, -1, GOLD); b.put(i, 18, -1, GOLD); } for (let y = 2; y <= 18; y++) { b.put(x - 9, y, -1, GOLD); b.put(x + 9, y, -1, GOLD); }
    for (const [i, h] of [[-6, 5], [0, 7], [6, 4]]) { disc(x + i, -4, 2.2, (p, q, away) => { for (let y = 20; y < 20 + h; y++) if (away > 1) b.put(p, y, q, y === 19 + h ? pale : violet); }); b.lamp([x + i, 20 + h + 1, -2], 7, 1); }
    for (const i of [-5, 0, 5]) { block(x + i - 1, 0, 0, x + i + 1, 3, 5, pale); b.part(x + i - 0.5, 1, 6, 1, 1.4, 0.3, glow); } b.lamp([x, 10, 2], 16, 0); }

  // Data: tall drums that never forget, and a small stack that answers at once.
  { const x = STATIONS.data; for (const [i, h, r] of [[-7, 20, 5], [4, 15, 4.4]] as const) for (let y = 0; y < h; y++) disc(x + i, -4, r - (y === h - 1 ? 0.8 : 0), (p, q, away) => { if (away > r - 1.6 || y === h - 1) b.put(p, y, q, y % 5 === 4 ? glow : y % 5 === 0 ? pale : look(blend("#4433b4", "#6d55ea", y / h))); });
    for (let i = 0; i < 5; i++) b.part(x + 10 + (i % 2) * 0.4, i * 2.4, -5 + (i % 2) * 0.3, 4.6, 2, 4.6, look(i % 2 ? "#f7c532" : "#ffe08a", T.plain, { glow: 0.12 })); b.lamp([x - 7, 10, 3], 13, 0); b.lamp([x + 4, 8, 3], 11, 0); b.lamp([x + 12, 6, 2], 8, 1); }

  // Video: a graphics card the size of a bus, with a press underneath it.
  { const x = STATIONS.video; block(x - 17, 14, -5, x + 17, 24, 2, (y: number) => look(y === 14 || y === 24 ? "#d9d0ff" : blend("#251b66", "#33268a", (y - 14) / 10))); for (const i of [-9, 9]) { disc(0, 0, 4.6, (p, q) => { b.clear(x + i + p, 19 + q, 2); b.put(x + i + p, 19 + q, 0, ink); }); disc(0, 0, 5.5, (p, q, away) => { if (away > 4.6) b.put(x + i + p, 19 + q, 3, Math.abs(p) + Math.abs(q) > 5 ? violet : GOLD); }); }
    b.part(x - 2.6, 16, 3, 5.2, 6, 0.5, violet); for (let i = 0; i < 4; i++) b.part(x - 1 + i * 0.6, 17.4 + i * 0.4, 3.5, 0.62, 3.2 - i * 0.8, 0.4, white); for (let i = x - 16; i <= x + 16; i += 2) b.part(i, 25, -4.6, 0.8, 2.6, 6.4, pale); for (let i = x - 17; i <= x + 17; i++) b.part(i, 13.55, 2.1, 1, 0.45, 0.8, look("#f7c532", T.lamp, { glow: 1 }));
    for (const i of [-11, 0, 11]) { block(x + i - 2, 14, 3, x + i + 2, 17, 9, look('#d9d0ff', T.brick)); b.part(x + i - 1.6, 13.2, 6, 3.2, 0.8, 3.2, GOLD); }
    for (const i of [-18, 18]) for (const z of [-4, 1]) for (let y = 0; y < 14; y++) b.put(x + i, y, z, IRON); for (const i of [-9, 9, 0]) b.lamp([x + i, 12.5, 4], 13, 0); }

  // Rooms: the scaffold of the television wall.
  { const { x, y, z, columns, rows, w, h } = WALL, W = columns * w / 2, H = rows * h / 2; for (let i = 0; i <= columns; i++) b.part(x - W + i * w - 0.2, 0, z - 1.4, 0.4, y + H + 0.4, 0.8, pale); for (let j = 0; j <= rows; j++) b.part(x - W - 0.4, y - H + j * h - 0.2, z - 0.8, 2 * W + 0.8, 0.4, 0.7, pale); for (let i = x - 20; i <= x + 20; i++) b.part(i, 0, z - 2, 1, 1.4, 4, look("#4231b0", T.brick)); for (const i of [-14, 0, 14]) b.lamp([x + i, 12, 6], 24, 0); }
  return b;
}

/** A toothed wheel around the z axis. */
export function gear(r: number, teeth: number, paint: string) {
  const b = new Build(); disc(0, 0, r, (x, y, away) => { if (away > r - 2.2 || Math.abs(x) < 0.8 || Math.abs(y) < 0.8) for (let z = 0; z < 2; z++) b.part(x - 0.5, y - 0.5, z, 1, 1, 1, look(paint)); });
  for (let i = 0; i < teeth; i++) { const a = i / teeth * Math.PI * 2; b.part(Math.cos(a) * (r + 0.7) - 0.8, Math.sin(a) * (r + 0.7) - 0.8, 0.1, 1.6, 1.6, 1.8, look(paint)); } b.part(-1.2, -1.2, -0.3, 2.4, 2.4, 2.8, GOLD); return b;
}
export function fan() { const b = new Build(); for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; for (let s = 1; s < 5; s++) b.part(Math.cos(a + s * 0.09) * s - 0.6, Math.sin(a + s * 0.09) * s - 0.6, 0, 1.2, 1.2, 0.4, look(i % 2 ? "#8a73ff" : "#cbbfff")); } b.part(-1, -1, -0.2, 2, 2, 1, GOLD); return b; }
export function press() { const b = new Build(); b.part(-1, 3, -1, 2, 5, 2, pale); b.part(-2.4, 0.6, -1.9, 4.8, 2.4, 3.8, violet); b.part(-2.5, 0, -2, 5, 0.6, 4, GOLD); return b; }
