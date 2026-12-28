import { bone, bones, LEFT, mixPose, pose, RIGHT } from "../figure.ts";
import { word } from "../letters.ts";
import { add, camera, clamp, ease, frame, glide, hex, keys, mix, mix3, place, random, settle, TAU, transform, unit, type V3 } from "../math.ts";
import type { Picture } from "../kit.ts";
import type { SceneMaker } from "../stage.ts";
import { bake, Build } from "../voxels.ts";
import { look, T } from "../builds/parts.ts";
import { airborne, AZURE, blinker, drift, flying, GOLD, NAME, studio, WHITE } from "./hero.ts";

/** A dome of cloth in the three colours of his headband, without lines: those run to his hands. */
function parachute() {
  const b = new Build(), R = 13, roof = (away: number) => Math.round(Math.sqrt(Math.max(0, R * R - away * away)) * 0.62); for (let x = -R; x <= R; x++) for (let z = -R; z <= R; z++) { const away = Math.hypot(x, z); if (away > R + 0.3) continue; const y = roof(away), paint = x < -4 ? "#2ca500" : x > 4 ? "#cc2028" : "#ffffff"; const under = Math.min(y - 1, ...[[1, 0], [-1, 0], [0, 1], [0, -1]].map(([i, j]) => roof(Math.hypot(x + i, z + j)))); for (let i = y; i > under; i--) b.put(x, i, z, look(paint, T.cloth)); }
  return b;
}

