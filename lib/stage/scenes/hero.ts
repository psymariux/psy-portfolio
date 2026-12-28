import { bones, mixPose, pose, type Pose } from "../figure.ts";
import { CAPITAL, word, type WordStyle } from "../letters.ts";
import { add, arch, between, camera, clamp, ease, frame, glide, hex, mix, place, project, random, settle, span, TAU, unit, type Lens, type V3 } from "../math.ts";
import type { Light, Picture } from "../kit.ts";
import type { Moment, SceneMaker } from "../stage.ts";

export const AZURE = hex("#269dff"), DUSK = hex("#0d4570"), GOLD = hex("#f7c532"), WHITE: V3 = [1, 1, 1], INK = hex("#0b0b0d");
/** The light of the photo he took of himself: one hard sun, everything blue. */
export const studio = (centre: V3, reach: number): Light => ({ sun: unit([0.62, 0.62, 0.48]), strength: 1, tint: [1.02, 0.98, 0.9], above: [0.7, 0.74, 0.8], below: [0.48, 0.55, 0.66], fog: AZURE, density: 0, night: 0, lamps: 0, centre, reach });

/** Flat on the air, face up to whoever is looking. Both the jump and the fall pass through it. */
export const flying: Pose = pose({ body: [1.05, 0, 0], head: [-0.95, 0, 0], right: [-0.3, 0, -2.1], left: [-0.3, 0, 2.1], rightLeg: [0.35, 0, -0.32], leftLeg: [0.15, 0, 0.32] });
export const drift = (p: Pose, time: number, power = 1): Pose => ({ ...p, body: add(p.body, [Math.sin(time * 1.7) * 0.05 * power, Math.sin(time * 0.9) * 0.08 * power, Math.sin(time * 1.3) * 0.09 * power]), right: add(p.right, [Math.sin(time * 9) * 0.05 * power, 0, Math.sin(time * 7.3) * 0.08 * power]), left: add(p.left, [Math.sin(time * 8.4 + 1) * 0.05 * power, 0, Math.sin(time * 7.9 + 2) * 0.08 * power]), rightLeg: add(p.rightLeg, [Math.sin(time * 6.1) * 0.1 * power, 0, 0]), leftLeg: add(p.leftLeg, [Math.sin(time * 6.7 + 1.5) * 0.1 * power, 0, 0]) });
/** How he hangs in the picture where the jump ends and the fall begins, for a figure of one unit per pixel. */
export const airborne = (m: Moment, centre: V3, size = 1): Lens => frame({ target: centre, yaw: -0.28, pitch: 0.3, box: [30 * size, 34 * size], area: m.tall ? [0.12, 0.2 * m.safe, 0.88, 0.62 * m.safe] : [0.3, 0.2 * m.safe, 0.7, 0.82 * m.safe] }, m.aspect);

export function blinker(seed = 3) { const dice = random(seed); let next = 2; return (time: number) => { if (time > next + 0.13) next = time + 1.6 + dice() * 3.4; return time > next ? 1 : 0; }; }
/** Turns the head towards the pointer; on phones and before the first move he looks around on his own. */
export function gaze(m: Moment, reach = 1): V3 { const own: V3 = [Math.sin(m.time * 0.5) * 0.05, Math.sin(m.time * 0.37) * 0.28 + Math.sin(m.time * 0.83) * 0.1, 0], at: V3 = [-m.pointer.y * 0.34, m.pointer.x * 0.72, -m.pointer.x * 0.04], on = m.pointer.on; return [mix(own[0], at[0], on) * reach, mix(own[1], at[1], on) * reach, mix(own[2], at[2], on) * reach]; }

const bounce = (t: number) => { const v = clamp(t); if (v < 0.5) return 1 - (v / 0.5) ** 2; if (v < 0.8) { const q = (v - 0.65) / 0.15; return 0.07 * (1 - q * q); } const q = (v - 0.9) / 0.1; return 0.018 * (1 - q * q); };

