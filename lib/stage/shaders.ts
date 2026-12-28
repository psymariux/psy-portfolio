import { TEXTURE } from "./voxels.ts";

const world = `#version 300 es
precision highp float; precision highp int; precision highp sampler2DShadow;
layout(std140) uniform World { mat4 viewProj; mat4 light; vec4 eye; vec4 sun; vec4 sunTint; vec4 above; vec4 below; vec4 fog; vec4 clock; vec4 view; vec4 warm_; };
// eye.w: water line in the mirror picture. sun.w: how much of the sun reaches the ground. sunTint.w: lamp power.
// warm_: colour of the lamps. above.w: size of a shadow pixel. fog.w: density. clock: time, night, flat light, 1 in the mirror picture.
float rough(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
vec3 misty(vec3 c, vec3 at) { float far = distance(eye.xyz, at) * fog.w; return mix(c, fog.rgb, 1. - exp(-far * far)); }
`;
const vertexHead = (shadow: boolean) => `${world}${shadow ? "vec4 stand(vec3 p) { return light * vec4(p, 1.); }" : "vec4 stand(vec3 p) { return viewProj * vec4(p, 1.); }"}
`;
const lighting = `uniform sampler2DShadow shade;
float sunlight(vec3 at, vec3 n) {
  vec3 s = (light * vec4(at + n * above.w * 1.5 + sun.xyz * above.w, 1.)).xyz * .5 + .5, off = abs(s - .5);
  if (max(off.x, max(off.y, off.z)) > .498) return 1.;
  vec2 o = .75 / vec2(textureSize(shade, 0));
  return .25 * (texture(shade, vec3(s.xy + o * vec2(-1., -.4), s.z)) + texture(shade, vec3(s.xy + o * vec2(.4, -1.), s.z)) + texture(shade, vec3(s.xy + o * vec2(1., .4), s.z)) + texture(shade, vec3(s.xy + o * vec2(-.4, 1.), s.z)));
}
vec3 lit(vec3 base, vec3 at, vec3 n, float open, float lamp) {
  float facing = dot(n, sun.xyz), direct = facing > 0. ? facing * sun.w * sunlight(at, n) : 0.;
  vec3 light = mix(below.rgb, above.rgb, n.y * .5 + .5) * open + sunTint.rgb * direct + warm_.rgb * lamp * sunTint.w;
  // Light beyond full turns pale instead of changing the colour.
  vec3 l = mix(light, vec3(1.), clock.z); float over = max(0., max(l.r, max(l.g, l.b)) - 1.); return base * min(l, vec3(1.)) + over * vec3(.3, .29, .26) * (.35 + .65 * dot(base, vec3(.3, .5, .2)));
}
`;
const quad = `const vec2 corners[6] = vec2[6](vec2(0., 0.), vec2(1., 0.), vec2(1., 1.), vec2(0., 0.), vec2(1., 1.), vec2(0., 1.));
`;

