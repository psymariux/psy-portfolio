import { bones, mixPose, pose } from "../figure.ts";
import { word } from "../letters.ts";
import { camera, clamp, ease, frame, glide, hex, mix, place, random, settle, TAU, unit, type V3 } from "../math.ts";
import { look, T } from "../builds/parts.ts";
import { bake, Build } from "../voxels.ts";
import type { Draw, Picture } from "../kit.ts";
import type { SceneMaker } from "../stage.ts";
import { AZURE, blinker, DUSK, GOLD, INK, studio, WHITE } from "./hero.ts";

function envelope() { const b = new Build(), paper = look("#ffffff", T.plain), line = look("#c9d6e2"); for (let x = -8; x < 8; x++) for (let y = -5; y < 5; y++) { b.put(x, y, 0, paper); const fold = Math.round(4 - Math.abs(x + 0.5) * 0.6); if (y === fold - 1 || y === 4 || x === -8 || x === 7 || y === -5) b.part(x, y, 1, 1, 1, 0.25, line); } b.part(-1.5, -1.2, 1, 3, 3, 0.7, look("#f7c532")); b.part(-0.75, -0.45, 1.7, 1.5, 1.5, 0.3, look("#269dff")); return b; }

/** The end is the beginning: the same studio, and he looks over the edge of the letter you write to him. */
export const contact: SceneMaker = kit => {
  const lines = ["Your", "turn."].map((text, i) => { const w = word(text, { paint: i ? "#f7c532" : "#ffffff" }); return { width: w.width, letters: w.letters.map(l => ({ x: l.x, model: kit.model(l.baked) })) }; }), letter = kit.model(bake(envelope(), { quality: 16 })), bits = kit.batch(700), joints = new Float32Array(96), blink = blinker(51), dice = random(77);
  const sparks = Array.from({ length: 420 }, (_, i) => ({ burst: i % 6, a: dice() * TAU, b: Math.acos(dice() * 2 - 1), s: 0.55 + dice() * 0.5, paint: [GOLD, WHITE, hex("#2ca500"), hex("#cc2028"), INK, GOLD][Math.floor(dice() * 6)], q: 0.5 + dice() * 0.7 })); let sentAt = -99, was = false;

  return {
    still: 1, live: true,
    frame(m): Picture {
      const paper = m.live("paper") ?? { left: m.width * 0.45, right: m.width * 0.95, top: m.height * 0.4, bottom: m.height }, head = m.live("turn") ?? paper, { time } = m, sent = document.documentElement.hasAttribute("data-sent"); if (sent && !was) sentAt = m.time; was = sent; const after = m.time - sentAt, gone = after < 60;
      // One unit is one pixel of his skin; the sheet of paper gives the measure and the place.
      const unitPx = m.tall ? clamp((paper.right - paper.left) / 34, 7, 13) : clamp((paper.right - paper.left) / 46, 9, 17), across = m.width / unitPx, high = m.height / unitPx, x = ((paper.left + paper.right) / 2 - m.width / 2) / unitPx, edge = (m.height / 2 - paper.top) / unitPx;
      const cam = camera({ ...frame({ target: [0, 0, 0], yaw: 0, pitch: 0, box: [across, high], fov: 0.3 }, m.aspect), yaw: 0 }, m.aspect, 0.02, 4), field = document.activeElement instanceof HTMLElement && document.activeElement.closest("[data-paper]") ? document.activeElement.getBoundingClientRect() : null;
      const jump = gone ? Math.sin(Math.PI * clamp((after - 0.5) / 0.7)) * 9 + Math.sin(Math.PI * clamp((after - 1.3) / 0.6)) * 5 : 0, peek = glide(m.p, -0.72, -0.2), root = edge - 17.5 - (1 - peek) * 22 + jump + Math.sin(time * 1.5) * 0.14, z = -13;
      // He reads along: his eyes go to the field that is being filled in, otherwise to the pointer.
      const look0: V3 = field ? [0.42 + clamp((field.top - paper.top) / (paper.bottom - paper.top)) * 0.28, clamp((field.left + field.width * 0.3 - (paper.left + paper.right) / 2) / m.width * 2.6, -0.6, 0.6), 0] : m.pointer.on > 0.2 ? [clamp((m.pointer.py - paper.top + 60) / m.height, -0.5, 0.75) * 0.9, clamp((m.pointer.px - (paper.left + paper.right) / 2) / m.width * 1.7, -0.9, 0.9), 0] : [0.16 + Math.sin(time * 0.6) * 0.08, Math.sin(time * 0.45) * 0.35, 0];
      const hold = pose({ right: [-1.22, 0, 0.1], left: [-1.22, 0, -0.1], head: look0 }), cheer = pose({ right: [-2.85, 0, -0.3], left: [-2.85, 0, 0.3], head: [-0.3, 0, 0] }); bones(place([x, root, z], [0, 0, 0]), mixPose(hold, cheer, gone ? glide(after, 0.35, 0.6) * (1 - glide(after, 2.6, 3.1)) : 0), joints);

      const draws: Draw[] = [kit.sheet(place([0, 0, z - 9], [0, 0, 0], 900), AZURE, DUSK, 0.92 * peek), kit.figure(joints, { blink: blink(time) })];
      // "Your turn." stands in its own place on the page, two lines or one.
      const stacked = head.bottom - head.top > (head.right - head.left) * 0.4, total = stacked ? Math.max(lines[0].width, lines[1].width) : lines[0].width + lines[1].width + 6, size = (head.right - head.left) / unitPx / total; let dx = (head.left - m.width / 2) / unitPx, i = 0;
      lines.forEach((l, row) => { const y = (m.height / 2 - (stacked ? head.top : head.bottom)) / unitPx + (stacked ? -(row + 1) * 11 * size - row * 3 * size : 0); for (const g of l.letters) { const drop = 1 - settle(clamp((m.p + 0.62 - i * 0.035) / 0.24)); draws.push(kit.faces(g.model, place([dx + g.x * size, y + drop * 50 + Math.sin(time * 1.4 - i * 0.6) * 0.1, z - 8.6 + 3 * size], [0, -0.16, drop * 0.2 * (i % 2 ? 1 : -1)], size))); i++; } if (!stacked) dx += (l.width + 6) * size; });
      bits.clear();
      if (gone) {
        // The letter leaves: up, a turn, and away; then the sky answers.
        const fly = clamp((after - 0.1) / 1.9), q = ease(fly); if (fly > 0 && fly < 1) draws.push(kit.faces(letter, place([x + Math.sin(q * 5) * 9 * q, edge - 6 + q * q * (high * 0.9), z + 14], [Math.sin(q * 6) * 0.5, q * 9, Math.sin(q * 7) * 0.4], mix(1.1, 0.55, q))));
        for (const s of sparks) { const t = (after - 1.1 - s.burst * 0.26) / 1.7; if (t <= 0 || t >= 1) continue; const out = (1 - (1 - t) ** 3) * 17 * s.s, cx = ((s.burst * 0.37 + 0.18) % 1 - 0.5) * across * 0.8, cy = high * (0.12 + ((s.burst * 0.29) % 0.3)), w = s.q * (1 - t) ** 0.6; bits.add([cx + Math.sin(s.b) * Math.cos(s.a) * out, cy + Math.cos(s.b) * out - t * t * 9, z + 6 + Math.sin(s.b) * Math.sin(s.a) * out * 0.4], [w, w, w], s.paint, 0.55, [t * 6 + s.a, t * 5, 0]); }
        draws.push(kit.cubes(bits));
      }
      return { camera: cam, light: { ...studio([x, edge, z], Math.min(70, across * 0.5)), sun: unit([0.5, 0.55, 0.62]) }, sky: null, draws };
    },
  };
};
