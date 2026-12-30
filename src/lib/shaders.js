import { ACROSS, PARTS, ROLL } from './gravity';

const LAG = 0.7;
const HASTE = 1.7;
export const LINES = 84;

const SHARED = `#version 300 es
precision highp float;
uniform vec3 tones[4];
vec3 ramp(float t) {
  vec3 c = mix(tones[0], tones[1], smoothstep(0., .36, t));
  c = mix(c, tones[2], smoothstep(.3, .7, t));
  return mix(c, tones[3], smoothstep(.66, .98, t));
}
vec3 facing(vec4 m) {
  vec2 n = m.ba * 2. - 1.;
  return vec3(n, sqrt(max(0., 1. - dot(n, n))));
}
float lit(vec3 n, float base, vec3 light) {
  float rim = pow(max(dot(normalize(n.xy + 1e-4), normalize(light.xy)), 0.), 5.) * smoothstep(.4, .05, n.z);
  return base + (max(0., dot(n, light)) - light.z) * .8 + rim * .4;
}
`;

const HOLE = `
uniform vec3 view, pull;
float grain(vec2 p) {
  vec2 i = floor(p), f = p - i;
  f *= f * (3. - 2. * f);
  float n = i.x + i.y * 57.;
  return mix(mix(hash(n), hash(n + 1.), f.x), mix(hash(n + 57.), hash(n + 58.), f.x), f.y);
}
float disc(float u, float phi, vec2 e, float b, vec2 lean) {
  float r = 1. / max(u, .01);
  float body = smoothstep(2.9, 3.5, r) * smoothstep(15., 8.5, r);
  if (body < .01) return 0.;
  float orbit = sqrt(.5 / (r * r * r));
  float a = atan(sin(phi) * e.y * lean.y - cos(phi) * lean.x, sin(phi) * e.x);
  float cloud = 0.;
  for (int i = 0; i < 2; i++) {
    float f = fract(time / 11. + float(i) * .5);
    float w = a + orbit * (f - .5) * 110.;
    vec2 at = vec2(cos(w), sin(w)) * r;
    cloud += (1. - abs(f * 2. - 1.)) * (grain(at * 1.3 + 40. + float(i) * 23.) * .55 + grain(at * 3.1 + 90.) * .45);
  }
  float shift = sqrt(1. - 1.5 / r) / (1. + orbit * b * e.x * lean.x);
  float ring = .55 + .9 * grain(vec2(r * 2.7, 5.));
  return body * pow(3.7 / r, 1.8) * (.1 + 2.1 * cloud * cloud) * ring * pow(shift, 2.8) * (2.3 + view.z * 3.);
}
vec4 hole(vec4 box, vec2 at, float ink) {
  vec2 q = (at - box.xy - box.zw * .5) * ${ACROSS}. / box.z * vec2(1., -1.);
  vec2 d = q - pull.xy;
  q -= d * pull.z / (dot(d, d) + .3);
  q = mat2(cos(view.y), -sin(view.y), sin(view.y), cos(view.y)) * q;
  float b = max(length(q), .02);
  vec2 e = q / b;
  vec2 lean = vec2(sin(view.x), cos(view.x));
  float phi = atan(lean.y, -e.y * lean.x);
  float u = 0., v = 1. / b, h = phi / 14., got = 0.;
  bool lost = false;
  for (int n = 0; n < 28; n++) {
    if (n == 14) {
      got = disc(u, phi, e, b, lean);
      h = .2244;
    }
    v += u * (1.5 * u - 1.) * h * .5;
    u += v * h;
    v += u * (1.5 * u - 1.) * h * .5;
    if (u > 1. || u < 0.) {
      lost = true;
      break;
    }
  }
  float far = (b - 2.74) / .15;
  float more = 1.5 * exp(-far * far) * pow(1. / (1. + .36 * e.x * lean.x), 2.8);
  if (!lost && b > 2.6) more += disc(u, phi + 3.14159, e, b, lean) * 1.8;
  got += more * (1. - min(got, 1.));
  float tone = 1. - exp(-got);
  return vec4(ramp(tone * 1.05), ink * smoothstep(.035, .17, tone));
}
`;