/** Sixteen pixels to a block, all worked out here; the pattern melts into its mean before it can flicker. */
const patterns = `vec3 pattern(vec3 c, int kind, int side, vec2 uv, vec3 block, out float gleam) {
  vec2 px = floor(uv * 16. + .001), wide = fwidth(uv) * 16.; float near = 1. - smoothstep(.45, 1.5, max(wide.x, wide.y)), mid = 1. - smoothstep(1.6, 5., max(wide.x, wide.y));
  float own = dot(block, vec3(17., 5., 29.)) + float(side) * 61., n = floor(rough(px + own) * 4.) / 3. - .5, each = rough(block.xz * 1.7 + block.y * 3.1) - .5, s = 1.; bool top = side < 2; gleam = 0.;
  if (kind == ${TEXTURE.plain}) s = 1. + n * .1 * near + each * .05;
  else if (kind == ${TEXTURE.concrete}) { vec2 q = fract(uv + .0005); float line = step(q.x, .055) + step(.945, q.x) + step(q.y, .055) + step(.945, q.y); s = 1. - .055 * min(1., line) * mid + each * .02; }
  else if (kind == ${TEXTURE.grass}) { if (top) s = 1. + n * .16 * near + each * .13; else { if (15. - px.y > 3. + floor(rough(vec2(px.x, own)) * 3.)) c = mix(c, vec3(.52, .37, .25), max(mid, .55)); s = 1. + n * .12 * near; } }
  else if (kind == ${TEXTURE.planks}) s = 1. - (mod(px.y, 4.) < 1. ? .22 : 0.) * mid - (mod(px.x + floor(px.y / 4.) * 7., 16.) < 1. ? .14 : 0.) * near + n * .06 * near + each * .06;
  else if (kind == ${TEXTURE.log}) s = top ? 1. + .16 * (step(.5, fract(max(abs(px.x - 7.5), abs(px.y - 7.5)) * .4)) - .4) * mid : 1. + (rough(vec2(px.x, own)) - .5) * .3 * mid;
  else if (kind == ${TEXTURE.brick}) { float row = floor(px.y / 8.); bool gap = mod(px.y, 8.) < 1. || mod(px.x + row * 8., 16.) < 1.; s = 1. - (gap ? .2 : 0.) * mid + n * .07 * near + (rough(vec2(floor((px.x + row * 8.) / 16.), row) + own) - .5) * .14; }
  else if (kind == ${TEXTURE.rock}) s = 1. + (rough(floor(px / 4.) + own) - .5) * .22 * mid + each * .16;
  else if (kind == ${TEXTURE.leaves}) s = 1. + (rough(floor(px / 2.) + own) - .5) * .42 * mid + each * .16;
  else if (kind == ${TEXTURE.roof}) { float row = floor(px.y / 4.); s = 1. - (mod(px.y, 4.) < 1. ? .2 : 0.) * mid - (mod(px.x + row * 4., 8.) < 1. ? .12 : 0.) * near + each * .1; }
  else if (kind == ${TEXTURE.window}) { vec2 q = fract(uv + .0005); bool bar = q.x < .1 || q.x > .9 || q.y < .1 || q.y > .9 || abs(q.x - .5) < .05 || abs(q.y - .5) < .05; s = bar ? mix(1., .35, mid) : 1.; gleam = s; }
  else if (kind == ${TEXTURE.lamp}) gleam = 1.;
  else if (kind == ${TEXTURE.sand}) s = 1. + n * .08 * near + each * .06;
  else if (kind == ${TEXTURE.fall}) { float drop = rough(vec2(px.x + (block.x + block.z) * 16., floor((px.y + block.y * 16.) * .25 + clock.x * 9.))); s = .92 + .34 * step(.72, drop); }
  else if (kind == ${TEXTURE.cloth}) s = 1. + .1 * sin(uv.x * 12.566) * mid + n * .05 * near;
  else if (kind == ${TEXTURE.belt}) s = mod(floor(uv.x * 4. - clock.x * 1.6), 2.) < 1. ? .8 : 1.1;
  else if (kind == ${TEXTURE.grooves}) s = 1. + .5 * (step(.5, fract(uv.x * 3.)) - .5) * mid;
  return c * s;
}
`;

