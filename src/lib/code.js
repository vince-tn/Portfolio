import { parse, papers, ramp, tones } from '../data/colours';
import { gather, single, warm } from './shaper';
import { random, sky } from './sky';

const LAG = 0.42;
const SPAN = 0.8;
const EDGE = 40;
const LINES = 84;
const GLYPHS = '01{}<>/;=+*#$[]';
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

const SHARED = `#version 300 es
precision highp float;
uniform vec3 tones[4];
uniform vec3 light;
vec3 ramp(float t) {
  vec3 c = mix(tones[0], tones[1], smoothstep(0., .36, t));
  c = mix(c, tones[2], smoothstep(.3, .7, t));
  return mix(c, tones[3], smoothstep(.66, .98, t));
}
vec3 facing(vec4 m) {
  vec2 n = m.ba * 2. - 1.;
  return vec3(n, sqrt(max(0., 1. - dot(n, n))));
}
float lit(vec3 n, float base) {
  return base + (max(0., dot(n, light)) - light.z) * .8;
}
`;

const FLY = `${SHARED}
layout(location = 0) in vec4 a;
layout(location = 1) in vec4 ca;
layout(location = 2) in vec4 b;
layout(location = 3) in vec4 cb;
layout(location = 4) in vec4 s;
uniform vec2 area, tilt, drift;
uniform vec4 box;
uniform float ratio, age, time, way, shaped, rain, busy, gate, burn, shown, stars;
uniform sampler2D map;
flat out vec3 tint;
flat out float ink;
flat out float glyph;
flat out vec4 spot;
float hash(float n) { return fract(sin(n * 91.345) * 47453.5453); }
void main() {
  float k = clamp((age - s.x * ${LAG}) / ${SPAN}, 0., 1.);
  float e = k * k * (3. - 2. * k);
  float moving = sin(3.14159 * k);
  vec3 p;
  float turned = e;
  float size = mix(a.w, b.w, e);
  if (way == 0.) {
    p = mix(a.xyz, b.xyz, e);
    p.xy += (vec2(s.z, s.x) - .5) * moving * 120.;
  } else {
    float whole = area.y + ${EDGE * 2}.;
    float far = (b.y - a.y) * way + whole;
    float y = a.y + way * e * far;
    float over = way > 0. ? step(area.y + ${EDGE}., y) : step(y, -${EDGE}.);
    p = vec3(mix(a.x, b.x, over), y - way * over * whole, mix(a.z, b.z, over));
    turned = over;
  }
  vec4 from = ca, to = cb;
  float head = 0.;
  if (shaped > .5) {
    vec2 uv = (b.xy - box.xy) / box.zw;
    vec4 m = texture(map, uv);
    float tone = lit(facing(m), cb.g);
    float column = floor(b.x / (b.w * .6));
    float fall = fract(b.y / area.y * 1.7 - time * (.07 + .13 * hash(column)) + hash(column + 7.));
    head = pow(fall, 11.) * rain * e;
    to.rgb = ramp(clamp(tone + head * .5 + (s.z - .5) * .1, 0., 1.));
    if (cb.r > .5) {
      float f = fract(s.z + time * (1.6 + s.x));
      p.y += f * box.w * .16;
      to = vec4(ramp(1. - f * .7), burn * (1. - f));
    }
  } else if (stars > .5) {
    to.rgb = ramp(.35 + cb.g * .65);
    to.a *= .55 + .45 * sin(time * (.4 + s.x) + s.z * 40.);
  }
  vec4 c = mix(from, to, turned);
  c.rgb = mix(c.rgb, ramp(.5 + s.z * .5), moving * .75);
  p.xy += tilt * p.z + drift;
  if (stars > .5) p.y = mod(p.y, area.y);
  if (gate > .001) {
    float side = s.y < .5 ? -1. : 1.;
    float high = fract(s.y * 2.) * 2. - 1.;
    float z = fract(s.w - time * .2);
    float d = .045 + z * z * 1.5;
    vec2 q = area * .5 + vec2(side * max(area.x, 560.) * .05, high * area.y * .13) / d;
    p.xy = mix(p.xy, q, gate);
    size = mix(size, clamp(3.4 / pow(d, .72), 3., 44.), gate);
    float bright = smoothstep(1., .55, z) * smoothstep(0., .06, z);
    vec4 g = vec4(ramp(hash(floor(s.y * ${LINES}.)) > .78 ? 1. : .25 + .55 * (1. - z)), bright);
    c = mix(c, g, gate);
    moving = max(moving, gate * .5);
  }
  float rate = mix(.25 + s.x * .8, 15., max(moving, busy * .7)) + head * 9.;
  float roll = hash(floor(time * rate + s.w * 61.) + s.z * 511.);
  glyph = stars > .5 ? (cb.r > .5 ? 15. : floor(s.z * 2.)) : roll < .74 ? floor(roll * 2.7027) : 2. + floor((roll - .74) * 49.9);
  if (busy > .01) p.x += (hash(floor(time * 18.) + floor(p.y / 14.)) - .5) * 22. * busy * step(.8, hash(floor(time * 9.) + floor(p.y / 14.) * 3.));
  ink = c.a * shown;
  tint = c.rgb;
  spot = shaped > .5 && cb.r < .5 ? vec4((p.xy - drift - box.xy) / box.zw, b.w / box.zw) : vec4(-1.);
  if (e < .98) spot.x = -1.;
  gl_Position = vec4(p.xy / area * vec2(2., -2.) + vec2(-1., 1.), 0., 1.);
  gl_PointSize = ink < .01 ? 0. : max(1., size * ratio);
  if (ink < .01) gl_Position = vec4(2., 2., 0., 1.);
}`;