const CRAFT = `
uniform mat3 pose;
uniform float spark;
float block(vec2 d, vec2 s) {
  d = abs(d) - s;
  return min(max(d.x, d.y), 0.) + length(max(d, 0.));
}
float hull(vec3 p) {
  float far = length(p.xy);
  float z = abs(p.z) - .36;
  float lane = (fract(atan(p.y, p.x) / 1.5708 + .5) - .5) * 1.5708;
  float solid = block(vec2(far - 1., z), vec2(.085, .07));
  solid = min(solid, max(block(vec2(sin(lane) * far, z), vec2(.036, .036)), far - 1.));
  solid = min(solid, block(vec2(far, p.z), vec2(.11, .5)));
  return min(solid, block(vec2(far, z), vec2(.21, .05)));
}
vec4 craft(vec4 box, vec2 at, vec3 light, float ink) {
  vec2 q = (at - box.xy - box.zw * .5) * 2.5 / box.z * vec2(1., -1.);
  vec3 eye = pose * vec3(0., 0., 4.6), ray = pose * normalize(vec3(q, -4.6));
  float t = 3.1, d = 1.;
  vec3 p = eye;
  for (int n = 0; n < 38; n++) {
    p = eye + ray * t;
    d = hull(p);
    if (d < .005 || t > 6.2) break;
    t += d;
  }
  if (d > .02) return vec4(0.);
  vec3 n = normalize(vec3(hull(p + vec3(.012, 0., 0.)), hull(p + vec3(0., .012, 0.)), hull(p + vec3(0., 0., .012))) - d);
  vec3 sun = pose * normalize(vec3(light.x, -light.y, light.z + .25));
  float far = length(p.xy), a = atan(p.y, p.x) / 6.28318;
  float tone = .05 + .72 * pow(max(0., dot(n, sun)), 1.3) + .08 * max(0., dot(n, -ray));
  if (far > .87) {
    tone *= fract(a * 24.) < .1 ? .45 : 1.;
    bool face = abs(n.z) > .7;
    bool row = face ? abs(far - 1.) < .035 : abs(abs(p.z) - .36) < .03;
    if (row && hash(floor(a * 96.) + (p.z > 0. ? 7. : 211.) + (face ? 0. : 57.)) > .55 - spark) tone = 1.;
    if (p.z < 0. && a > .08 && a < .34 && fract(a * 48.) > .42 && abs(far - 1.) < .085) return vec4(0.);
  } else if (abs(p.z) > .54) {
    tone = abs(p.y) < .05 && abs(p.x) < .12 ? 0. : .95;
  } else if (far < .2) tone *= fract(p.z * 9.) < .2 ? .4 : 1.;
  tone *= smoothstep(5.75, 4.1, t) * .72 + .36;
  return vec4(ramp(clamp(tone + spark * .25, 0., 1.)), ink);
}
`;