/** Blocks: one instance per visible side. order: when the block comes in while a model builds itself. */
export const facesVertex = (shadow: boolean) => `${vertexHead(shadow)}${quad}
layout(location=0) in ivec3 at; layout(location=1) in uvec2 size; layout(location=2) in uvec4 kind; layout(location=3) in vec4 paint; layout(location=4) in vec4 sky; layout(location=5) in vec4 lamp;
uniform mat4 model; uniform vec4 build; uniform vec3 tint;
out vec3 where; out vec2 cover; out vec2 uv; flat out vec3 normal; flat out vec4 base; flat out vec4 open; flat out vec4 warm; flat out vec3 block; flat out ivec2 what;
void main() {
  int side = int(kind.x); vec2 c = corners[gl_VertexID]; if (side == 0 || side == 2 || side == 5) c = c.yx;
  vec3 u = side == 2 || side == 3 ? vec3(0., 0., 1.) : vec3(1., 0., 0.), v = side < 2 ? vec3(0., 0., 1.) : vec3(0., 1., 0.), n = side == 0 ? vec3(0., 1., 0.) : side == 1 ? vec3(0., -1., 0.) : side == 2 ? vec3(1., 0., 0.) : side == 3 ? vec3(-1., 0., 0.) : side == 4 ? vec3(0., 0., 1.) : vec3(0., 0., -1.);
  vec3 from = vec3(at) / 16.; vec2 wide = vec2(size) / 16.; vec3 p = from + u * wide.x * c.x + v * wide.y * c.y;
  block = floor(from + (u * wide.x + v * wide.y) * .5 - n * .02);
  if (kind.w == 1u) p += vec3(0., sin(clock.x * 3.2 + p.x * .9 + p.z * .9) * .16, cos(clock.x * 2.6 + p.x * .8) * .1) * min(1., paint.a * 4.);
  if (build.x < 1.) {
    float k = clamp(build.x * (1. + build.z) - float(kind.z) / 255. * build.z, 0., 1.), back = 1. + 2.2 * pow(k - 1., 3.) + 1.2 * pow(k - 1., 2.);
    p = mix(block + .5, p, min(1., k * 1.5)); p.y += (1. - back) * build.y;
    if (k <= 0.) p = vec3(0., -9999., 0.);
  }
  vec4 stood = model * vec4(p, 1.);
  where = stood.xyz; normal = normalize(mat3(model) * n); cover = c; uv = c * wide + vec2(dot(from, u), dot(from, v)); base = vec4(paint.rgb * tint, kind.w == 1u ? 0. : paint.a); open = sky; warm = lamp; what = ivec2(int(kind.y), side);
  gl_Position = stand(where);
}`;
export const facesFragment = `${world}${lighting}${patterns}
in vec3 where; in vec2 cover; in vec2 uv; flat in vec3 normal; flat in vec4 base; flat in vec4 open; flat in vec4 warm; flat in vec3 block; flat in ivec2 what; out vec4 color;
uniform float alight;
void main() {
  if (clock.w > .5 && where.y < eye.w) discard;
  float gleam; vec3 c = pattern(base.rgb, what.x, what.y, uv, block, gleam);
  vec2 q = clamp(cover, 0., 1.); float sky = mix(mix(open.x, open.y, q.x), mix(open.z, open.w, q.x), q.y), glow = mix(mix(warm.x, warm.y, q.x), mix(warm.z, warm.w, q.x), q.y);
  vec3 seen = lit(c, where, normal, sky, glow * 1.6);
  float power = max(gleam * mix(.34, 1., clock.y), base.a) * alight;
  seen = mix(seen, c * mix(1., 1.16, clock.y), min(1., power));
  color = vec4(misty(seen, where), 1.);
}`;
export const shadowFragment = `#version 300 es
precision mediump float; void main() {}`;