const TYPE = `#version 300 es
precision mediump float;
flat in vec3 tint;
flat in float ink;
flat in float glyph;
flat in highp vec4 spot;
uniform sampler2D atlas;
uniform highp sampler2D map;
out vec4 color;
void main() {
  vec2 at = (vec2(mod(glyph, 4.), floor(glyph / 4.)) + gl_PointCoord) / 4.;
  float alpha = texture(atlas, at).a * ink;
  if (spot.x >= 0.) alpha *= smoothstep(.35, .65, texture(map, spot.xy + (gl_PointCoord - .5) * spot.zw).r);
  if (alpha < .01) discard;
  color = vec4(tint, 1.) * alpha;
}`;

const PLACE = `#version 300 es
precision highp float;
uniform vec2 area, drift;
uniform vec4 box;
out vec2 at;
void main() {
  at = vec2(gl_VertexID & 1, gl_VertexID >> 1);
  vec2 p = box.xy + at * box.zw + drift;
  gl_Position = vec4(p / area * vec2(2., -2.) + vec2(-1., 1.), 0., 1.);
}`;

const FILL = `${SHARED}
in vec2 at;
uniform sampler2D map;
uniform vec3 paper;
uniform float shown, fill, edge;
out vec4 color;
void main() {
  vec4 m = texture(map, at);
  float alpha = smoothstep(.4, .6, m.r) * shown;
  if (alpha < .004) discard;
  vec3 n = facing(m);
  vec3 c = mix(paper, ramp(clamp(lit(n, m.g), 0., 1.)), fill);
  float rim = pow(max(dot(normalize(n.xy + 1e-4), normalize(light.xy)), 0.), 5.) * smoothstep(.34, .02, n.z);
  c = mix(c, tones[3], rim * edge);
  color = vec4(c, 1.) * alpha;
}`;

const GLOW = `${SHARED}
in vec2 at;
uniform float power, slit;
out vec4 color;
void main() {
  vec2 p = at * 2. - 1.;
  float d = length(p);
  float fade = smoothstep(1., .1, d);
  float core = smoothstep(.052, .036, d);
  float halo = .016 / (d * d + .012) * fade * fade;
  vec2 q = slit > .5 ? p.yx : p;
  float streak = exp(-abs(q.y) * 120.) * exp(-abs(q.x) * 3.4) * .8 * fade;
  float g = halo * .42 + streak;
  vec3 c = mix(tones[2], vec3(1.), clamp(core + halo * .5, 0., 1.)) * g + vec3(core);
  c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 200. * step(.002, g);
  color = vec4(max(c, 0.) * power, core * power);
}`;

function program(gl, vertex, fragment) {
  const made = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(made, shader);
  }
  gl.linkProgram(made);
  return made;
}

