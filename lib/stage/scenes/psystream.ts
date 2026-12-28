import { bones, mixPose, pose } from "../figure.ts";
import { add, arch, between, camera, clamp, frame, glide, hex, keys, mix, mix3, place, project, random, settle, unit, type Lens, type V3 } from "../math.ts";
import type { Draw, Image, Kit, Light, Picture } from "../kit.ts";
import type { Moment, SceneMaker } from "../stage.ts";
import { HIS_ROW, ROW, seatAt, SCREEN } from "../builds/cinema.ts";
import { BELT, STATIONS, WALL } from "../builds/factory.ts";
import { unpack } from "../pack.ts";
import { blinker, gaze, GOLD, WHITE } from "./hero.ts";
import { makeTitle } from "./title.ts";

export const VIOLET = hex("#7154f5"), DEEP = hex("#0f0a29"), LILAC = hex("#cbbfff");
const violetCard = (width: number, height: number, draw: (ink: CanvasRenderingContext2D) => void) => { const c = document.createElement("canvas"); c.width = width; c.height = height; const ink = c.getContext("2d")!, g = ink.createLinearGradient(0, 0, width, height); g.addColorStop(0, "#8166ff"); g.addColorStop(1, "#4a2fd6"); ink.fillStyle = g; ink.fillRect(0, 0, width, height); draw(ink); return c; };
const picture = async (url: string) => { const p = new Image(); p.src = url; await p.decode(); return p; };
/** Rays behind the mascot, in squares like everything else here. */
const burst = (kit: Kit) => kit.paint(violetCard(1280, 720, ink => { const cell = 20; for (let x = 0; x < 64; x++) for (let y = 0; y < 36; y++) { const a = Math.atan2(y - 17.5, x - 31.5), r = Math.hypot(x - 31.5, y - 17.5); if (Math.sin(a * 11 + 0.4) > 0.1 && r > 4) { ink.fillStyle = `rgba(255,255,255,${0.05 + 0.09 * Math.min(1, r / 34)})`; ink.fillRect(x * cell, y * cell, cell, cell); } } }));

type Stop = { p: number; x: number };
const walk: Stop[] = [{ p: 0.42, x: -2 }, { p: 0.47, x: 1 }, { p: 0.53, x: STATIONS.api }, { p: 0.565, x: STATIONS.api + 2 }, { p: 0.625, x: STATIONS.data }, { p: 0.66, x: STATIONS.data + 2 }, { p: 0.72, x: STATIONS.video }, { p: 0.77, x: STATIONS.video + 4 }, { p: 0.86, x: STATIONS.rooms }];