/** The skin, six boxes on six bones. */
export const figureVertex = (shadow: boolean) => `${vertexHead(shadow)}
layout(location=0) in vec3 at; layout(location=1) in vec3 facing; layout(location=2) in vec2 pixel; layout(location=3) in float bone;
uniform mat4 bones[6]; out vec3 where; out vec3 normal; out vec2 uv; out float height; flat out int part;
void main() { part = int(bone + .5); mat4 m = bones[part]; where = (m * vec4(at, 1.)).xyz; normal = normalize(mat3(m) * facing); uv = pixel; height = at.y; gl_Position = stand(where); }`;
export const figureFragment = `${world}${lighting}
in vec3 where; in vec3 normal; in vec2 uv; in float height; flat in int part; out vec4 color; uniform sampler2D skin; uniform vec4 mood; uniform vec3 rim;
void main() {
  if (clock.w > .5 && where.y < eye.w) discard;
  ivec2 px = ivec2(floor(uv)); vec3 c = texelFetch(skin, px, 0).rgb;
  if (mood.x > .5 && px.y == 10 && px.x >= 8 && px.x < 16) c = texelFetch(skin, ivec2(12, 11), 0).rgb;
  if (mood.y > .5 && px.y == 13 && px.x >= 8 && px.x < 16) c = texelFetch(skin, ivec2(12, 14), 0).rgb;
  vec3 n = normalize(normal), seen = lit(c, where, n, .84 + .16 * n.y, 0.);
  float edge = pow(1. - abs(dot(n, normalize(eye.xyz - where))), 3.);
  color = vec4(misty(mix(seen + rim * edge * (1. - clock.z), c, mood.z), where), 1.);
}`;

/** Loose boxes, placed anew on every frame. */
export const cubesVertex = (shadow: boolean) => `${vertexHead(shadow)}
layout(location=0) in vec3 corner; layout(location=1) in vec3 facing; layout(location=2) in vec3 at; layout(location=3) in vec3 size; layout(location=4) in vec4 turn; layout(location=5) in vec4 paint; layout(location=6) in vec4 extra;
uniform mat4 model; out vec3 where; out vec3 normal; out vec3 inside; flat out vec3 local; flat out vec4 base; flat out vec4 more; flat out vec3 whole;
vec3 spin(vec3 v) { return v + 2. * cross(turn.xyz, cross(turn.xyz, v) + turn.w * v); }
void main() { where = (model * vec4(at + spin(corner * size), 1.)).xyz; normal = normalize(mat3(model) * spin(facing)); local = facing; inside = (corner + .5) * size; whole = size; base = paint; more = extra; gl_Position = stand(where); }`;
export const cubesFragment = `${world}${lighting}
in vec3 where; in vec3 normal; in vec3 inside; flat in vec3 local; flat in vec4 base; flat in vec4 more; flat in vec3 whole; out vec4 color;
void main() {
  if (clock.w > .5 && where.y < eye.w) discard;
  vec3 c = base.rgb; float glow = base.a, open = mix(more.y, 1., clamp(inside.y / max(.001, whole.y), 0., 1.));
  if (more.x > .5 && more.x < 1.5 && abs(local.y) < .5) {
    // A tower: windows of one unit, some lit.
    vec2 q = vec2(abs(local.x) > .5 ? inside.z : inside.x, inside.y) * more.z; vec2 id = floor(q), f = fract(q); float wide = max(fwidth(q.x), fwidth(q.y));
    bool pane = f.x > .24 && f.x < .76 && f.y > .22 && f.y < .72 && inside.y > .05; float on = step(rough(id + more.w * 37. + local.xz * 5.), glow), soft = 1. - smoothstep(.35, .9, wide);
    vec3 lamp = mix(vec3(1., .77, .24), vec3(1., .93, .74), rough(id * 1.7 + more.w));
    vec3 wall = lit(c, where, normal, open, 0.), window = mix(c * .55, lamp, on);
    color = vec4(misty(mix(mix(wall, lamp, glow * .26), pane ? window : wall, soft), where), 1.); return;
  }
  vec3 seen = lit(c, where, normalize(normal), open, 0.);
  color = vec4(misty(mix(seen, c, glow), where), 1.);
}`;