async function finish(gl, made) {
  const early = gl.getExtension('KHR_parallel_shader_compile');
  while (early && !gl.isContextLost() && !gl.getProgramParameter(made, early.COMPLETION_STATUS_KHR)) {
    await new Promise((done) => setTimeout(done, 12));
  }
  if (!gl.getProgramParameter(made, gl.LINK_STATUS)) {
    for (const shader of gl.getAttachedShaders(made) || []) console.error(gl.getShaderInfoLog(shader));
    return null;
  }
  const at = {};
  const total = gl.getProgramParameter(made, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < total; i++) {
    const { name, type } = gl.getActiveUniform(made, i);
    at[name.replace('[0]', '')] = { where: gl.getUniformLocation(made, name), type };
  }
  const setters = {
    [gl.FLOAT]: (where, v) => gl.uniform1f(where, v),
    [gl.FLOAT_VEC2]: (where, v) => gl.uniform2fv(where, v),
    [gl.FLOAT_VEC3]: (where, v) => gl.uniform3fv(where, v),
    [gl.FLOAT_VEC4]: (where, v) => gl.uniform4fv(where, v),
    [gl.SAMPLER_2D]: (where, v) => gl.uniform1i(where, v)
  };
  return (values) => {
    gl.useProgram(made);
    for (const key in values) if (at[key]) setters[at[key].type](at[key].where, values[key]);
  };
}

function letters() {
  const cell = 64;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = cell * 4;
  const pen = canvas.getContext('2d');
  pen.font = `700 ${cell * 0.92}px 'Martian Mono', monospace`;
  pen.textAlign = 'center';
  pen.textBaseline = 'alphabetic';
  pen.fillStyle = '#fff';
  [...GLYPHS].forEach((glyph, i) => pen.fillText(glyph, ((i % 4) + 0.5) * cell, (Math.floor(i / 4) + 0.84) * cell));
  pen.beginPath();
  pen.arc(3.5 * cell, 3.5 * cell, cell * 0.44, 0, 7);
  pen.fill();
  return canvas;
}

async function painter(canvas) {
  await Promise.all([document.fonts.load("700 48px 'Martian Mono'", GLYPHS), new Promise((done) => setTimeout(done))]);
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, failIfMajorPerformanceCaveat: true, powerPreference: 'high-performance' });
  if (!gl) return null;
  const made = [program(gl, FLY, TYPE), program(gl, PLACE, FILL), program(gl, PLACE, GLOW)];
  const [type, fill, glow] = [await finish(gl, made[0]), await finish(gl, made[1]), await finish(gl, made[2])];
  if (!type || !fill || !glow) return null;
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  const texture = (unit, load, mip) => {
    const made = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, made);
    load();
    if (mip) gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return made;
  };
  texture(0, () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, letters()), true);
  const held = new Map();
  const plain = texture(1, () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)));
  const bind = (map) => {
    gl.activeTexture(gl.TEXTURE1);
    if (!map) return gl.bindTexture(gl.TEXTURE_2D, plain);
    if (!held.has(map)) {
      if (held.size > 8) {
        const [old, tex] = held.entries().next().value;
        gl.deleteTexture(tex);
        held.delete(old);
      }
      held.set(map, texture(1, () => {
        gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, map.width, map.height, 0, gl.RGBA, gl.UNSIGNED_BYTE, map.data);
      }));
    }
    gl.bindTexture(gl.TEXTURE_2D, held.get(map));
  };

  const bare = gl.createVertexArray();
  const group = (count, seeds) => {
    const layout = gl.createVertexArray();
    const buffers = [0, 1, 2, 3, 4].map(() => gl.createBuffer());
    gl.bindVertexArray(layout);
    buffers.forEach((buffer, i) => {
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, i === 4 ? seeds : count * (i % 2 ? 4 : 16), gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(i);
      if (i === 1 || i === 3) gl.vertexAttribPointer(i, 4, gl.UNSIGNED_BYTE, true, 0, 0);
      else gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 0, 0);
    });
    gl.bindVertexArray(null);
    return {
      load(values) {
        values.forEach((value, i) => {
          if (!value) return;
          gl.bindBuffer(gl.ARRAY_BUFFER, buffers[i]);
          gl.bufferSubData(gl.ARRAY_BUFFER, 0, value);
        });
      },
      draw(values, map) {
        bind(map);
        type({ atlas: 0, map: 1, shaped: map ? 1 : 0, box: [0, 0, 1, 1], drift: [0, 0], tilt: [0, 0], way: 0, rain: 0, busy: 0, gate: 0, burn: 0, stars: 0, shown: 1, age: 9, ...values });
        gl.bindVertexArray(layout);
        gl.drawArrays(gl.POINTS, 0, count);
      }
    };
  };

  return {
    gl,
    group,
    clear(paper) {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(...paper, 1);
      gl.clear(gl.COLOR_BUFFER_BIT);
    },
    body(values, map) {
      bind(map);
      fill({ map: 1, drift: [0, 0], edge: 0.9, ...values, fill: map.fill });
      gl.bindVertexArray(bare);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },
    glow(values) {
      glow({ drift: [0, 0], slit: 0, ...values });
      gl.bindVertexArray(bare);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
  };
}