export const FLY = `${SHARED}
layout(location = 0) in vec4 a;
layout(location = 1) in vec4 ca;
layout(location = 2) in vec4 b;
layout(location = 3) in vec4 cb;
layout(location = 4) in vec4 s;
uniform vec2 area, tilt, moveA, moveB;
uniform vec4 boxA, boxB, lens;
uniform vec3 lightA, lightB, warp;
uniform vec4 dive;
uniform vec3 hall;
uniform vec2 aim;
uniform float way, ratio, time, turn, kindA, kindB, rain, busy, open, shown, stars, cells;
uniform sampler2D mapA, mapB;
flat out vec3 tint;
flat out float ink;
flat out float glyph;
flat out vec2 slant;
float hash(float n) { return fract(sin(n * 91.345) * 47453.5453); }
float soft(float k) { return k * k * (3. - 2. * k); }
float head = 0.;
${HOLE}${CRAFT}
vec4 dress(float kind, sampler2D map, vec4 box, vec3 light, vec4 p, vec4 c, vec2 seen) {
  if (kind > 1.5) return c.a < .5 || abs(seen.y - area.y * .5) > area.y * .5 + 20. || abs(seen.x - area.x * .5) > area.x * .5 + 20. ? vec4(0.) : kind < 2.5 ? hole(box, p.xy, c.a) : craft(box, p.xy, light, c.a);
  float tone = lit(facing(texture(map, (p.xy - box.xy) / box.zw)), c.g, light);
  float column = floor(p.x / (p.w * .6));
  float fall = pow(fract(p.y / area.y * 1.7 - time * (.07 + .13 * hash(column)) + hash(column + 7.)), 11.) * rain;
  head = max(head, fall);
  return vec4(ramp(clamp(tone + fall * .5 + (s.z - .5) * .1, 0., 1.)), c.a);
}
vec2 plunge(vec2 q, vec2 middle) {
  return dive.z > 1.0001 ? dive.xy + (q - middle - aim) * dive.z : q;
}
void main() {
  float late = mix(clamp(1. - a.y / area.y, 0., 1.), s.x, .22);
  float k = clamp(turn * ${HASTE} - late * ${LAG}, 0., 1.);
  float e = soft(k);
  float moving = sin(3.14159 * k);
  vec4 pa = a, pb = b, from = ca, to = cb;
  vec2 ma = boxA.xy + boxA.zw * .5 + moveA, mb = boxB.xy + boxB.zw * .5 + moveB;
  vec2 qa = pa.xy + moveA + tilt * pa.z;
  vec2 qb = pb.xy + moveB + tilt * pb.z;
  if (abs(kindA - 2.) < .5) qa = plunge(qa, ma);
  if (abs(kindB - 2.) < .5) qb = plunge(qb, mb);
  if (kindA > .5 && k < 1.) from = dress(kindA, mapA, boxA, lightA, pa, ca, qa);
  if (kindB > .5 && k > 0.) to = dress(kindB, mapB, boxB, lightB, pb, cb, qb);
  if (stars > .5) {
    from.rgb = ramp(.35 + ca.g * .65);
    from.a *= .55 + .45 * sin(time * (.4 + s.x) + s.z * 40.);
  }
  vec4 c = mix(from, to, e);
  vec2 p = mix(qa, qb, e);
  float size = min(mix(pa.w, pb.w, e) * pow(dive.z, .7), max(pa.w, 110.));
  c.a *= dive.w;
  float reach = min(area.x, area.y) * .001;
  if (way < 1.5) {
    p += vec2(sin(p.y * .0056 / reach + time * .5 + s.y * 2.4), cos(p.x * .0049 / reach - time * .4 + s.y * 2.4)) * moving * (74. + 18. * s.z) * reach;
    p += (vec2(s.z, s.x) - .5) * moving * 18. * reach;
  } else {
    vec2 q = mix(qa - ma, qb - mb, e) + normalize(vec2(s.z, s.x) - .5 + 1e-4) * moving * (s.w < .3 ? 150. * s.w : s.w < .72 ? 250. + 90. * s.y : 400. + 60. * s.y) * reach;
    float spin = 6.28318 * e * (1. + moving * 60. * reach / (length(q) + 40. * reach));
    q = mat2(cos(spin), sin(spin), -sin(spin), cos(spin)) * q;
    q.y *= 1. - moving * .72;
    p = mix(mix(ma, mb, e), area * .5, moving * .7) + mat2(.955, -.296, .296, .955) * q * moving + q * (1. - moving);
  }
  if (stars > .5) {
    p = mod(p, area);
    if (warp.x > .001) {
      float z = fract(s.w + warp.y);
      vec2 out_ = p - dive.xy;
      p = dive.xy + out_ * mix(1., .1 + 3.4 * z * z, warp.x) * (1. - warp.z * .1 * warp.x * z);
      size *= mix(1., .7 + 1.6 * z, warp.x);
      c.a = mix(c.a, smoothstep(0., .25, z) * (1. - warp.z * .19), warp.x);
    }
    if (lens.w > .001) {
      vec2 away = p - lens.xy;
      float far = max(length(away), 1.);
      float bent = .5 * (far + sqrt(far * far + 4. * lens.z * lens.z));
      p = mix(p, lens.xy + away / far * bent, lens.w);
    }
  }
  float gate = 0.;
  if (open < .999 || hall.x > .001) {
    float amount = open < .999 ? 1. - open : hall.x;
    gate = open < .999 ? 1. - soft(clamp(open * ${HASTE} - s.x * ${LAG}, 0., 1.)) : soft(clamp(amount * ${HASTE} - s.x * ${LAG}, 0., 1.));
    float side = s.y < .5 ? -1. : 1.;
    float high = fract(s.y * 2.) * 2. - 1.;
    float z = fract(s.w - time * .2 - hall.y);
    float d = .045 + z * z * 1.5;
    vec2 wall = vec2(side * max(area.x, 560.) * .05, high * area.y * .13);
    if (open > .999) wall = vec2(side * reach * 50., high * reach * 210.);
    vec2 q = dive.xy + mat2(cos(hall.z), sin(hall.z), -sin(hall.z), cos(hall.z)) * wall / d;
    p = mix(p, q, gate);
    size = mix(size, clamp(3.4 / pow(d, .72), 3., 44.), gate);
    float bright = smoothstep(1., .55, z) * smoothstep(0., .06, z);
    c = mix(c, vec4(ramp(hash(floor(s.y * ${LINES}.)) > .78 ? 1. : .25 + .55 * (1. - z)), bright), gate);
    moving = max(moving, gate * .5);
  }
  float rate = mix(.25 + s.x * .8, 7., max(clamp(moving, 0., 1.), busy)) + head * 9.;
  float roll = hash(floor(time * rate + s.w * 61.) + s.z * 511.);
  glyph = stars > .5 ? (ca.r > .5 ? 15. : floor(s.z * 2.)) : roll < .74 ? floor(roll * 2.7027) : 2. + floor((roll - .74) * 49.9);
  if (busy > .01) p.x += (hash(floor(time * 18.) + floor(p.y / 14.)) - .5) * 22. * busy * step(.8, hash(floor(time * 9.) + floor(p.y / 14.) * 3.));
  ink = c.a * shown;
  tint = c.rgb;
  if (cells > .5 && !(k < .01 && kindA > .5) && !(k > .99 && kindB > .5)) ink = 0.;
  gl_Position = vec4(p / area * vec2(2., -2.) + vec2(-1., 1.), 0., 1.);
  float skew = mix(kindA > 1.5 && kindA < 2.5 ? ${ROLL} : 0., kindB > 1.5 && kindB < 2.5 ? ${ROLL} : 0., e);
  slant = vec2(cos(skew), sin(skew));
  gl_PointSize = ink < .01 ? 0. : max(1., size * ratio);
  if (ink < .01) gl_Position = vec4(2., 2., 0., 1.);
}`;