/** An official drawing as a thick piece: the same picture many times, one behind the other. */
export const LAYERS = 14;
export const logoVertex = (shadow: boolean) => `${vertexHead(shadow)}
uniform mat4 model; uniform vec2 half_; uniform float thick; out vec3 where; out vec3 normal; out vec2 at; flat out float layer;
void main() {
  vec2 c = vec2(gl_VertexID == 1 || gl_VertexID == 2 || gl_VertexID == 4 ? 1. : -1., gl_VertexID == 2 || gl_VertexID == 4 || gl_VertexID == 5 ? 1. : -1.);
  layer = float(gl_InstanceID) / ${LAYERS - 1}.; where = (model * vec4(c * half_, (layer - 1.) * thick, 1.)).xyz; normal = normalize(mat3(model) * vec3(0., 0., 1.)); at = vec2(c.x * .5 + .5, .5 - c.y * .5); gl_Position = stand(where);
}`;
export const logoShadowFragment = `#version 300 es
precision mediump float; in vec2 at; uniform sampler2D picture; out vec4 color; void main() { if (texture(picture, at).a < .5) discard; color = vec4(1.); }`;
export const logoFragment = `${world}${lighting}
in vec3 where; in vec3 normal; in vec2 at; flat in float layer; out vec4 color; uniform sampler2D picture; uniform vec3 edge; uniform vec3 look;
void main() {
  if (clock.w > .5 && where.y < eye.w) discard;
  // look: how much has arrived, own light, place of the passing shine.
  vec2 cell = floor(at * 36.); if (look.x < 1. && rough(cell) * .5 + distance(at, vec2(.5)) * .7 > look.x) discard;
  vec4 c = texture(picture, at); bool front = layer > .99; if (c.a < (front ? .04 : .5)) discard;
  vec3 n = normalize(normal); if (dot(n, eye.xyz - where) < 0.) n = -n;
  vec3 base = front ? c.rgb / c.a : mix(c.rgb / c.a * .5, edge, .7) * (.7 + .3 * layer), seen = mix(lit(base, where, n, 1., 0.), base, look.y);
  if (front) seen = mix(seen, vec3(1.), .55 * smoothstep(.06, 0., abs(at.x + at.y * .6 - look.z)));
  float a = front ? c.a : 1.; color = vec4(misty(seen, where) * a, a);
}`;

/** A plain sheet, floor or wall: one colour in the sun, one in the shade, like the backdrop of a photo studio. */
export const sheetVertex = `${vertexHead(false)}
uniform mat4 model; out vec3 where; flat out vec3 normal; void main() { vec2 c = vec2(gl_VertexID == 1 || gl_VertexID == 2 || gl_VertexID == 4 ? 1. : -1., gl_VertexID == 2 || gl_VertexID == 4 || gl_VertexID == 5 ? 1. : -1.); where = (model * vec4(c, 0., 1.)).xyz; normal = normalize(mat3(model) * vec3(0., 0., 1.)); gl_Position = stand(where); }`;
export const sheetFragment = `${world}${lighting}
in vec3 where; flat in vec3 normal; out vec4 color; uniform vec3 bright, dark; uniform float strength;
void main() { color = vec4(misty(mix(bright, dark, strength * (1. - sunlight(where, normal))), where), 1.); }`;

/** The sky: horizon, zenith, stars, and the glow around the sun. */
export const screenVertex = `#version 300 es
precision highp float; out vec2 at; void main() { at = vec2(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1.); gl_Position = vec4(at, 1., 1.); }`;
export const skyFragment = `${world}
in vec2 at; out vec4 color; uniform vec3 zenith, horizon, ground, right, up, forward, halo; uniform vec4 blaze; uniform float stars;
void main() {
  vec3 dir = normalize(forward + right * at.x + up * at.y); float h = dir.y;
  vec3 c = h > 0. ? mix(horizon, zenith, pow(smoothstep(0., .24, h), .85)) : mix(horizon, ground, smoothstep(0., .22, -h));
  float near = max(dot(dir, blaze.xyz), 0.); c = mix(c, halo, blaze.w * min(1., .85 * pow(near, 7.) + .5 * pow(near, 60.)));
  if (stars > .01 && h > .015) {
    vec2 q = vec2(atan(dir.x, dir.z) * 58., asin(h) * 62.), id = floor(q), f = fract(q); float luck = rough(id), wide = .045 + .1 * pow(rough(id + 9.), 3.);
    vec2 o = abs(f - .3 - .4 * vec2(rough(id + 3.), rough(id + 5.)));
    if (luck > .86 && max(o.x, o.y) < wide) c += vec3(.85, .92, 1.) * stars * (.35 + .65 * sin(clock.x * (1. + luck * 3.) + luck * 90.) * .5 + .3) * smoothstep(.01, .16, h);
  }
  color = vec4(c + (rough(gl_FragCoord.xy) - .5) / 255., 1.);
}`;

