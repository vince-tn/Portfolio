import { parse, papers, ramp, tones } from '../data/colours';
import { gather, single } from './shaper';
import { random, sky } from './sky';

const LAG = 0.7;
const SPAN = 1.5;
const LINES = 84;
const WAYS = ['flow', 'line', 'orbit', 'rain'];
const GLYPHS = '01{}<>/;=+*#$[]';
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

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

const FLY = `${SHARED}
layout(location = 0) in vec4 a;
layout(location = 1) in vec4 ca;
layout(location = 2) in vec4 b;
layout(location = 3) in vec4 cb;
layout(location = 4) in vec4 s;
uniform vec2 area, tilt, moveA, moveB;
uniform vec4 boxA, boxB;
uniform vec3 lightA, lightB;
uniform float way, ratio, time, turn, shapedA, shapedB, rain, busy, open, burn, shown, stars, cells;
uniform sampler2D mapA, mapB;
flat out vec3 tint;
flat out float ink;
flat out float glyph;
float hash(float n) { return fract(sin(n * 91.345) * 47453.5453); }
float soft(float k) { return k * k * (3. - 2. * k); }
float head = 0.;
vec4 dress(sampler2D map, vec4 box, vec3 light, inout vec4 p, vec4 c) {
  if (c.r > .5) {
    float f = fract(s.z + time * (1.6 + s.x));
    p.y += f * box.w * .16;
    return vec4(ramp(1. - f * .7), c.a * burn * (1. - f));
  }
  float tone = lit(facing(texture(map, (p.xy - box.xy) / box.zw)), c.g, light);
  float column = floor(p.x / (p.w * .6));
  float fall = pow(fract(p.y / area.y * 1.7 - time * (.07 + .13 * hash(column)) + hash(column + 7.)), 11.) * rain;
  head = max(head, fall);
  return vec4(ramp(clamp(tone + fall * .5 + (s.z - .5) * .1, 0., 1.)), c.a);
}
void main() {
  float late = way > 2.5 ? mix(1. - clamp((b.y - boxB.y) / boxB.w, 0., 1.), s.x, .3) : mix(clamp(1. - a.y / area.y, 0., 1.), s.x, .22);
  float k = way > .5 && way < 1.5 ? turn : clamp(turn * ${1.7} - late * ${LAG}, 0., 1.);
  float e = soft(k);
  float moving = sin(3.14159 * k);
  vec4 pa = a, pb = b, from = ca, to = cb;
  if (shapedA > .5 && k < 1.) from = dress(mapA, boxA, lightA, pa, ca);
  if (shapedB > .5 && k > 0.) to = dress(mapB, boxB, lightB, pb, cb);
  if (stars > .5) {
    from.rgb = ramp(.35 + ca.g * .65);
    from.a *= .55 + .45 * sin(time * (.4 + s.x) + s.z * 40.);
  }
  vec4 c = mix(from, to, e);
  vec2 qa = pa.xy + moveA + tilt * pa.z;
  vec2 qb = pb.xy + moveB + tilt * pb.z;
  vec2 p = mix(qa, qb, e);
  float size = mix(pa.w, pb.w, e);
  float reach = min(area.x, area.y) * .001;
  if (way < .5) {
    p += vec2(sin(p.y * .0056 / reach + time * .5 + s.y * 2.4), cos(p.x * .0049 / reach - time * .4 + s.y * 2.4)) * moving * (74. + 18. * s.z) * reach;
    p += (vec2(s.z, s.x) - .5) * moving * 18. * reach;
  } else if (way < 1.5) {
    float shut = soft(clamp(turn * 2.5 - s.x * .25, 0., 1.));
    float slide = soft(clamp((turn - .42) / .36, 0., 1.));
    float wake = soft(clamp((turn - .8) / .2, 0., 1.));
    vec2 mid = vec2(mix(qa.x, area.x * (.5 + (s.z - .5) * 1.1), shut), mix(qa.y, area.y * .5, shut));
    vec2 slot = vec2(mix(boxB.x + boxB.z * s.z + moveB.x, qb.x, wake), mix(boxB.y + boxB.w * .5 + moveB.y, qb.y, wake));
    p = mix(mid, slot, slide);
    float line = shut * (1. - wake);
    size = mix(mix(pa.w, pb.w, wake), 5. + 3. * s.w, line);
    c = mix(mix(from, to, wake), vec4(tones[3], 1.), line);
    moving = line;
  } else if (way < 2.5) {
    vec2 ma = boxA.xy + boxA.zw * .5 + moveA, mb = boxB.xy + boxB.zw * .5 + moveB;
    vec2 q = mix(qa - ma, qb - mb, e) + normalize(vec2(s.z, s.x) - .5 + 1e-4) * moving * (s.w < .3 ? 150. * s.w : s.w < .72 ? 250. + 90. * s.y : 400. + 60. * s.y) * reach;
    float spin = 6.28318 * e;
    q = mat2(cos(spin), sin(spin), -sin(spin), cos(spin)) * q;
    q.y *= 1. - moving * .72;
    p = mix(mix(ma, mb, e), area * .5, moving * .7) + mat2(.94, -.34, .34, .94) * q * moving + q * (1. - moving);
  } else {
    float drop = k * k * (1.6 - .6 * k);
    float column = max(6., pb.w * .62);
    p = vec2(mix(qa.x, qb.x, soft(min(k * 2.4, 1.))), mix(qa.y, qb.y, drop));
    p.x = mix(p.x, (floor(p.x / column) + .5) * column, moving);
    c.rgb = mix(c.rgb, ramp(.3 + .7 * pow(s.x, 3.)), moving * .7);
  }
  if (stars > .5) p.y = mod(p.y, area.y);
  float gate = 0.;
  if (open < .999) {
    gate = 1. - soft(clamp(open * ${1.7} - s.x * ${LAG}, 0., 1.));
    float side = s.y < .5 ? -1. : 1.;
    float high = fract(s.y * 2.) * 2. - 1.;
    float z = fract(s.w - time * .2);
    float d = .045 + z * z * 1.5;
    vec2 q = area * .5 + vec2(side * max(area.x, 560.) * .05, high * area.y * .13) / d;
    p = mix(p, q, gate);
    size = mix(size, clamp(3.4 / pow(d, .72), 3., 44.), gate);
    float bright = smoothstep(1., .55, z) * smoothstep(0., .06, z);
    c = mix(c, vec4(ramp(hash(floor(s.y * ${LINES}.)) > .78 ? 1. : .25 + .55 * (1. - z)), bright), gate);
    moving = max(moving, gate * .5);
  }
  float rate = mix(.25 + s.x * .8, 7., max(moving, busy)) + head * 9.;
  float roll = hash(floor(time * rate + s.w * 61.) + s.z * 511.);
  glyph = stars > .5 ? (ca.r > .5 ? 15. : floor(s.z * 2.)) : roll < .74 ? floor(roll * 2.7027) : 2. + floor((roll - .74) * 49.9);
  if (busy > .01) p.x += (hash(floor(time * 18.) + floor(p.y / 14.)) - .5) * 22. * busy * step(.8, hash(floor(time * 9.) + floor(p.y / 14.) * 3.));
  ink = c.a * shown;
  tint = c.rgb;
  if (cells > .5 && !(k < .01 && shapedA > .5 && ca.r < .5) && !(k > .99 && shapedB > .5 && cb.r < .5)) ink = 0.;
  gl_Position = vec4(p / area * vec2(2., -2.) + vec2(-1., 1.), 0., 1.);
  gl_PointSize = ink < .01 ? 0. : max(1., size * ratio);
  if (ink < .01) gl_Position = vec4(2., 2., 0., 1.);
}`;