export const TYPE = `#version 300 es
precision mediump float;
flat in vec3 tint;
flat in float ink;
flat in float glyph;
flat in vec2 slant;
uniform sampler2D atlas;
uniform highp float cells;
uniform vec3 paper;
out vec4 color;
void main() {
  vec2 spot = gl_PointCoord - .5;
  spot = vec2(spot.x * slant.x - spot.y * slant.y, spot.x * slant.y + spot.y * slant.x);
  vec2 q = abs(spot);
  if (cells > .5) {
    if (q.x > .31 || q.y > .48) discard;
    color = vec4(paper, 1.) * ink;
    return;
  }
  vec2 at = (vec2(mod(glyph, 4.), floor(glyph / 4.)) + clamp(spot + .5, 0., 1.)) / 4.;
  float alpha = texture(atlas, at).a * ink;
  if (alpha < .01) discard;
  color = vec4(tint, 1.) * alpha;
}`;

export const PLACE = `#version 300 es
precision highp float;
uniform vec2 area;
uniform vec4 box;
out vec2 at;
void main() {
  at = vec2(gl_VertexID & 1, gl_VertexID >> 1);
  vec2 p = box.xy + at * box.zw;
  gl_Position = vec4(p / area * vec2(2., -2.) + vec2(-1., 1.), 0., 1.);
}`;

