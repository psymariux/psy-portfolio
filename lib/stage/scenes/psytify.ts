import { bone, bones, mixPose, pose, type Pose } from "../figure.ts";
import { between, camera, clamp, ease, frame, glide, hex, keys, mix, mix3, multiply, place, random, unit } from "../math.ts";
import type { Draw, Light, Picture } from "../kit.ts";
import type { SceneMaker } from "../stage.ts";
import { unpack } from "../pack.ts";
import { AZURE, blinker, GOLD, WHITE } from "./hero.ts";
import { makeTitle } from "./title.ts";

const AMBER = hex("#b06f05"), BEAT = 2.05;
/** Four bars of dancing; every step lands on the beat. */
const steps: Pose[] = [
  pose({ body: [0.05, 0.35, 0.12], right: [-2.9, 0, -0.2], left: [-0.6, 0, 0.5], rightLeg: [-0.55, 0, -0.1], leftLeg: [0.25, 0, 0.12], head: [0.18, -0.2, 0.1] }),
  pose({ body: [0.05, -0.35, -0.12], right: [-0.6, 0, -0.5], left: [-2.9, 0, 0.2], rightLeg: [0.25, 0, -0.12], leftLeg: [-0.55, 0, 0.1], head: [0.18, 0.2, -0.1] }),
  pose({ body: [-0.05, 0, 0.08], right: [-2.7, 0, -0.7], left: [-2.7, 0, 0.7], rightLeg: [0, 0, -0.28], leftLeg: [0, 0, 0.28], head: [-0.2, 0, 0] }),
  pose({ body: [0.2, 0, -0.05], right: [-1.5, 0, 0.35], left: [-1.5, 0, -0.35], rightLeg: [-0.7, 0, -0.05], leftLeg: [-0.7, 0, 0.05], bow: 0.12, head: [0.28, 0, 0] }),
];

