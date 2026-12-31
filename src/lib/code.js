import ink from './boot';
import { parse, papers, ramp, tones } from '../data/colours';
import { ACROSS, ROLL, START, TILT, bodies, circle, strand, swallow, tide } from './gravity';
import { landing } from './landing';
import { fly, GLOW, HALL, LINES, PLACE, TIDE, TYPE } from './shaders';
import orbiter, { stance } from './orbiter';
import { gather, single } from './shaper';
import { random, sky } from './sky';
import { GLYPHS, css, pick, stamping } from './stamp';
import { pose } from './station';
import { tall as steady } from './tall';

const SPAN = 1.5;
const BOOT = 2.1;
const PEEK = 5.4;
const WEAK = 3000;
const born = performance.now();
const WAYS = ['flow', 'plain', 'orbit'];
const KINDS = { hole: 2, station: 3 };
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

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
    [gl.FLOAT_MAT3]: (where, v) => gl.uniformMatrix3fv(where, false, v),
    [gl.SAMPLER_2D]: (where, v) => gl.uniform1i(where, v),
    [gl.SAMPLER_2D_SHADOW]: (where, v) => gl.uniform1i(where, v)
  };
  const held = {};
  const same = (a, b) => a === b || (a?.length > 0 && a.length === b?.length && a.every((v, i) => v === b[i]));
  return (values) => {
    gl.useProgram(made);
    for (const key in values) {
      const value = values[key];
      if (!at[key] || same(held[key], value)) continue;
      held[key] = ArrayBuffer.isView(value) ? null : value;
      setters[at[key].type](at[key].where, value);
    }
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

async function painter(canvas, more, heavy) {
  await Promise.all([document.fonts.load("700 48px 'Martian Mono'", GLYPHS), new Promise((done) => setTimeout(done))]);
  const plan = { alpha: false, antialias: false, depth: false, powerPreference: 'high-performance' };
  const able = canvas.getContext('webgl2', { ...plan, failIfMajorPerformanceCaveat: true });
  const gl = able || canvas.getContext('webgl2', plan);
  if (!gl) return null;
  const known = gl.getExtension('WEBGL_debug_renderer_info');
  const weak = !able || /swiftshader|llvmpipe|software|basic render/i.test(known ? gl.getParameter(known.UNMASKED_RENDERER_WEBGL) : '');
  const made = [program(gl, fly(''), TYPE), program(gl, PLACE, GLOW)];
  const [plain, glow] = [await finish(gl, made[0]), await finish(gl, made[1])];
  if (!plain || !glow) return null;
  const types = { '': plain };
  const since = { '': -Infinity };
  const jobs = {};
  const late = {};
  const prime = (kind, source) =>
    finish(gl, program(gl, PLACE, source)).then((ready) => {
      if (!ready) return;
      ready({ area: [1, 1], box: [-9, -9, 1, 1], power: 0 });
      gl.bindVertexArray(bare);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      late[kind] = ready;
    });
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
  const empty = texture(1, () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)));
  const bind = (unit, map) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    if (!map) return gl.bindTexture(gl.TEXTURE_2D, empty);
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
        bind(1, first?.map);
        bind(2, second?.map);
        const type = types[need(first, second)];
        if (!type) return;
        type({ atlas: 0, mapA: 1, mapB: 2, kindA: kindOf(first), kindB: kindOf(second), ...rest, shed: [first?.map?.real || 0, second?.map?.real || 0], crisp: [first?.map?.crisp || 0, second?.map?.crisp || 0], ...values });
        gl.bindVertexArray(layout(a, b));
        gl.drawArrays(gl.POINTS, 0, count);
      }
    };
  };

  const probe = group(1, new Float32Array(4));
  const dot = probe.slot();
  const learn = (kinds) =>
    (jobs[kinds] ||= finish(gl, program(gl, fly(kinds), TYPE)).then((ready) => {
      if (!ready) return;
      types[kinds] = ready;
      const kind = kinds === 'craft' ? 'station' : 'hole';
      probe.draw({ area: [1, 1], ratio: 1, time: 0, boxA: [-9, -9, 1, 1], tones: new Float32Array(12), paper: [0, 0, 0], dive: [0, 0, 1, 1], shown: 0 }, dot, dot, { kind });
      since[kinds] = performance.now();
      more();
    }));
  let ship = null;
  const others = async () => {
    await learn('hole');
    ship = await orbiter(gl, (vertex, fragment) => finish(gl, program(gl, vertex, fragment)), weak || (await heavy()));
    more();
    await prime('tide', TIDE);
    await prime('hall', HALL);
    await learn('craft');
  };
  const later = others();
  if (!gl.getExtension('KHR_parallel_shader_compile')) await later;
  return {
    gl,
    weak,
    group,
    ship: () => ship,
    able(first, second) {
      const kinds = need(first, second);
      if (types[kinds]) return clamp((performance.now() - since[kinds]) / 450, 0, 1);
      learn(kinds);
      return 0;
    },
    clear(paper) {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(...paper, 1);
      gl.clear(gl.COLOR_BUFFER_BIT);
    },
    glow(values, map) {
      bind(1, map);
      glow({ slit: 0, hide: 0, veil: [0, 0, 1, 1], map: 1, ...values });
      gl.bindVertexArray(bare);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },
    cover(kind, values) {
      if (!late[kind]) return;
      late[kind](values);
      gl.bindVertexArray(bare);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
  };
}