export const dive: SceneMaker = kit => {
  const letters = word("PsyMariux", NAME).letters.map(l => ({ width: l.width, model: kit.model(l.baked) })), chute = kit.model(bake(parachute(), { quality: 24 })), loose = kit.batch(900), joints = new Float32Array(96), blink = blinker(5), dice = random(8);
  const clouds = Array.from({ length: 30 }, (_, i) => { const a = dice() * TAU, r = 70 + dice() * 190; return { x: Math.sin(a) * r, z: Math.cos(a) * r - 60, y: dice() * 460, parts: Array.from({ length: 5 }, () => [(dice() - 0.5) * 34, (dice() - 0.5) * 8, (dice() - 0.5) * 22, 14 + dice() * 26, 5 + dice() * 9, 12 + dice() * 18]), i }; });
  const streaks = Array.from({ length: 46 }, () => ({ x: (dice() - 0.5) * 150, z: (dice() - 0.5) * 110, y: dice() * 220, s: 0.7 + dice() * 0.8 })), spots = letters.map((_, i) => ({ a: i / letters.length * TAU + 0.4, r: 27 + dice() * 20, y: (dice() - 0.5) * 60, spin: [dice() * 2 - 1, dice() * 2 - 1, dice() * 2 - 1] as V3, late: dice() }));
  let fallen = 0;

  return {
    still: 0.1,
    frame(m): Picture {
      const { p, time } = m, open = glide(p, 0.68, 0.8), pop = settle(clamp((p - 0.68) / 0.12)), dusk = glide(p, 0.62, 0.98), speed = mix(150, 26, open); fallen += speed * m.dt; const deep = fallen + p * 900;
      // He swings from side to side, away from the words.
      const side = m.tall ? 0 : keys(p, [0, 0], [0.09, 0.21], [0.24, 0.21], [0.33, -0.2], [0.46, -0.2], [0.55, 0.21], [0.66, 0.21], [0.76, 0]), low = m.tall ? 0.1 : keys(p, [0.66, 0], [0.8, -0.1]);
      const start = airborne(m, [0, 14, 0]), later = frame({ target: [0, mix(14, 30, open), 0], yaw: -0.28 + p * 2.1 - open * 1.55, pitch: mix(0.3, 0.02, open), box: mix(1, 1.9, open) > 1 ? [30 * mix(1, 1.9, open), 34 * mix(1, 2.2, open)] : [30, 34], area: m.tall ? [0.12, 0.34 * m.safe, 0.88, 0.8 * m.safe] : [0.3 + side, (0.2 + low) * m.safe, 0.7 + side, (0.82 + low) * m.safe] }, m.aspect), t = glide(p, 0, 0.09);
      const cam = camera({ ...later, shift: [mix(start.shift[0], later.shift[0], t), mix(start.shift[1], later.shift[1], t)], pitch: mix(start.pitch, later.pitch, t), yaw: later.yaw }, m.aspect, 0.02, 16);

      const swing = Math.sin(time * 1.1) * 0.12, hanging = pose({ body: [0.06, 0, swing], right: [-2.85, 0, -0.28], left: [-2.85, 0, 0.28], head: [Math.sin(time * 0.7) * 0.08, m.pointer.x * 0.5 * m.pointer.on, 0], rightLeg: [-0.25 + Math.sin(time * 1.7) * 0.12, 0, -0.05], leftLeg: [0.1 - Math.sin(time * 1.5) * 0.12, 0, 0.05] });
      const roll = keys(p, [0.05, 0], [0.12, -0.22], [0.24, -0.1], [0.32, 0.24], [0.46, 0.1], [0.54, -0.24], [0.66, 0]), turn = Math.sin(glide(p, 0.24, 0.36) * Math.PI) * 0.4; let now = drift(flying, time); now = { ...now, body: add(now.body, [0, turn, roll]) }; now = mixPose(now, hanging, ease(open)); bones(place([0, 0, 0]), now, joints);

      const sky = mix3(AZURE, hex("#0a1238"), dusk), rim = mix3(sky, hex("#5a4fb0"), dusk * (1 - dusk) * 2.2), light = studio([0, 16, 0], mix(34, 46, open)), cloud = mix3(WHITE, hex("#27306f"), dusk); light.fog = rim; light.density = 0.0021; light.tint = mix3(light.tint, [0.5, 0.46, 0.7], dusk); light.above = mix3(light.above, [0.42, 0.46, 0.74], dusk); light.below = mix3(light.below, [0.24, 0.26, 0.5], dusk);
      loose.clear();
      for (const c of clouds) { const y = ((c.y + deep * 0.62) % 460) - 230; 
        // A cloud that would pass between him and the camera melts away.
        const reach = Math.hypot(cam.eye[0], cam.eye[2]) || 1, ahead = (c.x * cam.eye[0] + c.z * cam.eye[2]) / reach, aside = Math.abs(c.x * cam.eye[2] - c.z * cam.eye[0]) / reach, size = ahead > 0 ? glide(aside, 34, 62) : 1; if (size < 0.02) continue;
        for (const [x, dy, z, w, h, d] of c.parts) loose.add([c.x + x * size, y + dy * size, c.z + z * size], [w * size, h * size, d * size], cloud, 0.62); }
      const quick = 1 - open; if (quick > 0.02) for (const s of streaks) { const y = ((s.y + deep * 1.9 * s.s) % 220) - 110; loose.add([s.x, y, s.z], [0.3, 13 * quick * s.s, 0.3], WHITE, 1); }
      const draws = [kit.cubes(loose, place([0, 0, 0]), { cast: false }), kit.figure(joints, { blink: blink(time), rim: mix3([0, 0, 0], [0.16, 0.18, 0.42], dusk) })];
      // The letters of his name come down with him for a while.
      letters.forEach((l, i) => { const s = spots[i], away = glide(p, 0.3 + s.late * 0.25, 0.62 + s.late * 0.2), y = s.y - 26 + Math.sin(time * 0.8 + i) * 4 + (1 - glide(p, -0.02, 0.12)) * -70 - away * 170, a = s.a + time * 0.05; if (away < 1) draws.push(kit.faces(l.model, place([Math.sin(a) * s.r, y, Math.cos(a) * s.r - 16], [s.spin[0] * time * 0.7 + i, s.spin[1] * time * 0.6, s.spin[2] * time * 0.5], 0.8))); });
      if (open > 0) {
        const roof = place([Math.sin(swing) * -30, 30 + 24 * pop, 0], [0, 0, swing], [Math.max(0.02, 0.9 * pop), Math.max(0.02, 0.9 * pop * (1 + Math.sin(time * 2.3) * 0.03)), Math.max(0.02, 0.9 * pop)]);
        draws.push(kit.faces(chute, roof));
        // Four lines from the edge of the cloth into his fists.
        for (const [side, arm, middle] of [[-1, RIGHT, -0.5], [1, LEFT, 0.5]]) for (const z of [-8, 8]) { const from = transform(roof, [side * 9 + 0.5, 3, z + 0.5]), to = transform(bone(joints, arm), [middle, -9.4, 0]); for (let i = 0; i <= 30; i++) { const t = i / 30; loose.add([mix(from[0], to[0], t), mix(from[1], to[1], t), mix(from[2], to[2], t)], [0.34, 1, 0.34], GOLD, 0.2); } }
      }
      return { camera: cam, light, sky: { zenith: sky, horizon: rim, ground: sky, halo: WHITE, blaze: unit([0, 1, 0]), power: 0, stars: glide(p, 0.8, 1) }, draws };
    },
  };
};