export const psytify: SceneMaker = async kit => {
  const [pack, mark, quiet, singing] = await Promise.all([unpack(kit, "/stage/psytify.bin"), kit.image("/brand/psytify.svg", [768, 768]), kit.image("/brand/psytify-dj-listening.webp"), kit.image("/brand/psytify-dj-speaking.webp")]);
  const { deck, record, arm, headphones, sleeve, one, two } = pack.models, title = makeTitle(kit, "Psytify", { paint: "#ffffff", mark: "#0b0b0d" }), joints = new Float32Array(96), bars = kit.batch(1500), blink = blinker(21), dice = random(5);
  const notes = Array.from({ length: 9 }, () => ({ a: dice() * 6.28, r: 14 + dice() * 20, s: 0.08 + dice() * 0.06, o: dice(), two: dice() < 0.5, w: dice() * 6 })); let spin = 0, scratch = 0;

  return {
    still: 0.62,
    tap() { scratch = 1; },
    frame(m): Picture {
      const { p, time } = m, beat = time * BEAT, pulse = Math.exp(-(beat % 1) * 4.2), land = glide(p, -0.35, 0.22); scratch = Math.max(0, scratch - m.dt * 1.6); spin += m.dt * (1.35 - Math.sin(scratch * Math.PI) * 9);
      const aside = m.tall ? 0 : glide(p, 0.34, 0.54);
      const above = frame({ target: [0, 0, 0], yaw: 0.9, pitch: 1.45, box: [31, 31], area: [0, 0, 1, m.safe], fov: 0.5 }, m.aspect), floor = frame({ target: [2, 11, 0], yaw: keys(p, [0, 0.5], [1, -0.42]) + m.pointer.x * 0.06 * m.pointer.on, pitch: keys(p, [0.1, 0.36], [1, 0.24]), box: m.tall ? [54, 62] : [72, 50], area: m.tall ? [0.02, 0.2 * m.safe, 0.98, mix(0.72, 0.6, glide(p, 0.25, 0.42)) * m.safe] : [0.02 + aside * 0.0, 0.2 * m.safe, 0.98 - aside * 0.3, 0.99 * m.safe], fov: 0.5 }, m.aspect);
      const cam = camera(between(above, floor, land), m.aspect), light: Light = { sun: unit([0.6, 0.78, 0.42]), strength: 1, tint: [0.72, 0.62, 0.46], above: [0.74, 0.7, 0.66], below: [0.62, 0.48, 0.36], fog: GOLD, density: 0, night: 0.2, lamps: 0, centre: [0, 6, -4], reach: 50 };

      // He dances on the record while it turns under him.
      const k = 0.66, i = Math.floor(beat / 1) % 4, next = steps[(i + 1) % 4], t = ease(clamp((beat % 1) * 2.1)), hop = Math.abs(Math.sin(beat * Math.PI)) * 2.1; const now = mixPose(steps[i], next, t); now.body = [now.body[0], now.body[1] + Math.sin(scratch * Math.PI) * 5, now.body[2]];
      const root = place([0, hop + 0.1, 0.5], [0, cam.yaw * 0.6, 0], k); bones(root, now, joints);
      const draws: Draw[] = [kit.sheet(place([0, -11, 0], [-Math.PI / 2, 0, 0], 900), GOLD, AMBER, 0.86), kit.faces(deck, place([0, 0, 0])), kit.faces(record, place([0, 0, 0], [0, -spin, 0])), kit.faces(arm, place([28, 0.2, -16], [0, -0.62 + Math.sin(time * 0.6) * 0.03 - scratch * 0.12, 0]))];
      draws.push(kit.logo(mark, multiply(place([0, 0.12, 0], [0, -spin, 0]), place([0, 0, 0], [-Math.PI / 2, 0, 0])), { half: 6.2, thick: 0.1, own: 0.5, cast: false }));
      const cover = multiply(place([m.tall ? -13 : -26, 8.6, m.tall ? -23 : -17], [0, 0.42 + cam.yaw * 0.25, 0]), place([0, 0, 0], [-0.2, 0, 0.05 + Math.sin(beat * Math.PI) * 0.02]));
      draws.push(kit.faces(sleeve, cover), kit.logo(mark, multiply(cover, place([0, -0.4, 1.3])), { half: 9.4, thick: 0.6, own: 0.6, shine: (time * 0.4) % 3 - 0.4 }));
      draws.push(kit.figure(joints, { blink: blink(time) }), kit.faces(headphones, multiply(bone(joints, 0) as Float32Array, place([0, 0, 0]))));

      // The kaki keeps the crowd going, listening on one beat and singing on the next.
      const sing = beat % 2 < 1; draws.push(kit.logo(sing ? singing : quiet, place([m.tall ? 17 : 27, 8.5 + pulse * 1.8, m.tall ? -20 : -15], [0, cam.yaw * 0.8 - 0.25, Math.sin(beat * Math.PI) * 0.12]), { half: 10.5 + pulse * 0.6, thick: 2, edge: hex("#7a2a08"), own: 0.42 }));
      // Sound, as far as the eye can see: rings of blocks that run outwards.
      bars.clear(); const cell = 5, reach = m.tall ? 13 : 18; for (let x = -reach; x <= reach; x++) for (let z = -13; z <= 9; z++) { const px = x * cell + 2, pz = z * cell - 2; if (px > -32 && px < 38 && pz > -30 && pz < 30) continue; const away = Math.hypot(px, pz), wave = Math.max(0, Math.sin(away * 0.13 - beat * Math.PI)) ** 3, own = 0.5 + 0.5 * Math.sin(x * 2.3 + z * 1.7 + Math.floor(beat) * 1.3), h = 0.7 + (wave * 9 + own * 2.6 * pulse) * clamp(1.5 - away / 105) * land; bars.add([px, -11 + h / 2, pz], [cell * 0.8, h, cell * 0.8], mix3(GOLD, mix3(WHITE, AZURE, clamp((h - 5) / 6)), clamp(h / 5 - 0.2)), 0.06); }
      draws.push(kit.cubes(bars));
      for (const n of notes) { const q = (time * n.s + n.o) % 1, a = n.a + time * 0.2, s = 0.62 * Math.min(1, q * 6, (1 - q) * 6) * land; if (s > 0.02) draws.push(kit.faces(n.two ? two : one, place([Math.sin(a) * n.r, q * 40, Math.cos(a) * n.r - 6], [0, cam.yaw + Math.sin(time + n.w) * 0.5, Math.sin(time * 2 + n.w) * 0.25], s))); }
      return { camera: cam, light, sky: { zenith: GOLD, horizon: GOLD, ground: GOLD, halo: WHITE, blaze: [0, 1, 0], power: 0, stars: 0 }, draws, front: title(m, glide(p, -0.05, 0.16), 0, { tint: [0.7, 0.62, 0.48], above: [0.86, 0.84, 0.82], below: [0.62, 0.46, 0.26] }).front };
    },
  };
};