const kindOf = (grid) => KINDS[grid?.kind] || (grid?.map ? 1 : 0);
const need = (...grids) => `${grids.some((grid) => grid?.kind === 'hole') ? 'hole' : ''}${grids.some((grid) => grid?.kind === 'station') ? 'craft' : ''}`;
const rest = {
  way: 0,
  boxA: [0, 0, 1, 1],
  boxB: [0, 0, 1, 1],
  moveA: [0, 0],
  moveB: [0, 0],
  tilt: [0, 0],
  lens: [0, 0, 0, 0],
  warp: [0, 0, 0],
  hall: [0, 0, 0],
  aim: [0, 0],
  suck: [0, 0],
  shed: [0, 0],
  crisp: [0, 0],
  turn: 0,
  rain: 0,
  busy: 0,
  stars: 0,
  cells: 0,
  shown: 1
};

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
  const look = { paper: 'space', colour: 'blue' };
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
  let dust;
  let night;
  const shot = { at: -1, seen: '', tries: 0, cost: 0, way: [0.8, 0.35, 0.4] };
  let motes;
  let shreds;
  const torn = { b: null, cb: null, seeds: null };
  const loose = bodies(small ? 130 : 260);
  let owner = '';
  const star = { x: 0, y: 0, power: 0 };
  const drift = { at: 0, y: 0, fed: false };
  const hover = { x: 0, y: 0, at: 0, vx: 0, vy: 0, path: 0, inside: false, touch: false, force: 0 };

  const scenes = new Map();
  let order = [];
  let change = null;
  let pilot = null;
  let flight = null;
  let reel = null;

  const t = { time: 0, open: 1, opening: false, at: -1, rain: 1, busy: 0, busyGoal: 0, sun: 0, cruise: 0, night: 1, hush: 0, flare: 0, spark: 0, path: -1, sunk: 0, dive: -1 };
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
  let calmly = 0;
  let swift = 0;
  let raised = 0;
  let patient = 0;
  let spent = 0;
  let fallen = 0;
  let heavy = 0;
  const cuts = [];
  const after = new MessageChannel();
  const speck = new Uint8Array(4);
  let paused = false;
  let held = false;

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
    const tall = steady();
    order = [...scenes.values()].filter((scene) => scene.section());
    for (const scene of order) {
      const spec = scene.spec();
      const own = section(scene, y);
      const hold = scene.section().querySelector(':scope > .hold');
      let slip = 0;
      const start = own.top;
      scene.pinned = null;
      if (hold) {
        const box = hold.getBoundingClientRect();
        const stuck = parseFloat(getComputedStyle(hold).top) || 0;
        slip = box.top + y - own.top;
        scene.pinned = [own.top - stuck, own.bottom - box.height - stuck];
        own.bottom = own.top + box.height;
      }
      const boxes = [spec.stage.current.getBoundingClientRect()];
      const top = boxes[0].top + y - slip;
      scene.top = clamp(top + boxes[0].height / 2 - tall / 2, own.top, Math.max(own.top, own.bottom - tall));
      scene.parts = boxes.map(({ left, right, width, height }) => ({ left, right, width, height, top: top - scene.top, bottom: top - scene.top + height }));
      const low = spec.peek && paint && scene.pinned && space.width < tall && scene.top > start + tall * 0.1;
      scene.low = low ? { start, tall } : null;
      const side = spec.craft?.current?.getBoundingClientRect();
      const wide = side ? Math.min(side.width, side.height) : 0;
      scene.craft = wide > 80 ? { x: side.left + side.width / 2, y: side.top + side.height / 2 + y, size: Math.round(wide) } : null;
      spec.peek?.(low ? PEEK * scene.parts[0].width / 12 : 0);
      scene.shape = scene.parts.map((box) => [box.left, box.top, box.width, box.height].map(Math.round)).join();
    }
    order.sort((a, b) => a.top - b.top);
    plan(tall);
    order.forEach((scene, i) => {
      const before = order[i - 1];
      scene.leave = flight?.scene === scene ? flight.to : scene.top + tall * (scene.spec().hold ?? 0.08);
      scene.arrive = Math.max((scene.low ? scene.low.start : scene.top) - tall * 0.06, (before?.leave ?? -tall) + tall * 0.3);
      if (before && scene.spec().enter === 'plain') before.leave = Math.max(before.leave, scene.arrive - tall * 1.1);
    });
  };

  const plan = (tall) => {
    const scene = order.find(({ pinned, section: own }) => pinned && own().classList.contains('is-diving'));
    const glass = pilot?.glass.current;
    flight = null;
    reel = null;
    if (document.querySelector('[data-land="pan"]')?.getClientRects().length) reel = [landing('pan'), landing('work')];
    if (paint && known && scene && glass) {
      const own = glass.getBoundingClientRect();
      const page = glass.closest('.screen').getBoundingClientRect();
      flight = { scene, from: scene.pinned[0] + tall * 0.03, to: landing('about'), pin: glass.closest('.reel').getBoundingClientRect().top + scrollY, core: [own.left + own.width / 2 - page.left, own.top + own.height / 2 - page.top] };
      scene.pinned[1] = flight.to + tall;
    }
    if (!flight) {
      t.dive = -1;
      if (pilot) pilot.told = '';
      pilot?.show(1, 1, 1);
    }
  };

  const section = (scene, y) => {
    const box = scene.section().getBoundingClientRect();
    return { top: box.top + y, bottom: box.bottom + y };
  };

  const tell = () => {
    const deep = flight ? Math.max(0, t.dive) : 0;
    for (const scene of order) {
      const { fall } = scene.spec();
      const own = flight?.scene === scene ? deep : 0;
      if (!fall || scene.told === own) continue;
      scene.told = own;
      fall(own);
    }
    if (!flight || !pilot) return;
    const edge = clamp(1 - (flight.to - flight.pin) / (flight.to - flight.from), 0, 0.9);
    const start = clamp(edge + 0.02, 0.66, 0.92);
    const close = clamp((deep - start) / (0.99 - start), 0, 1);
    const held = clamp(1 - (flight.pin - scrollY) / (space.height * 0.05), 0, 1);
    const told = `${deep} ${held}`;
    if (pilot.told === told) return;
    pilot.told = told;
    pilot.show(deep, close, held);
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
      }
    }
    return width !== space.width || height !== space.height;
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
      return { a: { ...scene, slot, grid }, b: scene, turn: age / (change.span || SPAN) };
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

  const slid = ({ pinned }) => (pinned && scrollY > pinned[0] ? Math.min(scrollY, pinned[1]) - pinned[0] : 0);
  const offset = (scene) => {
    const own = scene.top - scrollY + slid(scene);
    const box = scene.low && scene.grid?.kind === 'hole' && scene.grid.box;
    return box ? Math.min(own, scene.low.tall + (0.35 * box.width) / ACROSS - box.top - box.height / 2) : own;
  };

  const spot = (scene) => {
    const { box, map } = scene.grid;
    const [lx, ly] = vector(map);
    const [dx, dy, dr] = map?.disc || [0.5, 0.5, 0.4];
    const out = (dr * box.width * (0.5 + 0.53 * t.sun)) / Math.hypot(lx, ly);
    return [box.left + dx * box.width + lx * out, box.top + dy * box.height + ly * out + offset(scene)];
  };

  const middle = (scene) => {
    const { box } = scene.grid;
    return [box.left + box.width / 2, box.top + box.height / 2 + offset(scene), box.width / ACROSS];
  };

  const where = (scene, x, y) => {
    const [mx, my, unit] = middle(scene);
    return [(x - mx) / unit, (my - y) / unit, unit];
  };

  const hushed = ({ b, turn }) => (space.width < space.height && b.spec().enter === 'orbit' ? smooth(0.06, 0.24, turn) * (1 - smooth(0.74, 0.94, turn)) : 0);

  const theHole = () => order.find((scene) => scene.grid?.kind === 'hole');

  const guide = ({ a, b, turn }) => {
    const rim = [turn < 0.5 ? a : b, turn < 0.5 ? b : a].find((scene) => scene.spec().star === 'rim' && scene.grid?.box);
    const hole = theHole();
    star.power = 0;
    star.handed = Boolean(!change && rim && hole && space.width > space.height && order[order.indexOf(rim) + 1]?.id === hole.id);
    if (!rim) return;
    [star.x, star.y] = spot(rim);
    if (!star.handed) {
      star.power = t.sun * (1 - smooth(0.02, 0.3, change ? 0 : rim.id === a.id ? turn : 1 - turn));
      return;
    }
    const [x, y, unit] = middle(hole);
    const k = smooth(0, 1, t.path);
    star.x += (x + START[0] * unit - star.x) * k;
    star.y += (y - START[1] * unit - star.y) * k;
    star.power = t.sunk > 0 ? 0 : t.sun;
  };

  const sink = (step) => {
    const hole = theHole();
    if (!hole) return;
    const edge = hole.top - space.height * 0.8;
    const from = star.handed ? order[order.indexOf(hole) - 1].leave : edge - 1;
    let goal = scrollY < edge ? clamp((scrollY - from) / Math.max(1, edge - from), 0, 1) : 1 + clamp((scrollY - edge) / (hole.top - edge), 0, 1);
    if (goal <= (star.handed ? 1.45 : 1)) drift.fed = false;
    else if (performance.now() - drift.at > 350) drift.fed = true;
    if (drift.fed) goal = 2;
    if (t.path < 0 || t.open < 0.98) t.path = goal;
    const most = step * (goal > t.path ? (t.path < 1 ? 1.8 : 0.85) : 2);
    const gap = (goal - t.path) * (1 - Math.exp(-step * 8));
    t.path = Math.abs(goal - t.path) < 0.002 ? goal : t.path + clamp(gap, -most, most);
    t.sunk = Math.max(0, t.path - 1);
  };

  const sail = (step) => {
    if (!flight) return;
    const goal = clamp((scrollY - flight.from) / (flight.to - flight.from), 0, 1);
    if (t.dive < 0 || t.open < 0.98) t.dive = goal;
    const away = Math.max(0, flight.from - scrollY, scrollY - flight.to) / space.height;
    const most = step * 0.62 * (1 + away * 14);
    const gap = (goal - t.dive) * (1 - Math.exp(-step * 9));
    t.dive = Math.abs(goal - t.dive) < 0.0004 ? goal : t.dive + clamp(gap, -most, most);
  };

  const course = () => {
    const d = flight ? Math.max(0, t.dive) : 0;
    if (!d || !flight.scene.grid?.box) return null;
    const fall = clamp(d / 0.44, 0, 1);
    const [x, y, unit] = middle(flight.scene);
    const aim = [-Math.sin(ROLL) * 0.8 * unit, -Math.cos(ROLL) * 0.8 * unit];
    const drift = smooth(0, 1, fall);
    return {
      deep: d,
      fall,
      aim,
      zoom: 1 / (1 - 0.97 * Math.pow(fall, 1.35)),
      core: [x + aim[0] + (flight.core[0] - x - aim[0]) * drift, y + aim[1] + (flight.core[1] - y - aim[1]) * drift],
      fade: 1 - smooth(0.41, 0.47, d),
      hall: paint.weak && space.width * space.height > 6e5 ? 0 : smooth(0.37, 0.52, d) * (1 - smooth(0.8, 0.94, d)),
      run: d * 5,
      roll: (1 - smooth(0.46, 0.82, d)) * 1.5708 - 1.5708,
      suck: [smooth(0.02, 0.92, fall), d * 4.2 + t.time * 0.3]
    };
  };

  const drown = (base, doom, hole) => {
    const [x, y, unit] = middle(hole);
    const pad = doom.wide * (doom.many > 1 ? 5 : 7);
    const [left, right] = [doom.edge[0], doom.edge[1]].map((v, i) => clamp(x + (v + (i ? pad : -pad)) * unit, 0, space.width));
    const [low, high] = [doom.edge[2], doom.edge[3]].map((v, i) => clamp(y - (v + (i ? pad : -pad)) * unit, 0, space.height));
    const power = doom.power * t.night;
    if (right > left && low > high) paint.cover('tide', { ...base, box: [left, high, right - left, low - high], core: [x, y, unit], parts: doom.parts, forms: doom.forms, many: doom.many, power, line: 1 - smooth(0.25, 0.5, t.sunk) });
    if (doom.many < 2) return;
    const [red, green, blue] = ramp(stops, 0.94).map((v) => v * 255);
    torn.seeds.forEach((chance, i) => {
      strand(doom, chance, (sx, sy, shown) => {
        torn.b.set([x + sx * unit, y - sy * unit, 0, glyph * (0.75 + chance[3] * 0.4)], i * 4);
        torn.cb.set([red, green, blue, shown * power * 255], i * 4);
      });
    });
    dust.draw(base, shreds.load(torn));
  };

  const shine = (base, { a, b, turn: by }) => {
    const scene = by < 0.5 ? a : b;
    const { map, box } = scene.grid;
    const hide = map?.crisp ? (by < 0.5 ? 1 - smooth(0, 0.35, by) : smooth(0.65, 1, by)) : 0;
    const veil = hide ? [box.left, box.top + offset(scene), box.width, box.height] : [0, 0, 1, 1];
    const reach = Math.max(space.width, space.height) * (small ? 0.62 : 0.5);
    paint.glow({ ...base, box: [star.x - reach, star.y - reach, reach * 2, reach * 2], power: star.power * t.night, hide, veil }, hide ? map : null);
  };

  const bare = () => sharp <= 0.55;

  const flush = () => paint.gl.readPixels(0, 0, 1, 1, paint.gl.RGBA, paint.gl.UNSIGNED_BYTE, speck);

  const orbit = (base, { craft, grid }) => {
    const ship = paint.ship();
    if (!ship) return;
    const { x, y, size } = craft;
    const wide = Math.min(1800, Math.round(size * ratio));
    const per = wide / size;
    const [left, top] = [x - size / 2, y - size / 2];
    const cut = [left, top].map((v) => Math.max(0, Math.round(-v * per)));
    const frame = [...cut, ...[space.width - left, space.height - top].map((v, i) => Math.min(wide, Math.round(v * per)) - cut[i])];
    if (frame[2] < 8 || frame[3] < 8) return;
    const seen = frame.join();
    if (t.sun > 0.2 && grid?.map) {
      const [dx, dy] = [star.x - x, y - scrollY - star.y];
      const far = Math.hypot(dx, dy) || 1;
      [dx / far, dy / far, 0.44].forEach((v, i) => (shot.way[i] += (v - shot.way[i]) * 0.06));
    }
    const every = shot.tries < 4 ? 0.03 : shot.cost > 22 ? Infinity : Math.max(half ? 0.06 : 0.03, shot.cost * 0.009);
    if (shot.seen !== seen || Math.abs(t.time - shot.at) > every) {
      if (shot.seen !== seen) Object.assign(shot, { tries: 0, cost: Infinity });
      Object.assign(shot, { at: t.time, seen });
      const trial = ship.live && shot.tries < 4;
      if (trial) flush();
      const from = performance.now();
      ship.shoot(wide, frame, { turn: stance(0.4 + t.time * 0.07, lean[1] * 0.3 + 0.62, lean[0] * 0.12 + Math.sin(t.time * 0.13) * 0.02 - 2.33), way: shot.way, glow: stops[2], time: t.time, day: 1 - t.night, soft: bare() ? 0 : 1 });
      if (trial) {
        flush();
        shot.cost = Math.min(shot.cost, performance.now() - from);
        shot.tries++;
      }
    }
    const spot = [left + cut[0] / per, top + cut[1] / per - scrollY * 1.12].map((v) => Math.round(v * ratio) / ratio);
    ship.show({ area: base.area, box: [...spot, frame[2] / per, frame[3] / per], power: t.cruise, dusk: cut[0] && cut[1] ? 1 : 0 });
  };

  const fling = (x, y, many = 1) => {
    const scene = order[Math.round(t.at)];
    hover.inside = false;
    if (!paint || t.dive > 0.05 || scene?.grid?.kind !== 'hole') return;
    const [dx, dy, unit] = where(scene, x, y);
    if (Math.abs(dx) > 13 || Math.abs(dy) > 7) return;
    hover.inside = true;
    if (owner !== scene.id) loose.clear();
    owner = scene.id;
    const r = Math.max(Math.hypot(dx, dy), 2.2);
    const spin = dx * hover.vy + dy * hover.vx < 0 ? 1 : -1;
    const quick = circle(r) * 0.72;
    const push = 0.42 / Math.max(0.42, Math.hypot(hover.vx, hover.vy) / unit / 9);
    for (let i = 0; i < many; i++) {
      const loosely = () => (Math.random() - 0.5) * 0.9;
      loose.add({
        x: dx + loosely(),
        y: dy + loosely(),
        vx: (hover.vx / unit / 9) * push * 0.4 + ((spin * dy) / r) * quick * (0.7 + Math.random() * 0.6),
        vy: (-hover.vy / unit / 9) * push * 0.4 - ((spin * dx) / r) * quick * (0.7 + Math.random() * 0.6),
        size: glyph * (0.8 + Math.random() * 0.35),
        hot: 0.12
      });
    }
  };

  const draw = () => {
    const dark = t.night > 0.01;
    const area = [space.width, space.height];
    const hole = theHole();
    const near = hole ? 1 - smooth(0.25, 0.75, Math.abs(t.at - order.indexOf(hole))) : 0;
    const way_ = course();
    const deep = way_?.deep || 0;
    const base = {
      area,
      ratio,
      time: t.time,
      tones: stops.flat(),
      paper,
      view: [TILT + lean[1] * 0.34 - 0.4 * smooth(0.25, 1, way_?.fall || 0), ROLL + lean[0] * 0.2, t.flare],
      pull: [0, 0, 0],
      tug: [0, 0, 0],
      pose: pose(t.time, ...lean),
      spark: t.spark,
      dive: way_ ? [...way_.core, way_.zoom, way_.fade] : [area[0] / 2, area[1] / 2, 1, 1]
    };
    const doom = hole && dark && !deep && t.sunk > 0 && t.sunk < 1 ? tide(t.sunk, star.handed) : null;
    if (doom) base.pull = [...doom.middle, 1.5 * smooth(0.1, 0.35, t.sunk) * (1 - smooth(0.86, 1, t.sunk))];
    if (hole && hover.force > 0.01) base.tug = [...where(hole, hover.x, hover.y).slice(0, 2), hover.force * 1.5 * (1 - smooth(0, 0.08, deep))];
    const set = pair();
    const way = change || !set ? 0 : WAYS.indexOf(set.b.spec().enter || 'flow');
    const rush = way_ ? smooth(0.2, 0.5, deep) * (1 - smooth(0.82, 0.99, deep)) : 0;
    paint.clear(paper);
    if (!t.open) return;
    if (dark) {
      const pan = reel ? smooth(reel[0], reel[1], scrollY) * area[0] * 0.22 : 0;
      const values = { ...base, stars: 1, tilt: lean.map((v) => v * 0.5), moveA: [-pan, (-Math.min(scrollY, reel?.[0] ?? scrollY) * 0.14) % area[1]], shown: t.night * smooth(0, 0.7, t.open) * (1 - t.hush * 0.6 * (1 - rush)) };
      if (near > 0.01 && deep < 0.44) {
        const [x, y, unit] = middle(hole);
        if (way_) values.suck = way_.suck;
        values.lens = way_ ? [...way_.core, unit * 3.6 * way_.zoom, near] : [x, y, unit * 3.6, near];
      }
      const tail = rush > 0.01 ? (small || half ? 2 : 3) : 1;
      for (let i = 0; i < tail; i++) stars.draw({ ...values, dive: [...base.dive.slice(0, 2), 1, 1], warp: [rush, deep * 3 + t.time * 0.05, i] }, night);
    }
    if (way_?.hall > 0.004 && dark) {
      paint.cover('hall', { ...base, box: [0, 0, ...area], core: [...way_.core, Math.min(...area) / 2], hall: [way_.hall, way_.run + t.time * 0.16, way_.roll], power: t.night * smooth(0, 0.35, way_.hall), slit: smooth(0.37, 0.6, deep) });
    }
    if (!set) return;
    if (dark && star.power > 0.01 && t.open > 0.5) shine(base, set);
    const host_ = t.cruise > 0.01 && order.find((scene) => scene.craft);
    if (host_) orbit(base, host_);
    const side = (scene) => {
      const { box, map } = scene.grid;
      return [box ? [box.left, box.top, box.width, box.height] : [0, 0, 1, 1], [0, offset(scene)], light(map)];
    };
    const [boxA, moveA, lightA] = side(set.a);
    const [boxB, moveB, lightB] = side(set.b);
    const all = { ...base, boxA, boxB, moveA, moveB, lightA, lightB, way, tilt: lean, rain: t.rain, busy: t.busy };
    if (way_) Object.assign(all, { aim: way_.aim, suck: way_.suck, hall: [way_.hall, way_.run, way_.roll] });
    const form = (a, b, more) => {
      const values = { shown: 1, ...all, ...more };
      if (values.shown < 0.01) return;
      const able = paint.able(a.grid, b.grid);
      if (!able) {
        if (a !== b) form(a, a, { turn: 0, way: 0, shown: values.shown * (1 - values.turn) });
        return;
      }
      values.shown *= able;
      if (dark && !bare() && deep < 0.2 && (values.turn < 0.42 || values.turn > 0.6)) main.draw({ ...values, cells: 1 }, a.slot, b.slot, a.grid, b.grid);
      main.draw(values, a.slot, b.slot, a.grid, b.grid);
    };
    const away = ({ grid: { box } }, [, down]) => box && (down + box.top > area[1] + 60 || down + box.top + box.height < -60);
    if (!change && set.a !== set.b && set.a.grid.map?.drop && set.b.grid.kind === 'hole') {
      form(set.b, set.b, { turn: 0, way: 0, boxA: boxB, moveA: moveB, lightA: lightB, shown: smooth(0.04, 0.5, set.turn) });
      const [x, y, unit] = middle(set.b);
      const trail = [moveA[0], moveA[1] * (1 - 0.62 * smooth(0, 0.3, set.turn))];
      if (set.turn < 0.99) form(set.a, set.a, { way: 3, turn: set.turn, boxB: boxA, moveA: trail, moveB: trail, lightB: lightA, lens: [x, y, unit, 0] });
    } else if (way === 1 && set.a !== set.b) {
      if (way_ ? way_.fade > 0.01 || way_.hall > 0.004 : !away(set.a, moveA)) form(set.a, set.a, { turn: 0, way: 0 });
      if (!away(set.b, moveB)) form(set.b, set.b, { turn: 0, way: 0, boxA: boxB, moveA: moveB, lightA: lightB, hall: [0, 0, 0], suck: [0, 0], dive: [0, 0, 1, 1] });
    } else if (!way_ || way_.fade > 0.01 || way_.hall > 0.004) form(set.a, set.b, { turn: set.turn, shown: 1 - 0.72 * hushed(set) });
    const flat = { ...base, dive: [area[0] / 2, area[1] / 2, 1, 1], pull: [0, 0, 0], tug: [0, 0, 0] };
    const host = loose.live && order.find((scene) => scene.id === owner);
    const sunk = host && host === flight?.scene ? 1 - deep * 10 : 1;
    if (host && sunk > 0) dust.draw({ ...(sunk < 1 ? base : flat), moveA: [0, offset(host)], shown: sunk }, motes.load(loose));
    if (doom) drown(base, doom, hole);
    if (way_ && dark && deep > 0.4) {
      const reach = Math.max(...area) * (0.32 + 0.3 * smooth(0.5, 0.75, deep));
      const power = smooth(0.4, 0.56, deep) * (1 - smooth(0.66, 0.84, deep)) * t.night;
      if (power > 0.01) paint.glow({ ...base, box: [way_.core[0] - reach, way_.core[1] - reach, reach * 2, reach * 2], power });
    }
  };

  after.port1.onmessage = ({ data }) => {
    spent += (performance.now() - data - spent) * 0.15;
  };

  const weigh = () => {
    flush();
    const from = performance.now();
    draw();
    flush();
    return Math.max(performance.now() - from, spent);
  };

  const budget = (slowly = half) => (slowly ? 28 : 13);
  const guess = (cost, from, to) => cost * (0.35 + 0.65 * (to / from) ** 2);

  const lower = () => {
    if (half && bare()) return false;
    cuts.push({ sharp, half });
    level++;
    if (sharp > 0.75) sharp = Math.max(0.7, sharp * 0.74);
    else if (!half) half = true;
    else sharp = 0.55;
    return true;
  };

  const lighten = (at) => {
    let cost = weigh();
    if (cost < budget()) {
      patient = at + 4000;
      return true;
    }
    const start = level;
    while (cost > budget() * 0.9) {
      const from = sharp;
      if (!lower()) break;
      cost = guess(cost, from, sharp);
    }
    if (level === start) {
      if (cost > 75) return false;
      patient = at + 6000;
      return true;
    }
    patient = at + 500;
    fit();
    draw();
    return true;
  };

  const lift = () => {
    const next = cuts.at(-1);
    raised++;
    if (guess(weigh(), sharp, next.sharp) > budget(next.half) * 0.65) return;
    ({ sharp, half } = cuts.pop());
    level--;
    fit();
    draw();
  };

  const giveUp = () => {
    cancelAnimationFrame(frame);
    frame = 0;
    paint.gl.getExtension('WEBGL_lose_context')?.loseContext();
    paint = null;
    change = null;
    ({ stops, paper } = goal);
    settle();
    canvas = document.createElement('canvas');
    holder.replaceChildren(canvas);
    ratio = Math.min(devicePixelRatio, 1.5);
    fit();
    measure();
    print();
  };

  const settle = (on = true) => {
    const ids = [...document.querySelectorAll('.deck .screen')].map((el) => el.id);
    const line = scrollY + innerHeight * 0.45;
    const here = ids.filter((id) => landing(id) <= line).at(-1) || ids[0];
    const past = Math.min(scrollY - landing(here), innerHeight * 0.4);
    if (on) document.documentElement.dataset.still = '';
    else delete document.documentElement.dataset.still;
    if (known && document.querySelector('.page.is-ready')) scrollTo({ top: landing(here) + past, behavior: 'instant' });
  };

  const ease = (key, to, rate) => {
    t[key] += (to - t[key]) * rate;
  };

  const tick = (at) => {
    frame = 0;
    if (!paint || paused) return;
    const slept = at - last > 240;
    heavy = at - last > 110 ? heavy + 1 : 0;
    const gap = Math.min(at - last, 100);
    const quick = at < lively || change || t.opening || t.busy > 0.05 || loose.live || (t.path > 0.002 && t.path < 2) || (t.dive > 0.002 && t.dive < 0.98);
    if ((!quick || half) && at - drawn < 30) {
      frame = requestAnimationFrame(tick);
      return;
    }
    last = at;
    if (quick) after.port2.postMessage(performance.now());
    const step = gap / 1000;
    const soft = 1 - Math.exp(-step * 5);
    t.time += step;
    const to = goalAt();
    if (t.at < 0) t.at = Math.round(to);
    if (change) {
      change.age += step;
      if (change.age >= (change.span || SPAN)) {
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
    ease('hush', spec.craft || spec.sky ? 1 - close : 1, soft);

    const shift = 1 - Math.exp(-step * 7);
    stops = stops.map((stop, i) => stop.map((v, c) => v + (goal.stops[i][c] - v) * shift));
    paper = paper.map((v, c) => v + (goal.paper[c] - v) * shift);
    ease('sun', clear && !change ? 1 : 0, 1 - Math.exp(-step * (change ? 7 : 1.6)));
    const hidden = space.width < space.height && ['portrait', 'rabbit'].includes(spec.type);
    const cruising = near?.craft && !hidden && paint.ship() ? close * clear : 0;
    ease('cruise', cruising, 1 - Math.exp(-step * (cruising > t.cruise ? 1.4 : 9)));
    lean[0] += (leanGoal[0] + (small ? Math.sin(t.time * 0.5) * 0.1 : 0) - lean[0]) * (1 - Math.exp(-step * 3.4));
    lean[1] += (leanGoal[1] - lean[1]) * (1 - Math.exp(-step * 3.4));
    const set = pair();
    if (set) guide(set);
    sink(step);
    sail(step);
    if (hover.touch && at - hover.at > 260) hover.inside = false;
    const glare = swallow(t.sunk);
    ease('flare', glare, 1 - Math.exp(-step * (glare > t.flare ? 5 : 0.9)));
    ease('spark', 0, 1 - Math.exp(-step * 0.7));
    hover.force += ((hover.inside && near?.grid?.kind === 'hole' ? 1 : 0) - hover.force) * (1 - Math.exp(-step * 4));
    if (loose.live) {
      const { grid } = order.find((scene) => scene.id === owner) || {};
      const box = grid?.box || { left: 0, top: 0, width: ACROSS, height: 0 };
      const eaten = loose.step(step, { x: box.left + box.width / 2, y: box.top + box.height / 2, unit: box.width / ACROSS, tint: (tone) => ramp(stops, tone) });
      const key = grid?.kind === 'station' ? 'spark' : 'flare';
      t[key] = Math.min(1, t[key] + eaten * 0.035);
    }
    draw();
    tell();
    drawn = at;
    if (held || slept) slow = calmly = swift = 0;
    const late = !held && !slept && at > patient && gap > (half ? 84 : quick ? 27 : 60);
    if (quick) slow = late ? slow + (gap > 60 ? 3 : 1) : Math.max(0, slow - 0.4);
    if (late) calmly = 0;
    else if (!quick) calmly++;
    else if (gap < (half ? 45 : 20)) swift++;
    if (cuts.length && raised < 6 && !quick && calmly > 110 * (1 + raised * 0.5) && swift > 50) {
      slow = calmly = swift = 0;
      lift();
    }
    if (slow > 14 || (heavy > 1 && !held && at > patient)) {
      slow = calmly = swift = heavy = 0;
      if (!lighten(at)) return giveUp();
    }
    if (at < awake) frame = requestAnimationFrame(tick);
  };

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
      pen.fillStyle = css(stops, 0.35 + (cb[i * 4 + 1] / 255) * 0.6, 0.7);
      pen.fillRect(b[i * 4], b[i * 4 + 1], b[i * 4 + 3] * 0.6, b[i * 4 + 3] * 0.6);
    }
  };

  const sunrise = (pen, x, y, tall) => {
    const reach = Math.max(space.width, space.height) * (small ? 0.62 : 0.5);
    const halo = pen.createRadialGradient(x, y, 0, x, y, reach);
    for (let i = 0; i <= 24; i++) {
      const d = (i / 24) ** 2;
      const fade = smooth(1, 0.1, d);
      halo.addColorStop(d, css(stops, 0.7, Math.min(1, (0.0067 / (d * d + 0.012)) * fade * fade)));
    }
    pen.fillStyle = halo;
    pen.fillRect(0, 0, space.width, tall);
    const line = pen.createLinearGradient(x - reach, 0, x + reach, 0);
    [[0, 0], [0.25, 0.1], [0.42, 0.4], [0.5, 0.9], [0.58, 0.4], [0.75, 0.1], [1, 0]].forEach(([stop, power]) => line.addColorStop(stop, css(stops, 0.72, power)));
    pen.fillStyle = line;
    for (const [thick, power] of [[reach * 0.022, 0.16], [reach * 0.011, 0.3], [reach * 0.004, 0.7]]) {
      pen.globalAlpha = power;
      pen.fillRect(x - reach, y - thick / 2, reach * 2, thick);
    }
    pen.globalAlpha = 1;
    const ball = pen.createRadialGradient(x, y, 0, x, y, reach * 0.054);
    [[0, 1], [0.7, 1], [0.86, 0.6], [1, 0]].forEach(([stop, power]) => ball.addColorStop(stop, `rgb(255 255 255 / ${power})`));
    pen.fillStyle = ball;
    pen.fillRect(x - reach * 0.06, y - reach * 0.06, reach * 0.12, reach * 0.12);
  };

  const moor = async (pen, { craft, top }, dark) => {
    const image = new Image();
    image.src = '/art/ship.webp';
    if (!(await image.decode().then(() => true, () => false))) return;
    const { x, y, size } = craft;
    const [left, high] = [x - size / 2, y - top - size / 2];
    pen.drawImage(image, left, high, size, size);
    if (!dark || left >= 0 || high >= 0) return;
    const shade = pen.createLinearGradient(0, 0, (left + size) * 0.55, (high + size) * 0.55);
    const [red, green, blue] = paper.map((v) => Math.round(v * 255));
    [[0, 0.72], [0.4, 0.4], [1, 0]].forEach(([stop, power]) => shade.addColorStop(stop, `rgb(${red} ${green} ${blue} / ${power})`));
    pen.fillStyle = shade;
    pen.fillRect(0, 0, left + size, high + size);
  };

  const still = async (scene) => {
    const { grid, spec, top, id } = scene;
    const mine = (scene.sheet = (scene.sheet || 0) + 1);
    let own = prints.querySelector(`[data-of="${id}"]`);
    if (!grid?.box) return own?.remove();
    if (!own) {
      own = document.createElement('canvas');
      own.dataset.of = id;
      prints.append(own);
      if (!calm.matches) own.animate({ opacity: [0, 1] }, 300);
    }
    const dark = look.paper === 'space';
    const { map, box } = grid;
    const tall = Math.max(space.height, box.top + box.height + 20);
    Object.assign(own.style, { top: `${top}px`, width: `${space.width}px`, height: `${tall}px` });
    const pen = sheet(own, tall);
    const sun = light(map);
    const tall_ = space.width < space.height && ['portrait', 'rabbit'].includes(spec().type);
    if (spec().star === 'rim' && dark) {
      const [dx, dy, dr] = map.disc || [0.5, 0.5, 0.4];
      sunrise(pen, box.left + (dx + sun[0] * dr * 1.08) * box.width, box.top + dy * box.height + sun[1] * dr * 1.08 * box.width, tall);
    }
    if (scene.craft && !tall_) await moor(pen, scene, dark);
    if (mine !== scene.sheet) return;
    const job = stamping(pen, grid, { stops, sun, back: dark && papers.space[0], letter: (j) => pick(seed[j + 2], seed[j + 3]) });
    while (!job.next().done) {
      await new Promise((done) => setTimeout(done));
      if (mine !== scene.sheet) return;
    }
  };

  let sheets = 0;
  const lay = async (list) => {
    const mine = ++sheets;
    const left = [...list].sort((a, b) => Math.abs(a.top - scrollY) - Math.abs(b.top - scrollY));
    while (mine === sheets && !paint && left.length) {
      await still(left.shift());
      await new Promise((done) => setTimeout(done, 30));
    }
  };
  const print = () => {
    heaven();
    tell();
    lay(order);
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
      if (!held) still(scene);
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

  const taxed = async () => {
    if (!paint || bare()) return Boolean(paint);
    for (let i = 0; i < 5; i++) {
      if (weigh() <= 24) return false;
      await new Promise((done) => setTimeout(done, 180));
    }
    return true;
  };

  const arm = (made) => {
    paint = made;
    shot.seen = '';
    if (made.weak) while (lower());
    main = made.group(count, seed);
    stars = made.group(small ? 150 : 380, seeds(small ? 150 : 380));
    const many = loose.b.length / 4;
    const chance = seeds(many);
    dust = made.group(many, chance);
    Object.assign(torn, {
      b: new Float32Array(many * 4),
      cb: new Uint8Array(many * 4),
      seeds: Array.from({ length: many }, (_, i) => [(i * 0.618034) % 1, chance[i * 4], chance[i * 4 + 2], (chance[i * 4] * 7.3) % 1])
    });
    night = stars.slot();
    motes = dust.slot();
    shreds = dust.slot();
    canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      if (paint !== made) return;
      giveUp();
      if (++fallen < 4) setTimeout(revive, 900 * fallen);
    });
  };

  const revive = async () => {
    const next = document.createElement('canvas');
    const made = await painter(next, () => stay(20, 0.6), taxed).catch(() => null);
    if (!made || paint) return;
    canvas = next;
    sheets++;
    arm(made);
    for (const scene of scenes.values()) {
      scene.sheet = (scene.sheet || 0) + 1;
      scene.spare = null;
      scene.slot = scene.grid && main.slot().load(scene.grid);
    }
    settle(false);
    holder.replaceChildren(canvas);
    prints.replaceChildren();
    space.width = 0;
    fit();
    measure();
    t.at = goalAt();
    stay(75, 1);
  };

  const opened = (calm.matches ? Promise.resolve(null) : painter(canvas, () => stay(20, 0.6), taxed).catch(() => null)).then(async (made) => {
    known = true;
    if (made) arm(made);
    else {
      settle();
      await document.fonts.load("700 48px 'Martian Mono'", GLYPHS).catch(() => {});
      canvas = document.createElement('canvas');
      holder.replaceChildren(canvas);
      ratio = sharp = Math.min(devicePixelRatio, 1.5);
    }
    fit();
    measure();
    if (!made) heaven();
    return Boolean(made);
  });

  let wait = 0;
  addEventListener('resize', () => {
    clearTimeout(wait);
    wait = setTimeout(review, 140);
  });
  addEventListener(
    'scroll',
    () => {
      if (scrollY < drift.y) drift.fed = false;
      drift.y = scrollY;
      drift.at = performance.now();
      stay(75, 0.3);
    },
    { passive: true }
  );
  const feel = (x, y, at, touch) => {
    const gap = clamp(at - hover.at, 8, 120) / 1000;
    const fresh = at - hover.at > 200;
    const [dx, dy] = fresh ? [0, 0] : [x - hover.x, y - hover.y];
    hover.vx += (dx / gap - hover.vx) * 0.4;
    hover.vy += (dy / gap - hover.vy) * 0.4;
    Object.assign(hover, { x, y, at, touch, path: hover.path + Math.hypot(dx, dy) });
    const many = Math.min(3, Math.floor(hover.path / 15));
    if (many || fresh) hover.path = 0;
    fling(x, y, touch && fresh ? 14 : many);
  };
  addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerType === 'touch') return;
      leanGoal[0] = clamp(e.clientX / space.width - 0.5, -0.5, 0.5) * 0.62;
      leanGoal[1] = clamp(e.clientY / space.height - 0.5, -0.5, 0.5) * 0.5;
      feel(e.clientX, e.clientY, performance.now(), false);
      stay(75, 0.9);
    },
    { passive: true }
  );
  document.documentElement.addEventListener('pointerleave', () => (hover.inside = false));
  for (const kind of ['touchstart', 'touchmove']) {
    addEventListener(
      kind,
      ({ touches: [{ clientX, clientY }] }) => {
        feel(clientX, clientY, performance.now(), true);
        stay(75, 0.3);
      },
      { passive: true }
    );
  }
  addEventListener('keydown', () => stay(75), { passive: true });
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
    fly(own) {
      pilot = own;
      review();
      return () => {
        if (pilot === own) pilot = null;
        review();
      };
    },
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
      const drawn = () => {
        const grid = order[Math.round(goalAt())]?.grid;
        return grid && (!paint || paint.able(grid, grid) > 0);
      };
      for (let i = 0; i < 320 && !drawn(); i++) await new Promise((done) => setTimeout(done, 25));
    },
    hold() {
      t.open = 0;
      if (held) return;
      held = true;
      if (known || performance.now() - born < WEAK) return;
      while (!half) lower();
    },
    boot(el) {
      const scene = order[Math.round(goalAt())];
      if (!paint || !scene?.grid || course()?.deep > 0.02) return false;
      const grid = ink(el, space, count, offset(scene));
      if (!grid) return false;
      const slot = (scene.spare || main.slot()).load(grid);
      scene.spare = slot;
      change = { scene, slot, grid, age: 0.28, span: BOOT };
      return true;
    },
    begin() {
      held = false;
      if (known && !paint) lay(order.filter(({ sheet }) => !sheet));
      if (t.open < 1) {
        t.opening = true;
        t.open = 0.001;
      }
      last = performance.now();
      if (paint) draw();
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
    send(id, { left, top, width, height }) {
      const scene = scenes.get(id);
      if (!paint || !scene?.grid?.box) return;
      const { box } = scene.grid;
      loose.clear();
      owner = id;
      const goal = [box.left + box.width / 2, box.top + box.height / 2];
      for (let i = 0; i < (small ? 90 : 170); i++) {
        const x = Math.random();
        loose.add({ x: left + width * x, y: top + height * Math.random() - offset(scene), goal, lift: 20 + Math.random() * space.height * 0.2, age: -x * 0.7 - Math.random() * 0.4, life: 1 + Math.random() * 0.6, size: glyph });
      }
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
      return { still: known && !paint, level, ratio, half, dive: t.dive, at: t.at, goal: goalAt(), open: t.open, order: order.map(({ id, top, leave, arrive, grid }) => [id, top, leave, arrive, Boolean(grid)]) };
    }
  };
}

let shared;

export function code() {
  shared ??= start();
  return shared;
}
