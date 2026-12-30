import { REACH } from './satellite';

export const SOLID = `#version 300 es
precision highp float;
layout(location = 0) in vec3 spot;
layout(location = 1) in vec2 uv;
layout(location = 2) in vec3 facing;
layout(location = 3) in vec3 look;
uniform mat3 turn, lamp;
uniform vec3 sun;
uniform float shadow;
out vec3 at;
out vec3 up;
out vec3 veiled;
out vec2 cell;
flat out vec3 kind;
void main() {
  vec3 p = turn * spot;
  vec3 n = turn * facing;
  at = p / ${REACH.toFixed(1)};
  up = n;
  cell = uv;
  kind = look;
  vec3 s = lamp * (p + normalize(n) * .07) / ${(REACH * 1.12).toFixed(3)};
  veiled = s * .5 + .5;
  if (shadow > .5) {
    vec3 q = lamp * p / ${(REACH * 1.12).toFixed(3)};
    gl_Position = vec4(q.xy, -q.z, 1.);
  } else gl_Position = vec4(at.xy * 3.6, -at.z * 1.4 + .1, 3.7 - at.z);
}`;

export const SHADE = `#version 300 es
precision highp float;
void main() {}`;

export const METAL = `#version 300 es
precision highp float;
precision highp sampler2DShadow;
in vec3 at;
in vec3 up;
in vec3 veiled;
in vec2 cell;
flat in vec3 kind;
uniform vec3 sun, glow;
uniform float time, day, soft;
uniform sampler2DShadow veil;
out vec4 color;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float grain(vec2 p) {
  vec2 i = floor(p), f = p - i;
  f *= f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + 1.), f.x), f.y);
}
float seam(vec2 p, vec2 size, float wide) {
  vec2 d = abs(fract(p / size + .5) - .5) * size;
  vec2 w = fwidth(p) + 1e-5;
  vec2 line = clamp((wide + w * .5 - d) / w, 0., 1.) * min(vec2(1.), wide * 2. / w);
  return max(line.x, line.y);
}
float shaded() {
  if (soft < .5) return 1.;
  float all = 0.;
  for (int i = 0; i < 4; i++) all += texture(veil, vec3(veiled.xy + vec2(float(i & 1) - .5, float(i >> 1) - .5) * .0016, 1. - veiled.z - .0035));
  return all * .25;
}
vec3 around(vec3 r, float rough) {
  float high = r.y * .5 + .5;
  vec3 base = mix(glow * .16, vec3(.045, .052, .064), high);
  float strip = smoothstep(.5 + rough * .5, .06, abs(r.y - .38)) * smoothstep(-.35, .6, dot(r, vec3(sun.x, 0., .4)));
  return base + vec3(.55, .6, .65) * strip * (1. - rough * .72);
}
void main() {
  vec3 n = normalize(up);
  vec3 v = normalize(vec3(-at.xy, 3.7 - at.z));
  if (dot(n, v) < 0.) n = -n;
  float id = kind.x, dim = kind.y / 255., seed = kind.z;
  vec3 tint = vec3(.8);
  float rough = .5, metal = 0., lit = 0.;
  if (id < .5) {
    vec2 size = vec2(.52, .34) * (.8 + .5 * hash(vec2(seed, 1.)));
    vec2 p = cell + vec2(step(1., mod(floor(cell.y / size.y), 2.)) * size.x * .5, 0.);
    float one = hash(floor(p / size) + seed);
    tint = vec3(.8, .81, .82) * (.86 + .14 * one);
    if (one > .94) tint *= .52;
    tint *= 1. - .72 * seam(p + size * .5, size, .007);
    vec2 part = floor(p / size * vec2(3., 4.));
    if (hash(part + seed * 3.) > .93) tint *= .74;
    tint *= .88 + .16 * grain(cell * vec2(9., 2.2) + seed);
    rough = .46 + .24 * one;
  } else if (id < 1.5) {
    tint = vec3(.34, .36, .37) * (.7 + .5 * grain(cell * 14. + seed));
    rough = .36;
    metal = .85;
  } else if (id < 2.5) {
    vec2 size = vec2(.145, .18);
    float line = seam(cell, size, .0065);
    float bus = seam(cell, vec2(.58, .72), .013);
    float one = hash(floor(cell / size) + seed * 7.);
    tint = mix(vec3(.012, .032, .078), vec3(.02, .055, .13), one);
    tint = mix(tint, vec3(.42, .47, .53), max(line * .55, bus));
    rough = .2 + .1 * one;
    metal = .35;
    n = normalize(n + (vec3(one, hash(floor(cell / size) + 3.), .5) - .5) * .035);
  } else if (id < 3.5) {
    tint = vec3(.05, .055, .055);
    rough = .5;
    metal = .4;
  } else if (id < 4.5) {
    float beat = seed < 1.5 ? step(.9, fract(time * .55)) : seed < 2.5 ? step(.9, fract(time * .55 + .5)) : .5 + .5 * sin(time * 1.4);
    color = vec4((seed < 1.5 ? vec3(1., .12, .08) : seed < 2.5 ? glow * .78 : vec3(1., .86, .6)) * (.25 + beat), 1.);
    return;
  } else {
    vec2 size = vec2(.105, .118);
    vec2 q = abs(fract(cell / size) - .5);
    float one = hash(floor(cell / size) + seed);
    float block = hash(floor(cell / size / vec2(5., 2.)) + seed);
    float pane = smoothstep(.3, .24, q.x) * smoothstep(.28, .22, q.y) * step(.3, block);
    tint = mix(vec3(.5, .51, .53) * (.8 + .2 * block) * (1. - .5 * seam(cell, size * vec2(5., 2.), .007)), vec3(.02), pane);
    lit = pane * (one > .5 ? .35 + .75 * one : .02);
    rough = mix(.5, .15, pane);
  }
  float open = shaded();
  float facing = max(dot(n, sun), 0.);
  vec3 h = normalize(sun + v);
  float a = rough * rough;
  float nh = max(dot(n, h), 0.), nv = max(dot(n, v), .05), lh = max(dot(sun, h), 0.);
  float d = nh * nh * (a * a - 1.) + 1.;
  float bright = a * a / (3.1416 * d * d) * .25 / max(mix(facing * nv, 1., a), .05);
  vec3 face = mix(vec3(.04), tint, metal);
  vec3 edge = face + (1. - face) * pow(1. - lh, 5.);
  vec3 c = (tint * (1. - metal) / 3.1416 + min(edge * bright, vec3(id > 1.5 && id < 2.5 ? .35 : 4.))) * facing * open * 3.6;
  vec3 r = reflect(-v, n);
  vec3 grazing = face + (max(vec3(1. - rough), face) - face) * pow(1. - nv, 5.);
  c += around(r, rough) * grazing * mix(1., .55, a) * (.45 + .55 * open);
  c += tint * (1. - metal * .7) * (vec3(.05, .057, .066) * (.5 + .5 * n.y) + glow * .055 * (.5 - .5 * n.y) + vec3(.03) * max(n.z, 0.)) * (1. + day * 6.);
  c += glow * .3 * pow(1. - nv, 3.) * max(dot(n, normalize(vec3(-sun.x, -.5, -.3))), 0.);
  c *= dim;
  c += vec3(1., .86, .6) * lit;
  c = c * (2.51 * c + .03) / (c * (2.43 * c + .59) + .14);
  color = vec4(pow(clamp(c, 0., 1.), vec3(1. / 2.2)), 1.);
}`;

export const PASTE = `#version 300 es
precision highp float;
in vec2 at;
uniform sampler2D photo;
uniform float power, dusk;
uniform vec4 view;
out vec4 color;
void main() {
  vec2 q = view.xy + at * view.zw;
  color = texture(photo, vec2(q.x, 1. - q.y)) * power;
  color.rgb *= mix(1., smoothstep(-.22, .5, dot(at, vec2(.5))), dusk);
}`;