/** The sea: big pixels of light, foam where it meets land, and the mirror picture broken up by the waves. */
export const waterVertex = `${vertexHead(false)}
uniform vec4 field; out vec3 where; void main() { vec2 c = vec2(gl_VertexID == 1 || gl_VertexID == 2 || gl_VertexID == 4 ? 1. : -1., gl_VertexID == 2 || gl_VertexID == 4 || gl_VertexID == 5 ? 1. : -1.); where = vec3(field.x + c.x * field.w, field.y, field.z - c.y * field.w); gl_Position = stand(where); }`;
export const waterFragment = `${world}${lighting}
in vec3 where; out vec4 color; uniform sampler2D shore, mirror; uniform vec3 deep, shallow, sheen; uniform vec4 field; uniform float mirrored, span;
void main() {
  vec2 p = floor(where.xz * 4.) / 4.; float t = clock.x, far = distance(eye.xyz, where), calm = 1. / (1. + far * .012), wide = max(fwidth(where.x), fwidth(where.z));
  float land = texture(shore, where.xz / span + .5).r; vec3 toEye = normalize(eye.xyz - where);
  float wave = sin(p.x * .7 + t * .9 + sin(p.y * .45 + t * .4) * 1.7) * .5 + sin(p.y * 1.15 - t * .7 + p.x * .3) * .5;
  vec3 c = mix(deep, shallow, smoothstep(.45, .97, land));
  c *= 1. + wave * .05 * calm;
  float foam = smoothstep(.86, .93, land + wave * .035 + (rough(p) - .5) * .05); 
  float open = sunlight(where, vec3(0., 1., 0.));
  vec3 light = above.rgb + sunTint.rgb * sun.w * max(sun.y, 0.) * open; c = mix(c, vec3(.95, .98, 1.), foam * .62) * light;
  float slant = pow(1. - max(toEye.y, 0.), 3.); vec3 other = sheen;
  if (mirrored > .5) { vec2 at = gl_FragCoord.xy / (view.xy * view.z); at.x += wave * .004 * calm; at.y -= (.004 + .01 * (rough(vec2(floor(where.x * .5), floor(where.z * 2. + t * 1.5))) - .5)) * calm; other = texture(mirror, clamp(at, 0.002, .998)).rgb; }
  c = mix(c, other, clamp(.16 + .8 * slant, 0., .9) * (1. - foam * .7));
  // The sun on the water: single bright squares.
  vec3 h = normalize(toEye + sun.xyz); vec2 cell = floor(where.xz * 2.); float spark = pow(max(h.y, 0.), 90.) * step(.55, rough(cell + floor(t * 2.5 + rough(cell) * 7.)));
  c += sunTint.rgb * sun.w * spark * open * 1.3 / (1. + wide * 1.5);
  color = vec4(misty(c, where), 1.);
}`;

/** Soft light around a lamp, always facing the eye. */
export const glowVertex = `${vertexHead(false)}
layout(location=0) in vec4 at; layout(location=1) in vec4 tint; uniform mat4 model; uniform vec3 right, up; uniform float power; out vec2 off; flat out vec4 paint;
void main() { off = vec2(gl_VertexID == 1 || gl_VertexID == 2 || gl_VertexID == 4 ? 1. : -1., gl_VertexID == 2 || gl_VertexID == 4 || gl_VertexID == 5 ? 1. : -1.); vec3 c = (model * vec4(at.xyz, 1.)).xyz; float s = length(model[0].xyz);
  vec3 to = normalize(eye.xyz - c); gl_Position = stand(c + to * at.w * s * .35 + (right * off.x + up * off.y) * at.w * s); paint = vec4(tint.rgb, tint.a * power); }`;
