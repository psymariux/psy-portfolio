import { Build, dice } from "../voxels.ts";
import { disc, GOLD, look, T } from "./parts.ts";

/** A record player for giants. The record turns around x = 0, z = 0; its top is at y = 0. */
export const RECORD = 21;
export function deck() {
  const b = new Build(), rand = dice(3), pick = (l: string[]) => l[Math.floor(rand() * l.length)];
  for (let x = -27; x <= 33; x++) for (let z = -25; z <= 25; z++) { const edge = x === -27 || x === 33 || z === -25 || z === 25, corner = (x < -25 || x > 31) && Math.abs(z) > 23; if (corner) continue; for (let y = -8; y <= -3; y++) if (edge || y === -3 || (x < -24 || x > 30 || Math.abs(z) > 22)) b.put(x, y, z, y === -5 ? look("#0b0b0d") : look(pick(["#ffffff", "#fbfbfd", "#f4f5f8"]), T.concrete)); }
  disc(0, 0, RECORD + 1.4, (x, z, away) => { if (away > RECORD - 2) b.put(x, -2, z, look((x + z) % 2 ? "#c9ced6" : "#e6e9ee")); });
  for (const [x, z] of [[-24, 22], [30, 22], [-24, -22], [30, -22]]) b.part(x - 1.5, -11, z - 1.5, 3, 3, 3, look("#0b0b0d"));
  // Buttons, a speed slider and the foot of the arm.
  b.part(25, -2, 17, 5, 1, 4.4, look("#269dff", T.lamp, { glow: 0.5 })); b.part(25.9, -1, 18.6, 1, 0.3, 1.2, look("#ffffff", T.lamp, { glow: 1 })); b.part(27.6, -1, 18.6, 1, 0.3, 1.2, look("#ffffff", T.lamp, { glow: 1 }));
  b.part(28.4, -2, 0, 1, 0.3, 13, look("#0b0b0d")); b.part(27.2, -2, 5, 3.4, 1.6, 1.6, GOLD); disc(28, -16, 3.4, (x, z) => { for (let y = -2; y < 1; y++) b.put(x, y, z, look(y === 0 ? "#c9ced6" : "#0b0b0d")); });
  return b;
}
export function record() {
  const b = new Build(), rand = dice(6);
  disc(0, 0, RECORD, (x, z, away) => { const ring = Math.round(away); b.part(x - 0.5, -1, z - 0.5, 1, 1, 1, away < 7.4 ? look("#fff3df", T.concrete) : look(ring % 5 === 0 ? "#2b2b31" : ring % 2 ? "#121216" : "#1b1b20", T.plain, { glow: rand() < 0.02 ? 0.1 : 0 })); });
  b.part(-0.7, 0, -0.7, 1.4, 1.2, 1.4, look("#c9ced6")); return b;
}
/** The arm turns around its foot; at rest it points along -z... towards the record. */
export function arm() { const b = new Build(); for (let i = 0; i < 27; i++) b.part(-0.6 - Math.max(0, i - 19) * 0.45, 2, i, 1.2, 1.2, 1, look("#d7dbe2")); b.part(-5.4, 0.4, 26, 3, 2.6, 4, look("#0b0b0d")); b.part(-4.5, -0.4, 28, 1, 1, 1, GOLD); b.part(-2, 0, -2, 4, 4, 4, look("#0b0b0d")); b.part(-1.6, 1.4, -7, 3.2, 3, 4, GOLD); return b; }
/** The cover of the record; the mark goes on its front, at z = 0.6. */
export function sleeve() { const b = new Build(); for (let x = -12; x < 12; x++) for (let y = -12; y < 12; y++) b.part(x, y, -0.6, 1, 1, 1.2, look(x === -12 || y === -12 || x === 11 || y === 11 ? "#0b0b0d" : "#ffffff")); return b; }
/** Worn on a head of eight units, whose middle is at (0, 4, 0). */
export function headphones() { const b = new Build(), band = look("#0b0b0d"), cup = look("#ffffff"); for (const s of [-1, 1]) { b.part(s * 4.75 - 0.75, 1.4, -2.2, 1.5, 4.6, 4.4, cup); b.part(s * 5.6 - 0.3, 2.2, -1.4, 0.6, 3, 2.8, GOLD); b.part(s * 4.7 - 0.4, 5.8, -0.7, 0.8, 2.6, 1.4, band); } b.part(-5.1, 8.3, -0.8, 10.2, 0.9, 1.6, band); return b; }
export function note(double = false) { const b = new Build(), ink = look("#0b0b0d"); for (const x of double ? [0, 4] : [0]) { b.part(x - 1.6, 0, 0, 2.6, 2, 1, ink); b.part(x + 0.4, 1, 0, 0.7, 7, 1, ink); } if (double) b.part(0.4, 7, 0, 4.7, 1.4, 1, ink); else { b.part(1, 6.4, 0, 1.4, 1.2, 1, ink); b.part(1.8, 5, 0, 0.8, 1.6, 1, ink); } return b; }