/** The name wears his colours: Psy in white, Mariux in the gold of his cuffs. */
export const NAME: WordStyle = { paint: (_x, _row, sign) => sign < 3 ? "#ffffff" : "#f7c532", mark: "#ffffff" };
export const hero: SceneMaker = kit => {
  const name = word("PsyMariux", { ...NAME, stands: true }), W = name.width, letters = name.letters.map(letter => ({ ...letter, model: kit.model(letter.baked), hop: 0, speed: 0, landed: false }));
  const bits = kit.batch(420), joints = new Float32Array(96), blink = blinker(), dust: { at: V3; go: V3; age: number; size: number; paint: V3 }[] = [], dice = random(11);
  const topAt = (x: number, half: number) => Math.max(0, ...letters.filter(l => l.x - W / 2 < x + half && l.x + l.width - W / 2 > x - half).map(l => "PMi".includes(l.sign) ? CAPITAL : 8));
  const puff = (x: number, y: number, z: number, count: number, paint: V3, power = 1) => { for (let i = 0; i < count && dust.length < 400; i++) { const a = dice() * TAU, s = (0.4 + dice()) * 11 * power; dust.push({ at: [x + (dice() - 0.5) * 5, y, z + (dice() - 0.5) * 3], go: [Math.cos(a) * s, (0.5 + dice()) * 13 * power, Math.abs(Math.sin(a)) * s], age: 0, size: 0.35 + dice() * 0.7, paint }); } };
  let jumped = -9, pat = -1;

  return {
    still: 0,
    tap(m) { if (m.p < 1.05 && m.since > 3 && m.time - jumped > 0.9) { jumped = m.time; dispatchEvent(new Event("splash")); } },
    frame(m): Picture {
      const { since, time } = m, leave = clamp(m.p - 1), words = m.box("pitch"), area: [number, number, number, number] = m.tall ? [0.05, 0.1 * m.safe, 0.95, words ? clamp((words.top - 30) / m.height, 0.4, 0.8) : 0.685 * m.safe] : [0.06, 0.085 * m.safe, 0.94, 0.94 * m.safe];
      const room = (W * 1.03 / (area[2] - area[0]) / m.aspect) * (area[3] - area[1]), k = clamp((room - 2 - CAPITAL) / 16.4, 1.55, 5.2);
      const pivot = CAPITAL + 6.04 * k, root = pivot - 22 * k, top = root + 32 * k, depth = -9.3 * k + 0.4;

      // Where the camera is: on his face, then back until the whole name fits, then after him into the air.
      const face = m.box("face") ?? { left: m.width / 2 - 110, right: m.width / 2 + 110, top: m.height / 2 - 110, bottom: m.height / 2 + 110 };
      const close = frame({ target: [0, root + 28 * k, depth + 4 * k], yaw: 0, pitch: 0, box: [8 * k, 8 * k], area: [face.left / m.width, face.top / m.height, face.right / m.width, face.bottom / m.height] }, m.aspect);
      const wide = frame({ target: [0, (top - 1.5) / 2, -5], yaw: -0.13 + m.pointer.x * 0.05 * m.pointer.on, pitch: 0.085 + m.pointer.y * 0.02 * m.pointer.on, box: [W * 1.03, top + 2], area }, m.aspect);
      const rise = leave > 0 ? ease(span(leave, 0.1, 0.95)) : 0, up = rise * 58 * k + arch(leave, 0, 0.16) * -2.2 * k;
      const hopping = m.time - jumped, hop = hopping < 0.62 ? Math.sin(Math.PI * hopping / 0.62) * 7 * k ** 0.6 : 0, crouch = hopping > 0.62 && hopping < 0.9 ? -Math.sin(Math.PI * (hopping - 0.62) / 0.28) * 1.2 * k : 0;
      const at: V3 = [0, root + up + hop + crouch + Math.sin(time * 1.6) * 0.12 * k, depth + rise * 14 * k], middle: V3 = [at[0], at[1] + 14 * k, at[2]];
      let lens = between(close, wide, glide(since, 0.75, 2.35)); if (leave > 0) lens = between(lens, airborne(m, middle, k), ease(span(leave, 0.06, 0.9)));
      const cam = camera(lens, m.aspect);

      // His hands lie on the letters under them, whatever their height.
      const reachDown = (side: number) => Math.atan(0.2) + Math.acos(clamp((pivot - topAt(side * 6 * k, 1.4 * k)) / k / Math.sqrt(104), -1, 1));
      const grab = glide(since, 1.75, 2.2) * (hopping < 0.9 ? 1 - Math.sin(Math.PI * clamp(hopping / 0.9)) : 1), beat = Math.max(0, Math.sin(time * 0.9)) > 0.93 ? Math.abs(Math.sin(time * 11)) : 0;
      const rest = pose({ bow: 0.02 * Math.sin(time * 1.6), right: [-reachDown(-1) * grab - beat * 0.12, 0, -0.05], left: [-reachDown(1) * grab, 0, 0.05], head: gaze(m) });
      const curious = since < 3 ? Math.sin(clamp((since - 0.9) / 1.5) * TAU) * 0.42 * (1 - glide(since, 2.2, 3)) : 0, settled = glide(since, 1.6, 2.8);
      rest.head = [rest.head[0] * settled, rest.head[1] * settled + curious, rest.head[2] * settled]; if (since < 0.75) rest.bow = 0;
      const shouting = pose({ right: [-2.9, 0, -0.25], left: [-2.9, 0, 0.25], head: [-0.2, 0, 0] }), tucked = pose({ body: [0.35, 0, 0], right: [-2.6, 0, -0.5], left: [-2.6, 0, 0.5], rightLeg: [-1.1, 0, 0], leftLeg: [-0.7, 0, 0], head: [-0.3, 0, 0] });
      let now = mixPose(rest, shouting, hopping < 0.62 ? Math.sin(Math.PI * hopping / 0.62) : 0);
      if (leave > 0) now = leave < 0.5 ? mixPose(now, tucked, ease(span(leave, 0.08, 0.45))) : mixPose(tucked, drift(flying, time), ease(span(leave, 0.5, 0.95)));
      bones(place(at, [0, 0, 0], k), now, joints);

      // The letters fall in one by one; later they answer the pointer and his jumps.
      const light = studio([0, top * 0.4, -6], Math.max(W * 0.72, 12 * k + 40)), flat = 1 - glide(since, 0.3, 0.95), gone = glide(leave, 0.12, 0.6), blocks = letters.map((l, i) => {
        const fall = bounce((since - 1.0 - i * 0.075) / 0.75), x = l.x - W / 2;
        if (!l.landed && since > 1.0 + i * 0.075 + 0.37) { l.landed = true; if (since < 5) puff(x + l.width / 2, 0.4, 0.5, 9, AZURE); }
        const spot = project(cam, [x + l.width / 2, 5, 0], m.width, m.height), near = m.pointer.on * Math.exp(-(((m.pointer.px - spot[0]) / (m.width * 0.05)) ** 2)) * (Math.abs(m.pointer.py - spot[1]) < m.width * 0.075 ? 1 : 0), hit = hopping > 0.6 && hopping < 0.72 ? 26 - Math.abs(i - 4) * 3 : 0;
        l.speed += (near * 3.2 - l.hop) * 190 * m.dt - l.speed * 11 * m.dt + (hit && l.speed < 5 ? hit : 0); l.hop = Math.max(-0.2, l.hop + l.speed * m.dt);
        return kit.faces(l.model, place([x, fall * 74 + l.hop, 0], [0, 0, fall * (i % 2 ? 0.16 : -0.12)]));
      });
      if (hopping > 0.6 && hopping < 0.8 && pat !== jumped) { pat = jumped; puff(-6 * k, topAt(-6 * k, k), 0, 26, GOLD, 1.3); puff(6 * k, topAt(6 * k, k), 0, 26, WHITE, 1.3); }
      bits.clear();
      for (let i = dust.length - 1; i >= 0; i--) { const d = dust[i]; d.age += m.dt; if (d.age > 1.4) { dust.splice(i, 1); continue; } d.go[1] -= 42 * m.dt; d.at = add(d.at, [d.go[0] * m.dt, d.go[1] * m.dt, d.go[2] * m.dt]); if (d.at[1] < d.size / 2) { d.at[1] = d.size / 2; d.go = [d.go[0] * 0.6, Math.abs(d.go[1]) * 0.35, d.go[2] * 0.6]; } const s = d.size * (1 - glide(d.age, 0.9, 1.4)); bits.add(d.at, [s, s, s], d.paint, 0, [d.age * 3, d.age * 4, 0]); }

      const [x, y] = project(cam, [m.tall ? W / 2 - 16 : 13 - W / 2, CAPITAL + (m.tall ? 6 : 5), 0], m.width, m.height); m.pin("splash", m.tall ? m.width - 14 : x, y, glide(since, 2.5, 2.7) * (1 - glide(leave, 0.02, 0.2)));
      const shade = (1 - flat) * (1 - gone) * settle(1), wall = depth - 7.5 * k;
      return { camera: cam, light, sky: null, draws: [
        kit.sheet(place([0, 0, 0], [-Math.PI / 2, 0, 0], 900), AZURE, DUSK, shade), kit.sheet(place([0, 0, wall], [0, 0, 0], 900), AZURE, DUSK, shade * 0.94),
        kit.figure(joints, { blink: since > 0.12 && since < 0.26 ? 1 : since > 3 ? blink(time) : 0, flat, hush: hopping < 0.62 ? 0 : 0 }), ...blocks, kit.cubes(bits),
      ] };
    },
  };
};