function seeds(count) {
  const next = random(3);
  const values = new Float32Array(count * 4);
  const run = Math.ceil(count / LINES);
  let line = 0;
  let from = 0;
  for (let i = 0; i < count; i++) {
    if (i % run === 0) {
      line = next();
      from = next();
    }
    values.set([next(), line, next(), (from + (i % run) * (0.62 / run)) % 1], i * 4);
  }
  return values;
}

function start() {
  const holder = document.createElement('div');
  const small = Math.min(innerWidth, innerHeight) < 600;
  const count = small ? 4200 : 8200;
  const glyph = small ? 8.5 : 10.5;
  const seed = seeds(count);
  const look = { paper: 'space', colour: 'matrix' };
  let stops = tones(look);
  let paper = parse(papers.space[0]);
  let goal = { stops, paper };
  const space = { width: 1, height: 1 };
  let ratio = 1;
  let sharp = Math.min(devicePixelRatio, 2);

  let canvas = document.createElement('canvas');
  holder.append(canvas);
  let paint = null;
  let open = false;
  let main;
  let stars;
  let craft;

  const from = { b: new Float32Array(count * 4), cb: new Uint8Array(count * 4) };
  let now = { b: new Float32Array(count * 4), cb: new Uint8Array(count * 4), map: null, box: null, size: glyph };
  let old = null;
  let scene = null;
  let ticket = 0;
  let empty = true;
  let vessel = null;

  const t = { time: 0, age: 9, way: 0, gate: 0, gateGoal: 0, rain: 0, busy: 0, busyGoal: 0, burn: 0, lift: 0, speed: 0, rise: 0, sun: 0, cruise: 0, sky: 0, night: 1, veil: 0, hush: 0 };
  const lean = [0, 0];
  const leanGoal = [0, 0];
  let frame = 0;
  let last = 0;
  let drawn = 0;
  let lively = 0;
  let awake = 0;
  let slow = 0;
  let level = 0;
  let half = false;
  let timer = 0;

  const vector = () => {
    const angle = (now.map?.aim ?? -2.32) + lean[0] * 1.3 + Math.sin(t.time * 0.11) * 0.14;
    return [Math.cos(angle), Math.sin(angle) + lean[1] * 0.7];
  };
  const light = () => {
    const [x, y] = vector();
    const size = Math.hypot(x, y, 0.4);
    return [x / size, y / size, 0.4 / size];
  };

  const toneOf = (grid, i, sun) => {
    const { map, box, b, cb } = grid;
    if (!map) return null;
    const x = clamp(((b[i * 4] - box.left) / box.width) * map.width, 0, map.width - 1) | 0;
    const y = clamp(((b[i * 4 + 1] - box.top) / box.height) * map.height, 0, map.height - 1) | 0;
    const at = (y * map.width + x) * 4;
    const nx = map.data[at + 2] / 127.5 - 1;
    const ny = map.data[at + 3] / 127.5 - 1;
    const nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny));
    return cb[i * 4 + 1] / 255 + (Math.max(0, nx * sun[0] + ny * sun[1] + nz * sun[2]) - sun[2]) * 0.8;
  };

  const freeze = () => {
    const { b, cb, map } = now;
    const sun = light();
    const table = Array.from({ length: 33 }, (_, i) => ramp(stops, i / 32).map((v) => v * 255));
    const whole = space.height + EDGE * 2;
    for (let i = 0; i < count; i++) {
      const j = i * 4;
      let x;
      let y;
      let size;
      let alpha;
      let tone;
      if (t.gate > 0.5) {
        const side = seed[j + 1] < 0.5 ? -1 : 1;
        const high = ((seed[j + 1] * 2) % 1) * 2 - 1;
        const z = (((seed[j + 3] - t.time * 0.2) % 1) + 1) % 1;
        const d = 0.045 + z * z * 1.5;
        x = space.width / 2 + (side * Math.max(space.width, 560) * 0.05) / d;
        y = space.height / 2 + (high * space.height * 0.13) / d;
        size = clamp(3.4 / Math.pow(d, 0.72), 3, 44);
        alpha = clamp((1 - z) * 3, 0, 1) * 255;
        tone = 0.35 + 0.55 * (1 - z);
        from.b[j + 2] = 0;
      } else {
        const k = clamp((t.age - seed[j] * LAG) / SPAN, 0, 1);
        const e = k * k * (3 - 2 * k);
        let over = e;
        if (!t.way) {
          const mv = Math.sin(Math.PI * k) * 120;
          x = from.b[j] + (b[j] - from.b[j]) * e + (seed[j + 2] - 0.5) * mv;
          y = from.b[j + 1] + (b[j + 1] - from.b[j + 1]) * e + (seed[j] - 0.5) * mv;
        } else {
          y = from.b[j + 1] + t.way * e * ((b[j + 1] - from.b[j + 1]) * t.way + whole);
          over = (t.way > 0 ? y > space.height + EDGE : y < -EDGE) ? 1 : 0;
          x = over ? b[j] : from.b[j];
          y -= t.way * over * whole;
        }
        size = from.b[j + 3] + (b[j + 3] - from.b[j + 3]) * e;
        from.b[j + 2] += (b[j + 2] - from.b[j + 2]) * over;
        const plume = map && cb[j] > 128;
        alpha = from.cb[j + 3] + ((plume ? 0 : cb[j + 3]) - from.cb[j + 3]) * over;
        if (map) tone = over > 0.5 ? toneOf(now, i, sun) : null;
        else if (over > 0.5) for (let c = 0; c < 3; c++) from.cb[j + c] = cb[j + c];
      }
      from.b[j] = x;
      from.b[j + 1] = clamp(y + (t.gate > 0.5 ? 0 : -t.lift), -EDGE, space.height + EDGE);
      from.b[j + 3] = size;
      from.cb[j + 3] = alpha;
      if (tone != null) table[Math.round(clamp(tone, 0, 1) * 32)].forEach((v, c) => (from.cb[j + c] = v));
    }
  };

  const fit = () => {
    space.width = holder.clientWidth || innerWidth;
    space.height = holder.clientHeight || innerHeight;
    ratio = sharp;
    if (!paint) return;
    canvas.width = Math.round(space.width * ratio);
    canvas.height = Math.round(space.height * ratio);
    const { b, cb } = sky(space, small ? 150 : 380);
    stars.load([b, cb, b, cb]);
    placeShip();
  };

  const placeShip = async () => {
    const { map } = (await single('ship').catch(() => null)) || {};
    if (!paint || !map) return;
    const wide = small ? space.width * 0.52 : clamp(space.width * 0.25, 230, 460);
    const box = { left: 0, top: 0, width: wide, height: (wide * map.height) / map.width };
    const made = { box, map, b: new Float32Array(1100 * 4), cb: new Uint8Array(1100 * 4) };
    const next = random(17);
    for (let i = 0, tries = 0; i < 1100 && tries < 30000; tries++) {
      const x = next();
      const y = next();
      const at = (((y * map.height) | 0) * map.width + ((x * map.width) | 0)) * 4;
      if (map.data[at] < 128) continue;
      made.b.set([x * box.width, y * box.height, 0, small ? 4 : 5], i * 4);
      made.cb.set([0, map.data[at + 1], 0, 255], i * 4);
      i++;
    }
    craft.load([made.b, made.cb, made.b, made.cb]);
    vessel = made;
  };

  const stay = (seconds, quick = 0) => {
    const at = performance.now();
    awake = Math.max(awake, at + seconds * 1000);
    lively = Math.max(lively, at + quick * 1000);
    if (!frame && paint && !document.hidden) {
      last = at;
      frame = requestAnimationFrame(tick);
    }
  };

  const draw = () => {
    const { night } = t;
    const dark = night > 0.01;
    const rim = 0.4 + 0.55 * night;
    const area = [space.width, space.height];
    const base = { area, ratio, time: t.time, tones: stops.flat(), light: light(), paper };
    paint.clear(paper);
    if (dark) stars.draw({ ...base, stars: 1, tilt: lean.map((v) => v * 0.5), drift: [0, t.sky], shown: night * (1 - t.gate * 0.6) * (1 - t.hush * 0.6) });
    const { map, box } = now;
    const formed = clamp((t.age - 0.62) / 0.5, 0, 1);
    const [lx, ly] = vector();
    if (dark && t.gate > 0.01) {
      const reach = Math.max(area[0], area[1]) * 0.75;
      paint.glow({ ...base, box: [area[0] / 2 - reach, area[1] / 2 - reach, reach * 2, reach * 2], power: t.gate * 0.8 * night, slit: 1 });
    }
    if (dark && box && t.sun > 0.01) {
      const [dx, dy, dr] = map.disc || [0.5, 0.5, 0.4];
      const r = dr * box.width;
      const out = r * (0.5 + 0.53 * t.rise);
      const size = Math.hypot(lx, ly);
      const x = box.left + dx * box.width + (lx / size) * out;
      const y = box.top + dy * box.height + (ly / size) * out - t.lift;
      const reach = Math.max(area[0], area[1]) * (small ? 0.62 : 0.5);
      paint.glow({ ...base, box: [x - reach, y - reach, reach * 2, reach * 2], power: t.sun * night });
    }
    if (dark && vessel && t.cruise > 0.01) {
      const { box: hull } = vessel;
      const path = space.width + hull.width * 2;
      const x = space.width + hull.width * 0.2 - ((t.time * (small ? 11 : 19) + path * 0.42) % path);
      const y = space.height * (small ? 0.13 : 0.2) + Math.sin(t.time * 0.09) * 8;
      const values = { ...base, box: [0, 0, hull.width, hull.height], drift: [x, y], shown: t.cruise * night };
      paint.body({ ...values, edge: 0.4 }, vessel.map);
      craft.draw({ ...values, rain: 0 }, vessel.map);
    }
    if (old?.map && t.age < 0.3) paint.body({ ...base, box: old.place, drift: [0, 0], shown: 1 - t.age / 0.3, edge: rim }, old.map);
    const place = box ? [box.left, box.top, box.width, box.height] : [0, 0, 1, 1];
    if (map && formed > 0) paint.body({ ...base, box: place, drift: [0, -t.lift], shown: formed * (1 - t.gate), edge: rim }, map);
    if (t.veil < 0.99) main.draw({ ...base, shown: 1 - t.veil, box: place, drift: [0, -t.lift], tilt: lean, age: t.age, way: t.way, rain: t.rain, busy: t.busy, gate: t.gate, burn: t.burn }, map);
  };

  const giveUp = () => {
    cancelAnimationFrame(frame);
    frame = 0;
    paint.gl.getExtension('WEBGL_lose_context')?.loseContext();
    paint = null;
    ({ stops, paper } = goal);
    canvas = document.createElement('canvas');
    holder.replaceChildren(canvas);
    fit();
    if (scene) form(scene, true);
  };

  const ease = (key, goal, rate) => {
    t[key] += (goal - t[key]) * rate;
  };

  const tick = (at) => {
    frame = 0;
    if (!paint) return;
    const gap = Math.min(at - last, 100);
    const quick = at < lively || t.age < 1.4 || t.gate > 0.01 || t.speed > 0 || t.busy > 0.05;
    if ((!quick || half) && at - drawn < 30) {
      frame = requestAnimationFrame(tick);
      return;
    }
    last = at;
    const step = gap / 1000;
    const soft = 1 - Math.exp(-step * 5);
    t.time += step;
    t.age += step;
    if (t.gate > 0 && !t.gateGoal) t.gate = Math.max(0, t.gate - step * 60);
    ease('rain', scene?.type === 'wall' ? 0 : 1, soft);
    ease('busy', t.busyGoal, soft);
    ease('night', look.paper === 'space' ? 1 : 0, 1 - Math.exp(-step * 7));
    ease('hush', scene && !scene.ship ? 1 : 0, soft);
    ease('veil', scene?.type === 'wall' && t.age > 1.5 ? 1 : 0, 1 - Math.exp(-step * 9));
    const shift = 1 - Math.exp(-step * 7);
    stops = stops.map((stop, i) => stop.map((v, c) => v + (goal.stops[i][c] - v) * shift));
    paper = paper.map((v, c) => v + (goal.paper[c] - v) * shift);
    ease('rise', scene?.sun && t.age > 1 ? 1 : 0, 1 - Math.exp(-step * (scene?.sun ? 0.9 : 6)));
    ease('sun', scene?.sun && t.age > 0.9 ? 1 : 0, 1 - Math.exp(-step * (scene?.sun ? 1.4 : 9)));
    ease('cruise', scene?.ship && t.age > 1.1 ? 1 : 0, 1 - Math.exp(-step * (scene?.ship ? 1.2 : 9)));
    ease('sky', (scene?.rank || 0) * -70, 1 - Math.exp(-step * 2.6));
    lean[0] += (leanGoal[0] + (small ? Math.sin(t.time * 0.5) * 0.1 : 0) - lean[0]) * (1 - Math.exp(-step * 3.4));
    lean[1] += (leanGoal[1] - lean[1]) * (1 - Math.exp(-step * 3.4));
    if (t.speed > 0) {
      t.burn = Math.min(1, t.burn + step * 1.6);
      if (t.burn > 0.7) {
        t.speed += step * 520;
        t.lift += t.speed * step;
      }
      if (t.lift > space.height * 1.7) t.speed = 0;
    }
    draw();
    drawn = at;
    if (quick) slow = gap > (half ? 48 : 27) ? slow + (gap > 60 ? 3 : 1) : Math.max(0, slow - 0.4);
    if (slow > 14) {
      slow = 0;
      level++;
      if (sharp > 0.75) {
        sharp = Math.max(0.7, sharp * 0.74);
        fit();
        draw();
      } else if (!half) half = true;
      else return giveUp();
    }
    if (at < awake) frame = requestAnimationFrame(tick);
  };

  const still = (grid) => {
    canvas.width = Math.round(space.width * ratio);
    canvas.height = Math.round(space.height * ratio);
    const night = look.paper === 'space';
    const pen = canvas.getContext('2d');
    const css = (tone, alpha = 1) => `rgb(${ramp(stops, clamp(tone, 0, 1)).map((v) => Math.round(v * 255)).join(' ')} / ${alpha})`;
    pen.scale(ratio, ratio);
    pen.fillStyle = papers[look.paper][0];
    pen.fillRect(0, 0, space.width, space.height);
    if (night) {
      const { b, cb } = sky(space, small ? 120 : 280);
      for (let i = 0; i < b.length / 4; i++) {
        if (!cb[i * 4]) continue;
        pen.fillStyle = css(0.35 + (cb[i * 4 + 1] / 255) * 0.6, 0.7);
        pen.fillRect(b[i * 4], b[i * 4 + 1], b[i * 4 + 3] * 0.6, b[i * 4 + 3] * 0.6);
      }
    }
    const sun = light();
    const { map, box, b, cb } = grid;
    if (map && scene?.sun && night) {
      const [dx, dy, dr] = map.disc || [0.5, 0.5, 0.4];
      const x = box.left + (dx + sun[0] * dr * 1.08) * box.width;
      const y = box.top + dy * box.height + sun[1] * dr * 1.08 * box.width;
      const glow = pen.createRadialGradient(x, y, 0, x, y, box.width * 0.9);
      [[0, '#fff'], [0.035, '#fff'], [0.06, css(0.7, 0.5)], [0.3, css(0.6, 0.12)], [1, css(0.6, 0)]].forEach(([stop, tone]) => glow.addColorStop(stop, tone));
      pen.fillStyle = glow;
      pen.fillRect(0, 0, space.width, space.height);
    }
    const layer = document.createElement('canvas');
    layer.width = canvas.width;
    layer.height = canvas.height;
    const over = layer.getContext('2d');
    if (map) {
      const mask = document.createElement('canvas');
      mask.width = map.width;
      mask.height = map.height;
      const cut = new ImageData(map.width, map.height);
      for (let i = 0; i < map.width * map.height; i++) {
        const nx = map.data[i * 4 + 2] / 127.5 - 1;
        const ny = map.data[i * 4 + 3] / 127.5 - 1;
        const tone = map.data[i * 4 + 1] / 255 + (Math.max(0, nx * sun[0] + ny * sun[1] + Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny)) * sun[2]) - sun[2]) * 0.8;
        const c = ramp(stops, clamp(tone, 0, 1));
        for (let k = 0; k < 3; k++) cut.data[i * 4 + k] = (paper[k] + (c[k] - paper[k]) * map.fill) * 255;
        cut.data[i * 4 + 3] = map.data[i * 4];
      }
      mask.getContext('2d').putImageData(cut, 0, 0);
      over.scale(ratio, ratio);
      over.drawImage(mask, box.left, box.top, box.width, box.height);
      over.globalCompositeOperation = 'source-atop';
    } else over.scale(ratio, ratio);
    over.font = `700 ${grid.size * 0.92}px 'Martian Mono', monospace`;
    over.textAlign = 'center';
    over.textBaseline = 'middle';
    for (let i = 0; i < count; i++) {
      const j = i * 4;
      if (cb[j + 3] < 20 || (map && cb[j] > 128)) continue;
      over.fillStyle = map ? css(toneOf(grid, i, sun)) : `rgb(${cb[j]} ${cb[j + 1]} ${cb[j + 2]})`;
      over.fillText(seed[j + 2] < 0.74 ? (seed[j + 2] < 0.37 ? '0' : '1') : GLYPHS[2 + ((seed[j + 3] * 13) | 0)], b[j], b[j + 1]);
    }
    pen.setTransform(1, 0, 0, 1, 0, 0);
    pen.drawImage(layer, 0, 0);
  };

  const form = async (next, quiet = false) => {
    const mine = ++ticket;
    const before = scene;
    scene = next;
    clearTimeout(timer);
    if (!open) await opening;
    if (mine !== ticket) return false;
    let made = null;
    try {
      made = await gather(next, space, count, glyph);
    } catch (error) {
      console.error(error);
    }
    if (mine !== ticket) return false;
    if (!made) {
      next.onFormed?.();
      return false;
    }
    if (!paint) {
      now = made;
      still(made);
      if (!quiet) holder.animate({ opacity: [0, 1] }, 260);
      next.onFormed?.();
      return true;
    }
    const gated = t.gate > 0.5;
    if (!quiet || t.age < 1.3) freeze();
    if (now.map) old = { map: now.map, place: [now.box.left, now.box.top - t.lift, now.box.width, now.box.height] };
    now = made;
    main.load([from.b, from.cb, made.b, made.cb]);
    t.gate = t.gateGoal = 0;
    t.lift = t.speed = t.burn = t.veil = 0;
    t.way = quiet || gated || empty || !before || before.rank === next.rank ? 0 : before.rank < next.rank ? 1 : -1;
    t.age = quiet ? 9 : 0;
    if (!quiet && before?.rank !== next.rank) t.rise = 0;
    if (empty) setTimeout(warm, 1600, [['wall'], [innerWidth > innerHeight ? 'planets' : 'horizon'], ['rocket']]);
    empty = false;
    stay(75, quiet ? 0.3 : 2);
    if (next.onFormed) timer = setTimeout(next.onFormed, quiet ? 0 : 1080);
    return true;
  };

  const opening = (calm.matches ? Promise.resolve(null) : painter(canvas).catch(() => null)).then(async (made) => {
    paint = made;
    open = true;
    if (made) {
      main = made.group(count, seed);
      stars = made.group(small ? 150 : 380, seeds(small ? 150 : 380));
      craft = made.group(1100, seeds(1100));
      canvas.addEventListener('webglcontextlost', () => paint && giveUp());
    } else {
      await document.fonts.load("700 48px 'Martian Mono'", GLYPHS).catch(() => {});
      canvas = document.createElement('canvas');
      holder.replaceChildren(canvas);
      ratio = Math.min(devicePixelRatio, 2);
    }
    fit();
    if (t.gateGoal) stay(20, 20);
    return Boolean(made);
  });

  let wait = 0;
  addEventListener('resize', () => {
    clearTimeout(wait);
    wait = setTimeout(() => {
      fit();
      if (scene) form(scene, true);
    }, 120);
  });

  addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerType === 'touch') return;
      leanGoal[0] = clamp(e.clientX / space.width - 0.5, -0.5, 0.5) * 0.62;
      leanGoal[1] = clamp(e.clientY / space.height - 0.5, -0.5, 0.5) * 0.5;
      stay(75, 0.9);
    },
    { passive: true }
  );
  for (const kind of ['keydown', 'touchstart', 'wheel']) addEventListener(kind, () => stay(75), { passive: true });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      cancelAnimationFrame(frame);
      frame = 0;
    } else stay(75);
  });

  return {
    holder,
    look,
    fit,
    ready: () => Promise.all([opening, single('logo')]),
    show: form,
    tunnel() {
      t.gate = t.gateGoal = 1;
      stay(20, 20);
    },
    stir(on) {
      t.busyGoal = on ? 1 : 0;
      stay(75, on ? 25 : 1.5);
    },
    launch() {
      if (!paint || scene?.type !== 'rocket' || t.speed) return;
      t.speed = 1;
      stay(75, 6);
    },
    dress(change) {
      if (Object.keys(change).every((key) => look[key] === change[key])) return;
      Object.assign(look, change);
      goal = { stops: tones(look), paper: parse(papers[look.paper][0]) };
      if (!paint) ({ stops, paper } = goal);
      if (!paint && scene && open) still(now);
      stay(75, 1);
    },
    refit() {
      if (scene) form(scene, true);
    },
    get state() {
      return { still: open && !paint, level, ratio, age: t.age, gate: t.gate };
    }
  };
}

let shared;

export function code() {
  shared ??= start();
  return shared;
}
