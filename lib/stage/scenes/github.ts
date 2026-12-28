import { bones, mixPose, pose } from "../figure.ts";
import { between, camera, clamp, ease, frame, glide, hex, keys, mix, mix3, place, project, random, settle, unit, type V3 } from "../math.ts";
import type { Light, Picture } from "../kit.ts";
import type { SceneMaker } from "../stage.ts";
import { AZURE, blinker, gaze, GOLD, WHITE } from "./hero.ts";

export type City = { /** One entry per day: week, weekday, contributions. */ days: [week: number, weekday: number, count: number][]; weeks: number; months: { column: number; label: string }[] };
const WEEK = 2.5, DAY = 2.5, SIDE = 1.86, HIGH = 26, NIGHT = hex("#050817"), WALLS = [hex("#1b2a5c"), hex("#1f3f86"), hex("#2a62bd"), hex("#2f8fe8"), hex("#f0bd36")];

/** A year of work as a city at night: one tower per day, one lit window for every bit of work. */
export const github: SceneMaker<{ city: City }> = (kit, gl, { city }) => {
  const { days, weeks, months } = city, most = Math.max(1, ...days.map(d => d[2])), dice = random(41), tall = (count: number) => count ? 1.1 + (HIGH - 1.1) * (count / most) ** 0.72 : 0.16, at = (week: number, day: number): [number, number] => [(week - (weeks - 1) / 2) * WEEK, (day - 3) * DAY];
  const towers = days.map(([week, day, count]) => { const [x, z] = at(week, day), share = count / most; return { week, count, x, z, h: tall(count), level: count ? share > 0.62 ? 4 : share > 0.34 ? 3 : share > 0.16 ? 2 : 1 : 0, seed: dice() }; }), solid = kit.batch(days.length * 3 + 400), joints = new Float32Array(96), blink = blinker(33);
  const calm = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D, calm); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, 1, 1, 0, gl.RED, gl.UNSIGNED_BYTE, new Uint8Array([0])); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  // He hops over the best days, in the order they came, and ends on the very best one.
  const best = towers.reduce((a, b) => b.count > a.count ? b : a, towers[0]), stones = [...towers].filter(t => t.count).sort((a, b) => b.count - a.count).reduce<typeof towers>((kept, t) => kept.length < 7 && kept.every(k => Math.abs(k.x - t.x) > WEEK * 1.9) ? [...kept, t] : kept, []).sort((a, b) => a.x - b.x).filter(t => t !== best); stones.push(best);
  const halo = kit.lights(towers.filter(t => t.level > 2).flatMap(t => [t.x, t.h + 0.6, t.z, 2.4 + t.level, 1, t.level > 3 ? 0.74 : 0.6, t.level > 3 ? 0.26 : 1, 0.26])), wide = weeks * WEEK;

  return {
    still: 0.9,
    frame(m): Picture {
      const { p, time } = m, built = glide(p, -0.5, 0.3), last = glide(p, 0.62, 0.84), way = clamp((p - 0.06) / 0.56) * (stones.length - 1), i = Math.min(stones.length - 2, Math.floor(way)), t = clamp((way - i) * 1.25), from = stones[Math.max(0, i)], to = stones[Math.min(stones.length - 1, i + 1)], air = Math.sin(Math.PI * t), k = mix(0.17, 0.3, last);
      const him: V3 = [mix(from.x, to.x, ease(t)), mix(from.h, to.h, t) + air * (3.6 + Math.abs(to.x - from.x) * 0.16) + 0.05, mix(from.z, to.z, ease(t))], faces = Math.atan2(to.x - from.x, to.z - from.z);
      const chase = frame({ target: [him[0], him[1] * 0.62 + 5, him[2] * 0.4], yaw: keys(p, [0, -0.62], [0.6, 0.3]) + m.pointer.x * 0.07 * m.pointer.on, pitch: 0.2, box: m.tall ? [20, 32] : [48, 30], area: m.tall ? [0, 0.12 * m.safe, 1, 0.72 * m.safe] : [0, 0.06, 1, m.safe], fov: 0.62 }, m.aspect);
      const words = m.box("sum"), whole = frame({ target: [0, 9, 0], yaw: keys(p, [0.7, 0.34], [1.3, -0.2]) + m.pointer.x * 0.05 * m.pointer.on, pitch: 0.16, box: m.tall ? [wide * 0.8, 40] : [wide * 0.92, 38], area: m.tall ? [0.02, 0.36 * m.safe, 0.98, Math.min(0.7 * m.safe, words ? (words.top - 44) / m.height : 1)] : [0.02, (m.aspect < 1.5 ? 0.46 : 0.35) * m.safe, 0.98, 0.93 * m.safe], fov: 0.5 }, m.aspect), cam = camera(between(chase, whole, last), m.aspect);
      const light: Light = { sun: unit([-0.5, 0.62, 0.5]), strength: 1, tint: [0.4, 0.48, 0.78], above: [0.42, 0.5, 0.8], below: [0.2, 0.24, 0.46], fog: hex("#0d1a48"), density: 0.0042 * Math.min(1, 62 / cam.distance), night: 1, lamps: 0, centre: last > 0.5 ? [0, 6, 0] : [him[0], 6, 0], reach: last > 0.5 ? Math.min(90, wide * 0.56) : 38 };

      const stand0 = pose({ head: gaze(m), right: [0.05, 0, -0.12], left: [0.05, 0, 0.12] }), leap = pose({ body: [0.24, 0, 0], right: [-2.5, 0, -0.5], left: [-2.5, 0, 0.5], rightLeg: [-0.9, 0, 0], leftLeg: [0.6, 0, 0], head: [-0.2, 0, 0] }), win = pose({ right: [-2.85, 0, -0.35 + Math.sin(time * 5) * 0.1], left: [-0.1, 0, 0.35], head: [-0.25, m.pointer.x * 0.4 * m.pointer.on, 0] });
      bones(place(him, [0, mix(faces * air, cam.yaw * 0.6, 1 - air), 0], k), mixPose(mixPose(stand0, leap, air), win, glide(p, 0.62, 0.68)), joints);

      // The year builds itself from its first week to its last.
      solid.clear(); for (const tower of towers) { const wake = settle(clamp(built * 1.7 - tower.week / weeks * 0.7)), h = Math.max(0.02, tower.h * wake), paint = tower.count ? WALLS[tower.level] : hex("#111b3d"), lit = tower.count ? mix(0.42, 0.86, tower.count / most) * clamp(wake) : 0; solid.add([tower.x, h / 2, tower.z], [SIDE, h, SIDE], paint, lit, [0, 0, 0], [tower.count ? 1 : 0, 0.55, 1.9, tower.seed]); if (tower.level > 2) solid.add([tower.x, h + 0.2, tower.z], [SIDE * 0.62, 0.4, SIDE * 0.62], tower.level > 3 ? GOLD : AZURE, 0.9); if (tower.level > 3) solid.add([tower.x + 0.5, h + 1.3, tower.z + 0.5], [0.12, 2.2, 0.12], GOLD, 0.8); }
      solid.add([0, -0.42, 0], [wide + 2.4, 0.5, 7 * DAY + 2.4], hex("#0a122e"), 0); for (const s of [-1, 1]) { solid.add([0, -0.2, s * (3.5 * DAY + 1.2)], [wide + 2.6, 0.16, 0.16], AZURE, 1); solid.add([s * (wide / 2 + 1.2), -0.2, 0], [0.16, 0.16, 7 * DAY + 2.6], AZURE, 1); }
      // Traffic on the avenues between the weeks.
      for (let c = 0; c < 26; c++) { const week = (c * 7) % weeks, dir = c % 2 ? 1 : -1, z = (((time * (1.6 + (c % 5) * 0.3) + c * 3.1) % (7 * DAY)) - 3.5 * DAY) * dir, x = (week - (weeks - 1) / 2) * WEEK + WEEK / 2; solid.add([x, 0.05, z], [0.18, 0.16, 0.62], dir > 0 ? WHITE : hex("#ff5a4a"), 1); }

      const sky = { zenith: NIGHT, horizon: hex("#16307e"), ground: NIGHT, halo: hex("#2f6fd0"), blaze: unit([0, 0.02, -1]), power: 0.5, stars: 0.9 };
      for (const month of months) { const [x] = at(month.column, 0), [px, py, w] = project(cam, [x - SIDE / 2, -0.4, 3.5 * DAY + 2.6], m.width, m.height); m.pin(month.label + month.column, px, py, w > 0 ? glide(p, 0.72, 0.82) * (1 - glide(p, 1, 1.1)) : 0); }
      return { camera: cam, light, sky, mirror: -0.6, draws: [kit.cubes(solid), kit.figure(joints, { blink: blink(time), flat: 0.42, rim: mix3([0.1, 0.2, 0.5], [0.3, 0.3, 0.3], last) }), kit.water(calm, m.mirror, { field: [0, -0.6, 0, 420], span: 128, deep: hex("#060c24"), shallow: hex("#0a1840"), sheen: hex("#122a6b") }), kit.glow(halo, cam, place([0, 0, 0]), built)] };
    },
  };
};