export const psystream: SceneMaker = async kit => {
  const [pack, mascot, logo, faceFile] = await Promise.all([unpack(kit, "/stage/psystream.bin"), kit.image("/brand/psystream.webp"), picture("/brand/psystream-logo.webp"), picture("/brand/psystream.webp")]);
  const { cinema, popcorn, factory, large, small, fan, press } = pack.models, card = burst(kit), title = makeTitle(kit, "PsyStream", { paint: "#ffffff" }), joints = new Float32Array(96), loose = kit.batch(1200), blink = blinker(13), dice = random(17);
  const clip: Image = kit.paint(violetCard(480, 320, ink => { ink.drawImage(faceFile, 150, 14, 180, 238); ink.fillStyle = "rgba(255,255,255,.35)"; ink.fillRect(30, 284, 420, 8); ink.fillStyle = "#fff"; ink.fillRect(30, 284, 170, 8); ink.fillRect(194, 278, 12, 20); }));
  const whole: Image = kit.paint(violetCard(1296, 480, ink => { const h = 452, w = h * logo.naturalWidth / logo.naturalHeight; ink.drawImage(logo, 648 - w / 2, 14, w, h); })), kernels = Array.from({ length: 48 }, () => [dice(), dice(), dice(), dice()]);

  /** The hall: the picture he watches, and who jumps out of it. */
  const hall = (m: Moment): Picture => {
    const { p, time } = m, k = 0.36, seat = { ...seatAt(HIS_ROW), x: m.tall ? 0 : ROW },  change = clamp((p - 0.165) / 0.07), into = glide(p, 0.33, 0.425);
    const near: Lens = frame({ target: [0, SCREEN.y, 0], yaw: 0, pitch: 0, box: [1, SCREEN.half * 2], fov: 0.5 }, m.aspect), far: Lens = { target: [0, m.tall ? 18.5 : 17.2, 0], yaw: 0.1 - p * 0.35, pitch: 0.085, distance: m.tall ? 70 : 63, shift: [0, m.tall ? 0.18 : 0], fov: m.tall ? 0.56 : 0.5 };
    let lens = between(near, far, glide(p, -0.5, 0.06)); if (into > 0) lens = between(lens, { ...near, distance: 5 }, into); const cam = camera(lens, m.aspect, 0.01, 6);
    const shine = mix3([0.7, 0.86, 1.05], [0.95, 0.72, 1.7], change), light: Light = { sun: unit([0.05, 0.2, -1]), strength: 1, tint: shine, above: mix3([0.17, 0.2, 0.34], [0.25, 0.19, 0.46], change), below: [0.1, 0.09, 0.2], fog: into > 0.5 ? hex("#5b41e0") : DEEP, density: mix(0.0045, 0.0045, into) + into ** 6 * 0.4, night: 1, lamps: 0.85, warm: scaleTo(shine, 0.8), centre: [0, 14, 32], reach: 40 };

    // He watches, looks round when you are asked to press play, and throws his arms up when it starts.
    const sit = pose({ rightLeg: [-1.48, 0, 0.06], leftLeg: [-1.48, 0, -0.06], right: [-0.95, 0, -0.2], left: [-0.95, 0, 0.2] }), joy = pose({ rightLeg: [-1.48, 0, 0.06], leftLeg: [-1.48, 0, -0.06], right: [-2.75, 0, -0.35 + Math.sin(time * 9) * 0.12], left: [-2.75, 0, 0.35 - Math.sin(time * 9) * 0.12], head: [-0.24, 0, 0] });
    const back = glide(p, 0.03, 0.07) * (1 - glide(p, 0.14, 0.175)), happy = glide(p, 0.2, 0.235) * (1 - glide(p, 0.31, 0.35)); let now = mixPose(sit, joy, happy); now = { ...now, body: [0, (m.tall ? -1 : 1) * back * 0.95, 0], head: add(now.head, [-back * 0.1, (m.tall ? -1 : 1) * back * 1.3, 0]) };
    bones(place([seat.x, seat.y + 3.1 - 10 * k + Math.abs(Math.sin(time * 9)) * happy * 0.35, seat.z + 0.7], [0, Math.PI, 0], k), now, joints);
    loose.clear(); if (p > 0.2 && p < 0.42) kernels.forEach(([a, b, c, d]) => { const t = clamp((p - 0.2) / 0.13 * (0.7 + d * 0.5)), q = 0.42 + b * 0.3; if (t > 0 && t < 1) loose.add([seat.x + (a - 0.5) * 22 * t, seat.y + 9 + Math.sin(t * Math.PI) * (7 + b * 11) - t * 6, seat.z - 3 + (c - 0.5) * 20 * t], [q, q, q], d < 0.4 ? hex("#ffe08a") : hex("#fff4d2"), 0.62, [t * 9 * a, t * 8, t * 7 * c]); });

    // The picture shows the island he just built until the film starts.
    const old = m.kept ?? card.texture, share = SCREEN.wide * 2 / (SCREEN.half * 2) / m.aspect, draws: Draw[] = [kit.faces(cinema, place([0, 0, 0]), { alight: 0.8 }), kit.panel(place([0, SCREEN.y, -0.5]), [SCREEN.wide, SCREEN.half], { before: old, after: card.texture, change: m.kept ? change : 0, crop: change < 0.5 && m.kept ? [0.5 - share / 2, 0, share, 1] : [0, 0, 1, 1], wash: hex("#5b41e0"), washed: into ** 3 }), kit.figure(joints, { blink: blink(time), rim: scaleTo(shine, 0.3), flat: 0.24 }), kit.faces(popcorn, place([seat.x + 1.7, seat.y + 4.9, seat.z - 2.6], [0, 0.4, 0], 0.42)), kit.cubes(loose)];
    const out = settle(clamp((p - 0.2) / 0.07)), leave = glide(p, 0.32, 0.4); if (p > 0.2 && leave < 1) draws.push(kit.logo(mascot, place([m.tall ? 0 : -10.5, SCREEN.y - 0.4 + Math.sin(time * 1.4) * 0.35 + leave * 4, mix(-4, 9, out) + leave * 24], [Math.sin(time * 0.9) * 0.05, Math.sin(time * 0.7) * 0.22, Math.sin(time * 1.1) * 0.04]), { half: mix(4, m.tall ? 7.4 : 10, out), thick: 1.6, edge: hex("#2a1470"), shown: clamp((p - 0.2) / 0.03), own: 0.86, shine: (time * 0.4) % 3 - 0.4 }));
    return { camera: cam, light, sky: { zenith: DEEP, horizon: DEEP, ground: DEEP, halo: WHITE, blaze: [0, 1, 0], power: 0, stars: 0 }, draws, front: title(m, glide(p, 0.215, 0.27), glide(p, 0.31, 0.38), { tint: [0.6, 0.56, 0.66], above: [0.86, 0.84, 1], below: [0.42, 0.34, 0.72] }).front };
  };

  let seenX = 0, way = 1, stride = 0;
  /** What is behind the picture: the machines, and him walking along them. */
  const works = (m: Moment): Picture => {
    const { p, time } = m, x = keys(p, ...walk.map(s => [s.p, s.x] as [number, number])), last = glide(p, 0.79, 0.9), start = 1 - glide(p, 0.42, 0.475), moving = clamp(Math.abs(x - seenX) / Math.max(m.dt, 0.004) / 14); if (Math.abs(x - seenX) > 0.004) way += (Math.sign(x - seenX) - way) * Math.min(1, m.dt * 9); seenX = x; stride += (moving - stride) * Math.min(1, m.dt * 8);
    const open = frame({ target: [0, 12.5, -2], yaw: 0, pitch: 0, box: [10, 5], fov: 0.5 }, m.aspect), tour = frame({ target: [x + (m.tall ? 0 : 3), m.tall ? 14 : 13, 0], yaw: keys(p, [0.44, -0.42], [0.62, -0.18], [0.76, 0.22]) + m.pointer.x * 0.05 * m.pointer.on, pitch: 0.13, box: m.tall ? [30, 30] : [54, 34], area: m.tall ? [0, 0.12 * m.safe, 1, 0.78 * m.safe] : [0, 0, 1, m.safe], fov: 0.5 }, m.aspect), wall = frame({ target: [WALL.x, WALL.y - 1.5, WALL.z], yaw: Math.sin(time * 0.2) * 0.05, pitch: 0.04, box: m.tall ? [46, 40] : [45, 25], area: m.tall ? [0.02, 0.16 * m.safe, 0.98, 0.66 * m.safe] : [0.02, 0.1 * m.safe, 0.7, 0.95 * m.safe], fov: 0.5 }, m.aspect);
    const cam = camera(last > 0 ? between(tour, wall, last) : between(tour, open, start), m.aspect, 0.02, 5), k = 0.3, hx = x - (m.tall ? 4 : 13) + last * (m.tall ? -8 : -4), hz = 12.4;
    const light: Light = { sun: unit([-0.42, 0.72, 0.6]), strength: 1, tint: [0.72, 0.64, 0.92], above: [0.46, 0.42, 0.72], below: [0.28, 0.22, 0.5], fog: mix3(hex("#1a1244"), hex("#5b41e0"), start ** 2), density: 0.0068 * Math.min(1, 66 / cam.distance) + start ** 3 * 0.3, night: 0.6, lamps: 0.75, warm: [0.95, 0.78, 1.15], centre: [x + 2, 10, 2], reach: 40 };

    const step = hx * 1.15, w = Math.sin(step) * 0.75 * stride, cheer = glide(p, 0.87, 0.9), hop = cheer * Math.abs(Math.sin(time * 5)) * 1.6, turn = mix(0.12, way * 1.25, stride);
    const now = mixPose(pose({ body: [0.05 * stride, 0, 0], right: [w, 0, -0.06], left: [-w, 0, 0.06], rightLeg: [-w, 0, 0], leftLeg: [w, 0, 0], head: gaze(m, 1 - stride) }), pose({ right: [-2.8, 0, -0.3], left: [-2.8, 0, 0.3], head: [-0.15, -0.4, 0] }), cheer * 0.9); bones(place([hx, 0.1 + hop + Math.abs(Math.cos(step)) * 0.25 * stride, hz], [0, turn, 0], k), now, joints);
    const draws: Draw[] = [kit.faces(factory, place([0, 0, 0])), kit.figure(joints, { blink: blink(time), rim: [0.24, 0.18, 0.5] })], spin = time * 0.9;
    const api = STATIONS.api; draws.push(kit.faces(large, place([api - 3, 9.4, -3], [0, 0, spin])), kit.faces(small, place([api + 5.6, 13.6, -2.8], [0, 0, -spin * 14 / 9 + 0.2])), kit.faces(small, place([api + 5.2, 5.6, -3.2], [0, 0, -spin * 14 / 9 + 0.5])));
    for (const i of [-9, 9]) draws.push(kit.faces(fan, place([STATIONS.video + i + 0.5, 19.5, 1.4], [0, 0, time * 7])));

    // The film: whole frames on the belt, cut smaller and smaller by the press.
    loose.clear(); const gap = 8, pace = 5, far = BELT.to - BELT.from, stamps = [STATIONS.video - 11, STATIONS.video, STATIONS.video + 11], y = BELT.y + 0.05;
    for (let i = 0; i < far / gap; i++) { const at = BELT.from + (time * pace + i * gap) % far, cuts = stamps.filter(s => at > s).length, n = [1, 2, 3, 4][cuts], fw = 4.4, fh = 3, enter = Math.min(1, (at - BELT.from) / 2, (BELT.to - at) / 2);
      for (let a = 0; a < n; a++) for (let c = 0; c < (cuts ? 2 : 1); c++) { const tw = fw / n * (cuts ? 0.78 : 1), th = fh / (cuts ? 2 : 1) * (cuts ? 0.74 : 1), px = at + ((a + 0.5) / n - 0.5) * fw * (1 + cuts * 0.13), py = y + (cuts ? (c + 0.5) * fh / 2 : fh / 2) + 0.05; loose.add([px, py * 1, BELT.z + 0.5], [tw * enter, th * enter, 0.5], cuts ? [VIOLET, LILAC, GOLD, hex("#9d88ff")][(a + c + cuts) % 4] : VIOLET, 0.55); if (!cuts) { for (let e = 0; e < 5; e++) for (const s of [-1, 1]) loose.add([px - 1.7 + e * 0.85, py + s * 1.2, BELT.z + 0.62], [0.4, 0.28, 0.4], WHITE, 0.8); for (let e = 0; e < 3; e++) loose.add([px - 0.4 + e * 0.42, py, BELT.z + 0.7], [0.42, 1.5 - e * 0.5, 0.4], WHITE, 0.8); } } }
    stamps.forEach((s, i) => { const phase = ((time * pace + BELT.from - s) / gap % 1 + 1) % 1, down = Math.exp(-(((phase > 0.5 ? phase - 1 : phase) * 7) ** 2)); draws.push(kit.faces(press, place([s, mix(9.6, 7.2, down), BELT.z + 0.5], [0, 0, 0], [0.92, 1, 0.92]))); if (phase < 0.4) for (let j = 0; j < 9; j++) { const [a, b, c] = kernels[(i * 9 + j) % 48], t = phase / 0.4, q = 0.34 * (1 - t); loose.add([s + (a - 0.5) * 10 * t, y + 2.4 + b * 5 * t - t * t * 5, BELT.z + 2 + c * 5 * t], [q, q, q], GOLD, 1); } });
    // Questions fly from the website to the API and on to the data; answers come back.
    const send = (from: V3, to: V3, high: number, count: number, speed: number, paint: V3, size: number, shift = 0) => { for (let i = 0; i < count; i++) { const t = (time * speed + i / count + shift) % 1, at = add([mix(from[0], to[0], t), mix(from[1], to[1], t) + Math.sin(t * Math.PI) * high, mix(from[2], to[2], t)], [0, 0, 0]), s = size * Math.min(1, t * 9, (1 - t) * 9); loose.add(at, [s, s, s], paint, 0.9, [t * 6, t * 5, 0]); } };
    send([9, 14, -2], [api - 6, 25, -3.5], 6, 7, 0.32, GOLD, 0.8); send([api - 6, 25, -3.5], [9, 17, -2], 9, 5, 0.27, WHITE, 0.6, 0.1); send([api + 6, 24, -3.5], [STATIONS.data - 7, 21, -3.5], 5, 7, 0.36, LILAC, 0.75); send([STATIONS.data + 12, 12, -2], [api, 27, -3.5], 9, 6, 0.24, GOLD, 0.6); send([STATIONS.data + 4, 16, -3], [STATIONS.video - 14, 25, -2], 6, 6, 0.3, LILAC, 0.7);
    draws.push(kit.cubes(loose));

    // Every television shows the same frame at the same moment; then all of them become one picture.
    const { columns, rows, w: tw, h: th } = WALL; if (p > 0.74) for (let c = 0; c < columns; c++) for (let r = 0; r < rows; r++) { const wave = (c * 0.6 + r) / (columns * 0.6 + rows), on = clamp((p - 0.79 - wave * 0.05) / 0.012), one = clamp((p - 0.9 - wave * 0.04) / 0.006), flash = arch(p, 0.9 + wave * 0.04 - 0.004, 0.9 + wave * 0.04 + 0.016); draws.push(kit.panel(place([WALL.x + (c - (columns - 1) / 2) * tw, WALL.y + (r - (rows - 1) / 2) * th, WALL.z]), [tw / 2 - mix(0.16, 0.05, one), th / 2 - mix(0.16, 0.05, one)], { before: one > 0.5 ? whole.texture : clip.texture, crop: one > 0.5 ? [c / columns, 1 - r / rows, 1 / columns, -1 / rows] : [0, 0.98 + Math.sin(time * 4) * 0.02, 1, -0.96], bright: mix(0.06, 1, on) + flash * 0.7, wash: WHITE, washed: flash * 0.5 })); }
    for (const name of ["website", "api", "data", "video", "rooms"] as const) { const s = STATIONS[name], [px, py] = project(cam, [s, { website: 22.4, api: 29.5, data: 23, video: 30, rooms: 25.4 }[name], 0], m.width, m.height), close = name === "rooms" ? glide(p, 0.8, 0.82) * (1 - glide(p, 0.885, 0.9)) : clamp(1.8 - Math.abs(x - s) / 11) * (1 - start); m.pin(name, clamp(px, 90, m.width - 90), Math.max(py, m.tall ? 108 : 132), close); }
    return { camera: cam, light, sky: { zenith: DEEP, horizon: light.fog, ground: DEEP, halo: WHITE, blaze: [0, 1, 0], power: 0, stars: 0 }, draws };
  };
  return { still: 0.97, frame: m => { if (m.p < 0.425) { for (const n of Object.keys(STATIONS)) m.pin(n, 0, -200, 0); return hall(m); } return works(m); } };
};
const scaleTo = (c: V3, s: number): V3 => [c[0] * s, c[1] * s, c[2] * s];