export const glowFragment = `#version 300 es
precision mediump float; in vec2 off; flat in vec4 paint; out vec4 color; void main() { float d = max(0., 1. - length(off)); color = vec4(paint.rgb * d * d * paint.a, 0.); }`;

/** A lit picture in the world: the cinema screen and the television wall. */
export const panelVertex = `${vertexHead(false)}
uniform mat4 model; uniform vec2 half_; out vec2 at; out vec3 where; void main() { vec2 c = vec2(gl_VertexID == 1 || gl_VertexID == 2 || gl_VertexID == 4 ? 1. : -1., gl_VertexID == 2 || gl_VertexID == 4 || gl_VertexID == 5 ? 1. : -1.); at = c * .5 + .5; where = (model * vec4(c * half_, 0., 1.)).xyz; gl_Position = stand(where); }`;

const mosaic = `// Squares that grow, trade places and settle again, large ones first where the wave is highest.
vec3 blocky(sampler2D from, sampler2D to, vec2 px, vec2 view_, float t, vec2 way, float largest, out float swapped) {
  float size = largest, here = 0.; vec2 c = px;
  for (int i = 0; i < 6; i++) {
    c = (floor(px / size) + .5) * size; vec2 q = c / view_ - .5; float lag = clamp(dot(q, way) + .5 + (rough(floor(px / size) + 7.) - .5) * .16, 0., 1.);
    here = clamp(t * 1.9 - lag * .9, 0., 1.); float high = 1. - abs(here * 2. - 1.);
    if (high * largest * 1.35 >= size || i == 5) break;
    size *= .5;
  }
  if (size < largest * .04 || here <= 0. || here >= 1.) { c = px; size = 1.; }
  swapped = smoothstep(.38, .62, here); vec2 uv = c / view_; float level = max(0., log2(size * view.z) - .6);
  vec3 a = textureLod(from, uv, level).rgb, b = textureLod(to, uv, level).rgb, mixed = mix(a, b, swapped);
  // A thin light edge keeps the large squares crisp.
  vec2 f = fract(px / size); float edge = size > 5. ? step(f.y, 1.2 / size) + step(1. - 1.2 / size, f.x) : 0.;
  return mixed * (1. + .05 * min(edge, 1.));
}
`;
export const joinFragment = `${world}${mosaic}
in vec2 at; out vec4 color; uniform sampler2D before, after; uniform vec3 step_; uniform vec2 way;
void main() { float swapped; vec2 px = gl_FragCoord.xy / view.z;
  if (step_.x <= 0.) { color = vec4(texture(before, at * .5 + .5).rgb, 1.); return; }
  color = vec4(blocky(before, after, px, view.xy, step_.x, way, step_.y, swapped), 1.); }`;
export const panelFragment = `${world}${mosaic}
in vec2 at; in vec3 where; out vec4 color; uniform sampler2D before, after; uniform vec4 crop; uniform vec4 tune; uniform vec3 wash;
void main() {
  // tune: progress of the change, brightness, lines, cells across. crop: the part of the picture that is shown.
  float swapped = 0.; vec2 uv = crop.xy + at * crop.zw; vec3 c = tune.x <= 0. ? texture(before, uv).rgb : blocky(before, after, uv * vec2(1280., 640.), vec2(1280., 640.), tune.x, vec2(.3, -.9), 64., swapped);
  if (uv.x < 0. || uv.x > 1. || uv.y < 0. || uv.y > 1.) c = mix(vec3(.02, .015, .05), c, swapped);
  c = mix(c, wash, tune.z); color = vec4(misty(c * tune.y, where), 1.);
}`;