const TYPE = `#version 300 es
precision mediump float;
flat in vec3 tint;
flat in float ink;
flat in float glyph;
uniform sampler2D atlas;
uniform highp float cells;
uniform vec3 paper;
out vec4 color;
void main() {
  if (cells > .5) {
    vec2 q = abs(gl_PointCoord - .5);
    if (q.x > .31 || q.y > .48) discard;
    color = vec4(paper, 1.) * ink;
    return;
  }
  vec2 at = (vec2(mod(glyph, 4.), floor(glyph / 4.)) + gl_PointCoord) / 4.;
  float alpha = texture(atlas, at).a * ink;
  if (alpha < .01) discard;
  color = vec4(tint, 1.) * alpha;
}`;

const PLACE = `#version 300 es
precision highp float;
uniform vec2 area;
uniform vec4 box;
out vec2 at;
void main() {
  at = vec2(gl_VertexID & 1, gl_VertexID >> 1);
  vec2 p = box.xy + at * box.zw;
  gl_Position = vec4(p / area * vec2(2., -2.) + vec2(-1., 1.), 0., 1.);
}`;

const GLOW = `${SHARED}
in vec2 at;
uniform float power, slit, core;
out vec4 color;
void main() {
  vec2 p = at * 2. - 1.;
  float d = length(p);
  float fade = smoothstep(1., .1, d);
  float ball = smoothstep(.052, .036, d) * core;
  float halo = .016 / (d * d + .012) * fade * fade * mix(.35, 1., core);
  vec2 q = slit > .5 ? p.yx : p;
  float streak = exp(-abs(q.y) * 120.) * exp(-abs(q.x) * 3.4) * .8 * fade;
  float g = halo * .42 + streak;
  vec3 c = mix(tones[2], vec3(1.), clamp(ball + halo * .5, 0., 1.)) * g + vec3(ball);
  c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 200. * step(.002, g);
  color = vec4(max(c, 0.) * power, ball * power);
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
  const made = [program(gl, FLY, TYPE), program(gl, PLACE, GLOW)];
  const [type, glow] = [await finish(gl, made[0]), await finish(gl, made[1])];
  if (!type || !glow) return null;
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
  const bind = (unit, map) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    if (!map) return gl.bindTexture(gl.TEXTURE_2D, plain);
    if (!held.has(map)) {
      if (held.size > 11) {
        const [old, tex] = held.entries().next().value;
        gl.deleteTexture(tex);
        held.delete(old);
      }
      held.set(map, texture(unit, () => {
        gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, map.width, map.height, 0, gl.RGBA, gl.UNSIGNED_BYTE, map.data);
      }));
    }
    gl.bindTexture(gl.TEXTURE_2D, held.get(map));
  };

  const bare = gl.createVertexArray();
  const buffer = (data) => {
    const made = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, made);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    return made;
  };
  const group = (count, seeds) => {
    const chance = buffer(seeds);
    const layouts = new Map();
    const layout = (a, b) => {
      const key = `${a.id} ${b.id}`;
      if (layouts.has(key)) return layouts.get(key);
      const made = gl.createVertexArray();
      gl.bindVertexArray(made);
      [a.b, a.cb, b.b, b.cb, chance].forEach((part, i) => {
        gl.bindBuffer(gl.ARRAY_BUFFER, part);
        gl.enableVertexAttribArray(i);
        if (i === 1 || i === 3) gl.vertexAttribPointer(i, 4, gl.UNSIGNED_BYTE, true, 0, 0);
        else gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 0, 0);
      });
      layouts.set(key, made);
      return made;
    };
    let ids = 0;
    return {
      slot() {
        const own = { id: ++ids, b: buffer(count * 16), cb: buffer(count * 4) };
        own.load = (grid) => {
          for (const key of ['b', 'cb']) {
            gl.bindBuffer(gl.ARRAY_BUFFER, own[key]);
            gl.bufferSubData(gl.ARRAY_BUFFER, 0, grid[key]);
          }
          return own;
        };
        return own;
      },
      draw(values, a, b = a, first = null, second = first) {
        bind(1, first);
        bind(2, second);
        type({ atlas: 0, mapA: 1, mapB: 2, shapedA: first ? 1 : 0, shapedB: second ? 1 : 0, way: 0, boxA: [0, 0, 1, 1], boxB: [0, 0, 1, 1], moveA: [0, 0], moveB: [0, 0], tilt: [0, 0], turn: 0, rain: 0, busy: 0, open: 1, burn: 0, stars: 0, cells: 0, shown: 1, ...values });
        gl.bindVertexArray(layout(a, b));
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
    glow(values) {
      glow({ slit: 0, core: 1, ...values });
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
  const prints = document.createElement('div');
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
  let known = false;
  let main;
  let stars;
  let craft;
  let night;
  let hull;
  let vessel = null;

  const scenes = new Map();
  let order = [];
  let change = null;

  const t = { time: 0, open: 1, opening: false, at: -1, rain: 1, busy: 0, busyGoal: 0, burn: 0, lift: 0, speed: 0, sun: 0, cruise: 0, night: 1, hush: 0 };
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
  let paused = false;

  const vector = (map) => {
    const angle = (map?.aim ?? -2.32) + lean[0] * 1.3 + Math.sin(t.time * 0.11) * 0.14;
    return [Math.cos(angle), Math.sin(angle) + lean[1] * 0.7];
  };
  const light = (map) => {
    const [x, y] = vector(map);
    const size = Math.hypot(x, y, 0.4);
    return [x / size, y / size, 0.4 / size];
  };

  const goalAt = () => {
    const y = scrollY;
    for (let i = 0; i < order.length - 1; i++) {
      const { leave } = order[i];
      const { arrive } = order[i + 1];
      if (y <= leave) return i;
      if (y < arrive) return i + (y - leave) / (arrive - leave);
    }
    return Math.max(0, order.length - 1);
  };

  const measure = () => {
    const y = scrollY;
    const tall = innerHeight;
    order = [...scenes.values()].filter((scene) => scene.section());
    for (const scene of order) {
      const spec = scene.spec();
      const own = section(scene, y);
      const parts = spec.tiles ? spec.tiles() : [spec.stage.current];
      const boxes = parts.map((el) => el.getBoundingClientRect());
      const top = Math.min(...boxes.map((box) => box.top)) + y;
      const bottom = Math.max(...boxes.map((box) => box.bottom)) + y;
      scene.top = clamp((top + bottom) / 2 - tall / 2, own.top, Math.max(own.top, own.bottom - tall));
      scene.parts = boxes.map(({ left, right, width, height, top: high }) => {
        const from = high + y - scene.top;
        return { left, right, width, height, top: from, bottom: from + height };
      });
      scene.shape = scene.parts.map((box) => [box.left, box.top, box.width, box.height].map(Math.round)).join();
    }
    order.sort((a, b) => a.top - b.top);
    order.forEach((scene, i) => {
      scene.leave = scene.top + tall * (scene.spec().hold ?? 0.08);
      scene.arrive = Math.max(scene.top - tall * 0.06, (order[i - 1]?.leave ?? -tall) + tall * 0.3);
    });
  };
  const section = (scene, y) => {
    const box = scene.section().getBoundingClientRect();
    return { top: box.top + y, bottom: box.bottom + y };
  };

  const tell = () => {
    const at = paint ? t.at : 0;
    order.forEach((scene, i) => {
      const shown = !paint ? 1 : scene.grid && t.open > 0.98 ? 1 - smooth(0.02, 0.24, Math.abs(at - i)) : 0;
      if (Math.abs((scene.told ?? -1) - shown) < 0.004 && (scene.told === shown || (shown > 0 && shown < 1))) return;
      scene.told = shown;
      scene.spec().show?.(shown);
    });
  };

  const fit = () => {
    const { width, height } = space;
    space.width = document.documentElement.clientWidth;
    space.height = holder.clientHeight || innerHeight;
    ratio = sharp;
    if (paint) {
      canvas.width = Math.round(space.width * ratio);
      canvas.height = Math.round(space.height * ratio);
      if (width !== space.width || height !== space.height) {
        night.load(sky(space, small ? 150 : 380));
        placeShip();
      }
    }
    return width !== space.width || height !== space.height;
  };

  const placeShip = async () => {
    const wide = small ? space.width * 0.72 : clamp(space.width * 0.36, 300, 760);
    const made = await gather({ type: 'ship', box: { left: 0, top: 0, width: wide, height: wide * 0.15 } }, space, 1100, small ? 6.6 : 8.6).catch(() => null);
    if (!paint || !made) return;
    hull.load(made);
    vessel = made;
    stay(1);
  };

  const stay = (seconds, quick = 0) => {
    const at = performance.now();
    awake = Math.max(awake, at + seconds * 1000);
    lively = Math.max(lively, at + quick * 1000);
    if (!frame && paint && !paused && !document.hidden) {
      last = at;
      frame = requestAnimationFrame(tick);
    }
  };

  const pair = () => {
    if (change) {
      const { scene, slot, grid, age } = change;
      return { a: { ...scene, slot, grid }, b: scene, turn: age / SPAN };
    }
    const at = clamp(t.at, 0, order.length - 1);
    const i = Math.min(Math.floor(at), Math.max(0, order.length - 2));
    const a = order[i];
    const b = order[i + 1] || a;
    if (!a?.grid && !b?.grid) return null;
    if (!a.grid) return { a: b, b, turn: 1 };
    if (!b.grid) return { a, b: a, turn: 0 };
    return { a, b, turn: a === b ? 0 : at - i };
  };

  const draw = () => {
    const dark = t.night > 0.01;
    const area = [space.width, space.height];
    const y = scrollY;
    const base = { area, ratio, time: t.time, tones: stops.flat(), paper };
    const gate = 1 - t.open;
    paint.clear(paper);
    if (dark) stars.draw({ ...base, stars: 1, tilt: lean.map((v) => v * 0.5), moveA: [0, (-y * 0.14) % area[1]], shown: t.night * (1 - gate * 0.6) * (1 - t.hush * 0.6) }, night);
    if (dark && gate > 0.01) {
      const reach = Math.max(...area) * 0.75;
      paint.glow({ ...base, box: [area[0] / 2 - reach, area[1] / 2 - reach, reach * 2, reach * 2], power: gate * 0.8 * t.night, slit: 1 });
    }
    const set = pair();
    if (!set) return;
    const near = set.turn > 0.5 ? set.b : set.a;
    if (dark && near.grid.box && t.sun > 0.01) {
      const { map, box } = near.grid;
      const [lx, ly] = vector(map);
      const [dx, dy, dr] = map.disc || [0.5, 0.5, 0.4];
      const out = dr * box.width * (0.5 + 0.53 * t.sun);
      const size = Math.hypot(lx, ly);
      const x = box.left + dx * box.width + (lx / size) * out;
      const high = box.top + dy * box.height + (ly / size) * out + near.top - y;
      const reach = Math.max(...area) * (small ? 0.62 : 0.5);
      paint.glow({ ...base, box: [x - reach, high - reach, reach * 2, reach * 2], power: t.sun * t.night });
    }
    if (dark && vessel && t.cruise > 0.01) {
      const { box, map } = vessel;
      const path = space.width + box.width * 2;
      const x = space.width + box.width * 0.2 - ((t.time * (small ? 11 : 19) + path * 0.42) % path);
      const high = space.height * (small ? 0.13 : 0.2) + Math.sin(t.time * 0.09) * 8 - y;
      const values = { ...base, boxA: [0, 0, box.width, box.height], moveA: [x, high], lightA: light(map), shown: t.cruise * t.night };
      craft.draw({ ...values, cells: 1 }, hull, hull, map, null);
      craft.draw(values, hull, hull, map, null);
    }
    const side = ({ grid: { box, map }, top, id }) => [box ? [box.left, box.top, box.width, box.height] : [0, 0, 1, 1], [0, top - y - (id === 'contact' ? t.lift : 0)], light(map)];
    const [boxA, moveA, lightA] = side(set.a);
    const [boxB, moveB, lightB] = side(set.b);
    const way = change ? 0 : WAYS.indexOf(set.b.spec().enter || 'flow');
    if (dark && way === 1 && t.open > 0.98) {
      const line = smooth(0.2, 0.45, set.turn) * (1 - smooth(0.78, 0.98, set.turn));
      const slide = smooth(0.42, 0.78, set.turn);
      const wide = area[0] * 1.5 + (boxB[2] * 2.4 - area[0] * 1.5) * slide;
      const high = area[1] / 2 + (boxB[1] + boxB[3] / 2 + moveB[1] - area[1] / 2) * slide;
      const x = area[0] / 2 + (boxB[0] + boxB[2] / 2 - area[0] / 2) * slide;
      if (line > 0.01) paint.glow({ ...base, box: [x - wide / 2, high - wide / 2, wide, wide], power: line * 0.7 * t.night, core: 0 });
    }
    const shown = 1 - Math.max(...[[set.a, set.turn], [set.b, 1 - set.turn]].map(([scene, away]) => (scene.spec().covers && t.open > 0.98 ? 1 - smooth(0.02, 0.2, away) : 0)));
    if (shown < 0.01) return;
    const values = { ...base, boxA, boxB, moveA, moveB, lightA, lightB, turn: set.turn, way, tilt: lean, rain: t.rain, busy: t.busy, open: t.open, burn: t.burn, shown };
    if (dark && t.open > 0.98 && (set.turn < 0.4 || set.turn > 0.6)) main.draw({ ...values, cells: 1 }, set.a.slot, set.b.slot, set.a.grid.map, set.b.grid.map);
    main.draw(values, set.a.slot, set.b.slot, set.a.grid.map, set.b.grid.map);
  };

  const giveUp = () => {
    cancelAnimationFrame(frame);
    frame = 0;
    paint.gl.getExtension('WEBGL_lose_context')?.loseContext();
    paint = null;
    change = null;
    ({ stops, paper } = goal);
    canvas = document.createElement('canvas');
    holder.replaceChildren(canvas);
    ratio = Math.min(devicePixelRatio, 1.5);
    fit();
    print();
  };

  const ease = (key, to, rate) => {
    t[key] += (to - t[key]) * rate;
  };

  const tick = (at) => {
    frame = 0;
    if (!paint || paused) return;
    const gap = Math.min(at - last, 100);
    const quick = at < lively || change || t.opening || t.open < 0.99 || t.speed > 0 || t.busy > 0.05;
    if ((!quick || half) && at - drawn < 30) {
      frame = requestAnimationFrame(tick);
      return;
    }
    last = at;
    const step = gap / 1000;
    const soft = 1 - Math.exp(-step * 5);
    t.time += step;
    const to = goalAt();
    if (t.at < 0) t.at = Math.round(to);
    if (change) {
      change.age += step;
      if (change.age >= SPAN) {
        const { scene, next } = change;
        change = null;
        if (next) turn(scene, next);
      }
    } else if (Math.abs(to - t.at) > 0.0005) {
      ease('at', to, 1 - Math.exp(-step * 9));
      lively = Math.max(lively, at + 200);
    } else t.at = to;
    if (t.opening) {
      t.open = Math.min(1, t.open + step / 1.7);
      if (t.open === 1) t.opening = false;
    }
    const near = order[Math.round(t.at)];
    const spec = near?.spec() || {};
    const close = near?.grid ? 1 - smooth(0.04, 0.4, Math.abs(t.at - Math.round(t.at))) : 0;
    const clear = t.open > 0.75 ? 1 : 0;
    ease('busy', t.busyGoal, soft);
    ease('night', look.paper === 'space' ? 1 : 0, 1 - Math.exp(-step * 7));
    ease('hush', spec.ship ? 1 - close : 1, soft);
    const shift = 1 - Math.exp(-step * 7);
    stops = stops.map((stop, i) => stop.map((v, c) => v + (goal.stops[i][c] - v) * shift));
    paper = paper.map((v, c) => v + (goal.paper[c] - v) * shift);
    const sunny = spec.sun && !change ? close * clear : 0;
    ease('sun', sunny, 1 - Math.exp(-step * (sunny > t.sun ? 1.6 : 7)));
    const cruising = spec.ship ? close * clear : 0;
    ease('cruise', cruising, 1 - Math.exp(-step * (cruising > t.cruise ? 1.4 : 9)));
    lean[0] += (leanGoal[0] + (small ? Math.sin(t.time * 0.5) * 0.1 : 0) - lean[0]) * (1 - Math.exp(-step * 3.4));
    lean[1] += (leanGoal[1] - lean[1]) * (1 - Math.exp(-step * 3.4));
    if (t.speed > 0) {
      t.burn = Math.min(1, t.burn + step * 1.6);
      if (t.burn > 0.7) {
        t.speed += step * 520;
        t.lift += t.speed * step;
      }
      if (t.lift > space.height * 1.7) t.speed = 0;
    } else if (t.lift && near?.id !== 'contact') t.lift = t.burn = 0;
    draw();
    tell();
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

  const toneOf = ({ map, box, b, cb }, i, sun) => {
    const x = clamp(((b[i * 4] - box.left) / box.width) * map.width, 0, map.width - 1) | 0;
    const y = clamp(((b[i * 4 + 1] - box.top) / box.height) * map.height, 0, map.height - 1) | 0;
    const at = (y * map.width + x) * 4;
    const nx = map.data[at + 2] / 127.5 - 1;
    const ny = map.data[at + 3] / 127.5 - 1;
    const nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny));
    const flat = Math.hypot(sun[0], sun[1]) * (Math.hypot(nx, ny) + 1e-4);
    const rim = Math.pow(Math.max(0, (nx * sun[0] + ny * sun[1]) / flat), 5) * clamp((0.4 - nz) / 0.35, 0, 1);
    return cb[i * 4 + 1] / 255 + (Math.max(0, nx * sun[0] + ny * sun[1] + nz * sun[2]) - sun[2]) * 0.8 + rim * 0.4;
  };

  const css = (tone, alpha = 1) => `rgb(${ramp(stops, clamp(tone, 0, 1)).map((v) => Math.round(v * 255)).join(' ')} / ${alpha})`;

  const sheet = (own, height) => {
    own.width = Math.round(space.width * ratio);
    own.height = Math.round(height * ratio);
    const pen = own.getContext('2d');
    pen.scale(ratio, ratio);
    return pen;
  };

  const heaven = () => {
    const pen = sheet(canvas, space.height);
    pen.fillStyle = papers[look.paper][0];
    pen.fillRect(0, 0, space.width, space.height);
    if (look.paper !== 'space') return;
    const { b, cb } = sky(space, small ? 120 : 280);
    for (let i = 0; i < b.length / 4; i++) {
      if (!cb[i * 4]) continue;
      pen.fillStyle = css(0.35 + (cb[i * 4 + 1] / 255) * 0.6, 0.7);
      pen.fillRect(b[i * 4], b[i * 4 + 1], b[i * 4 + 3] * 0.6, b[i * 4 + 3] * 0.6);
    }
  };

  const still = ({ grid, spec, top, id }) => {
    let own = prints.querySelector(`[data-of="${id}"]`);
    if (!grid?.map || spec().covers) return own?.remove();
    if (!own) {
      own = document.createElement('canvas');
      own.dataset.of = id;
      prints.append(own);
      if (!calm.matches) own.animate({ opacity: [0, 1] }, 300);
    }
    const dark = look.paper === 'space';
    const { map, box, b, cb, size } = grid;
    const tall = Math.max(space.height, box.top + box.height + 20);
    Object.assign(own.style, { top: `${top}px`, width: `${space.width}px`, height: `${tall}px` });
    const pen = sheet(own, tall);
    const sun = light(map);
    if (spec().sun && dark) {
      const [dx, dy, dr] = map.disc || [0.5, 0.5, 0.4];
      const x = box.left + (dx + sun[0] * dr * 1.08) * box.width;
      const y = box.top + dy * box.height + sun[1] * dr * 1.08 * box.width;
      const glow = pen.createRadialGradient(x, y, 0, x, y, box.width * 0.9);
      [[0, '#fff'], [0.035, '#fff'], [0.06, css(0.7, 0.5)], [0.3, css(0.6, 0.12)], [1, css(0.6, 0)]].forEach(([stop, tone]) => glow.addColorStop(stop, tone));
      pen.fillStyle = glow;
      pen.fillRect(0, 0, space.width, tall);
    }
    pen.font = `700 ${size * 0.92}px 'Martian Mono', monospace`;
    pen.textAlign = 'center';
    pen.textBaseline = 'middle';
    const marks = [];
    for (let j = 0; j < count * 4; j += 4) if (cb[j + 3] > 20 && cb[j] < 128) marks.push(j);
    if (dark) {
      pen.fillStyle = papers.space[0];
      for (const j of marks) pen.fillRect(b[j] - b[j + 3] * 0.31, b[j + 1] - b[j + 3] * 0.48, b[j + 3] * 0.62, b[j + 3] * 0.96);
    }
    for (const j of marks) {
      pen.fillStyle = css(toneOf(grid, j / 4, sun));
      pen.fillText(seed[j + 2] < 0.74 ? (seed[j + 2] < 0.37 ? '0' : '1') : GLYPHS[2 + ((seed[j + 3] * 13) | 0)], b[j], b[j + 1]);
    }
  };

  const print = () => {
    heaven();
    order.forEach(still);
    tell();
  };

  const turn = (scene, made) => {
    const { slot, grid } = scene;
    scene.slot = (scene.spare || main.slot()).load(made);
    scene.spare = slot;
    scene.grid = made;
    change = { scene, slot, grid, age: 0 };
    stay(75, 2);
  };

  const build = async (scene, moving) => {
    const mine = (scene.ticket = (scene.ticket || 0) + 1);
    await opened;
    if (mine !== scene.ticket || !scenes.has(scene.id)) return;
    const { type, value, sit, sink } = scene.spec();
    scene.built = scene.shape;
    let made = null;
    try {
      made = await gather({ type, value, sit, sink, parts: scene.parts }, space, count, glyph);
    } catch (error) {
      console.error(error);
    }
    if (mine !== scene.ticket || !made) return;
    if (!paint) {
      scene.grid = made;
      still(scene);
      tell();
      return;
    }
    if (moving && change?.scene === scene) change.next = made;
    else if (moving && scene.grid && Math.abs(t.at - order.indexOf(scene)) < 0.5) turn(scene, made);
    else {
      if (change?.scene === scene) change = null;
      scene.slot = (scene.slot || main.slot()).load(made);
      scene.grid = made;
    }
    stay(75, 0.4);
  };

  let pending = 0;
  const review = (moving) => {
    cancelAnimationFrame(pending);
    pending = requestAnimationFrame(() => {
      const resized = known && fit();
      measure();
      if (!paint && known && resized) heaven();
      const y = goalAt();
      const work = order.map((scene, i) => [scene, Math.abs(i - y)]).filter(([scene]) => scene.built !== scene.shape || resized);
      work.sort((a, b) => a[1] - b[1]).forEach(([scene]) => build(scene, moving === true && !resized));
      if (!paint && known) prints.childNodes.forEach((own) => (own.style.top = `${scenes.get(own.dataset.of)?.top ?? 0}px`));
      stay(75, 0.4);
    });
  };
  const watch = new ResizeObserver(() => review());

  const opened = (calm.matches ? Promise.resolve(null) : painter(canvas).catch(() => null)).then(async (made) => {
    paint = made;
    known = true;
    if (made) {
      main = made.group(count, seed);
      stars = made.group(small ? 150 : 380, seeds(small ? 150 : 380));
      craft = made.group(1100, seeds(1100));
      night = stars.slot();
      hull = craft.slot();
      canvas.addEventListener('webglcontextlost', () => paint && giveUp());
    } else {
      await document.fonts.load("700 48px 'Martian Mono'", GLYPHS).catch(() => {});
      canvas = document.createElement('canvas');
      holder.replaceChildren(canvas);
      ratio = sharp = Math.min(devicePixelRatio, 1.5);
    }
    fit();
    if (!made) heaven();
    if (t.open < 1) stay(20, 20);
    return Boolean(made);
  });

  let wait = 0;
  addEventListener('resize', () => {
    clearTimeout(wait);
    wait = setTimeout(review, 140);
  });
  addEventListener('scroll', () => stay(75, 0.3), { passive: true });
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
  for (const kind of ['keydown', 'touchstart']) addEventListener(kind, () => stay(75), { passive: true });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      cancelAnimationFrame(frame);
      frame = 0;
    } else stay(75);
  });

  return {
    holder,
    prints,
    look,
    review,
    watch: (el) => watch.observe(el),
    join(id, spec) {
      const scene = { id, spec, section: () => document.getElementById(id), grid: null };
      scenes.set(id, scene);
      review();
      return () => {
        scenes.delete(id);
        if (change?.scene === scene) change = null;
        prints.querySelector(`[data-of="${id}"]`)?.remove();
        review();
      };
    },
    alter(id) {
      const scene = scenes.get(id);
      if (scene?.built) build(scene, true);
    },
    async ready() {
      await Promise.all([opened, single('logo')]);
      for (let i = 0; i < 160 && !order[Math.round(goalAt())]?.grid; i++) await new Promise((done) => setTimeout(done, 25));
    },
    tunnel() {
      t.open = 0;
      stay(20, 20);
    },
    begin() {
      if (t.open < 1) t.opening = true;
      stay(75, 3);
    },
    rest(on) {
      paused = on;
      if (!on) stay(75, 1);
    },
    stir(on) {
      t.busyGoal = on ? 1 : 0;
      stay(75, on ? 25 : 1.5);
    },
    launch() {
      if (!paint || t.speed) return;
      t.speed = 1;
      stay(75, 6);
    },
    dress(next) {
      if (Object.keys(next).every((key) => look[key] === next[key])) return;
      Object.assign(look, next);
      goal = { stops: tones(look), paper: parse(papers[look.paper][0]) };
      if (!paint) ({ stops, paper } = goal);
      if (!paint && known) print();
      stay(75, 1);
    },
    get state() {
      return { still: known && !paint, level, ratio, half, at: t.at, goal: goalAt(), open: t.open, order: order.map(({ id, top, leave, arrive, grid }) => [id, top, leave, arrive, Boolean(grid)]) };
    }
  };
}

let shared;

export function code() {
  shared ??= start();
  return shared;
}