export const GLOW = `${SHARED}
in vec2 at;
uniform float power, slit;
out vec4 color;
void main() {
  vec2 p = at * 2. - 1.;
  float d = length(p);
  float fade = smoothstep(1., .1, d);
  float ball = smoothstep(.052, .036, d);
  float halo = .016 / (d * d + .012) * fade * fade;
  vec2 q = slit > .5 ? p.yx : p;
  float streak = exp(-abs(q.y) * 120.) * exp(-abs(q.x) * 3.4) * .8 * fade;
  float g = halo * .42 + streak;
  vec3 c = mix(tones[2], vec3(1.), clamp(ball + halo * .5, 0., 1.)) * g + vec3(ball);
  c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 200. * step(.002, g);
  color = vec4(max(c, 0.) * power, ball * power);
}`;

export const TIDE = `${SHARED}
in vec2 at;
uniform vec4 box, parts[${PARTS}], forms[${PARTS}];
uniform vec3 core;
uniform float power, many, line;
out vec4 color;
void main() {
  vec2 q = (box.xy + at * box.zw - core.xy) / core.z * vec2(1., -1.);
  float far = dot(q, q);
  float clear = smoothstep(2.4, 2.9, sqrt(far));
  float ball = 0., halo = 0., streak = 0.;
  for (int i = 0; i < ${PARTS}; i++) {
    if (float(i) >= many) break;
    vec4 a = parts[i], f = forms[i];
    vec2 d = q - a.z * q / (far + .05) - a.xy;
    vec2 e = vec2(dot(d, f.xy) / f.z, d.y * f.x - d.x * f.y) / f.w;
    float k = dot(e, e);
    float m = a.z > .02 ? a.w * clear : a.w;
    float x = 1. / (1. + k), y = 1. / (1. + k * .3);
    ball += m * x * x * x * x;
    halo += m * max(0., y * y - .014);
    if (i == 0) streak = exp(-abs(d.y) * 11.) * exp(-abs(d.x) * .3) * line * m;
  }
  float solid = smoothstep(.4, .6, ball);
  float g = halo * .5 + streak * .7;
  vec3 c = mix(tones[2], vec3(1.), clamp(solid + halo * .3, 0., 1.)) * g + vec3(solid);
  c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 200. * step(.002, g);
  color = vec4(max(c, 0.) * power, solid * power);
}`;

export const HALL = `${SHARED}
in vec2 at;
uniform vec4 box;
uniform vec3 core, hall;
uniform float power, slit;
out vec4 color;
float hash(float n) { return fract(sin(n * 91.345) * 47453.5453); }
float lane(vec2 at, float many, float pace, float salt) {
  float row = at.x * many;
  float id = floor(row);
  float far = 1. - smoothstep(.25, .9, fwidth(row));
  float go = fract(at.y * (.5 + .5 * hash(id + salt)) + hall.y * pace * (.6 + hash(id * 3.1 + salt)) + hash(id * 7.7 + salt));
  float across = 1. - abs(fract(row) * 2. - 1.);
  return far * across * across * go * go * go * go * smoothstep(1., .8, go) * 1.6 * step(.42, hash(id * 5.3 + salt));
}
void main() {
  vec2 p = (box.xy + at * box.zw - core.xy) / core.z;
  p = mat2(cos(hall.z), -sin(hall.z), sin(hall.z), cos(hall.z)) * p;
  float x = abs(p.x) + .002;
  float r = length(p);
  vec2 wall = vec2(p.y / x + (p.x < 0. ? 40. : 0.), log2(x));
  float open = smoothstep(0., .5, slit * 1.9 - x - r * .3);
  float g = lane(wall, 9., 2.2, 3.) * 1.1 + lane(wall, 3.4, 1.5, 17.) * .55 + lane(wall, 27., 3.1, 41.) * .8;
  g *= smoothstep(0., .5, r) * (1. - smoothstep(1.4, 5., abs(p.y) / x) * .85);
  float edge = exp(-x * 26.) * exp(-abs(p.y) * 1.5);
  float glow = .02 / (r * r + .02);
  float v = clamp(g * open + edge * .9 * slit + glow * .5, 0., 1.6);
  vec3 c = ramp(clamp(v * .95 + .12, 0., 1.)) * v;
  c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 200.;
  color = vec4(max(c, 0.) * power, 0.);
}`;
