import { parse, papers, ramp, tones } from '../data/colours';
import { ACROSS, ROLL, START, TILT, bodies, circle, strand, swallow, tide } from './gravity';
import { landing } from './landing';
import { FLY, GLOW, HALL, LINES, PLACE, TIDE, TYPE } from './shaders';
import { gather, single } from './shaper';
import { random, sky } from './sky';
import { GLYPHS, css, pick, stamp } from './stamp';
import { pose } from './station';

const SPAN = 1.5;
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
    [gl.SAMPLER_2D]: (where, v) => gl.uniform1i(where, v)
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

async function painter(canvas) {
  await Promise.all([document.fonts.load("700 48px 'Martian Mono'", GLYPHS), new Promise((done) => setTimeout(done))]);
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, failIfMajorPerformanceCaveat: true, powerPreference: 'high-performance' });
  if (!gl) return null;
  const made = [program(gl, FLY, TYPE), program(gl, PLACE, GLOW)];
  const [type, glow] = [await finish(gl, made[0]), await finish(gl, made[1])];
  if (!type || !glow) return null;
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
        bind(1, first?.map);
        bind(2, second?.map);
        type({ atlas: 0, mapA: 1, mapB: 2, kindA: kindOf(first), kindB: kindOf(second), ...rest, ...values });
        gl.bindVertexArray(layout(a, b));
        gl.drawArrays(gl.POINTS, 0, count);
      }
    };
  };

  setTimeout(() => prime('tide', TIDE).then(() => prime('hall', HALL)), 900);
  return {
    gl,
    group,
    clear(paper) {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(...paper, 1);
      gl.clear(gl.COLOR_BUFFER_BIT);
    },
    glow(values) {
      glow({ slit: 0, ...values });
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
  turn: 0,
  rain: 0,
  busy: 0,
  open: 1,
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
  let dust;
  let night;
  let hull;
  let vessel = null;
  let motes;
  let shreds;
  const torn = { b: null, cb: null, seeds: null };
  const loose = bodies(small ? 130 : 260);
  let owner = '';
  const star = { x: 0, y: 0, power: 0 };
  const hover = { x: 0, y: 0, at: 0, vx: 0, vy: 0, path: 0, inside: false, touch: false, force: 0 };

  const scenes = new Map();
  let order = [];
  let change = null;
  let pilot = null;
  let flight = null;
  let reel = null;

  const t = { time: 0, open: 1, opening: false, at: -1, rain: 1, busy: 0, busyGoal: 0, sun: 0, cruise: 0, night: 1, hush: 0, flare: 0, spark: 0, sunk: -1, dive: -1 };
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
      const hold = scene.section().querySelector(':scope > .hold');
      let slip = 0;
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
      scene.shape = scene.parts.map((box) => [box.left, box.top, box.width, box.height].map(Math.round)).join();
    }
    order.sort((a, b) => a.top - b.top);
    plan(tall);
    order.forEach((scene, i) => {
      const before = order[i - 1];
      scene.leave = flight?.scene === scene ? flight.to : scene.top + tall * (scene.spec().hold ?? 0.08);
      scene.arrive = Math.max(scene.top - tall * 0.06, (before?.leave ?? -tall) + tall * 0.3);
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
      flight = { scene, from: scene.pinned[0] + tall * 0.03, to: landing('about'), core: [own.left + own.width / 2 - page.left, own.top + own.height / 2 - page.top] };
      scene.pinned[1] = flight.to + tall;
    }
    if (!flight) {
      t.dive = -1;
      pilot?.show(1);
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
    if (!flight || !pilot || pilot.told === deep) return;
    pilot.told = deep;
    pilot.show(deep);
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

  const slid = ({ pinned }) => (pinned && scrollY > pinned[0] ? Math.min(scrollY, pinned[1]) - pinned[0] : 0);
  const offset = (scene) => scene.top - scrollY + slid(scene);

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
    const k = smooth(rim.leave, hole.top - space.height * 0.8, scrollY);
    star.x += (x + START[0] * unit - star.x) * k;
    star.y += (y - START[1] * unit - star.y) * k;
    star.power = t.sunk > 0 ? 0 : t.sun;
  };

  const sink = (step) => {
    const hole = theHole();
    if (!hole) return;
    const goal = clamp(1 - (hole.top - scrollY) / (space.height * 0.8), 0, 1);
    if (t.sunk < 0 || t.open < 0.98) t.sunk = goal;
    const gap = (goal - t.sunk) * (1 - Math.exp(-step * 7));
    t.sunk = Math.abs(goal - t.sunk) < 0.002 ? goal : t.sunk + clamp(gap, -step * 0.8, step * 0.8);
  };

  const sail = (step) => {
    if (!flight) return;
    const goal = clamp((scrollY - flight.from) / (flight.to - flight.from), 0, 1);
    if (t.dive < 0 || t.open < 0.98) t.dive = goal;
    t.dive = Math.abs(goal - t.dive) < 0.0004 ? goal : t.dive + (goal - t.dive) * (1 - Math.exp(-step * 8));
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
      hall: smooth(0.37, 0.52, d) * (1 - smooth(0.8, 0.94, d)),
      run: d * 5,
      roll: (1 - smooth(0.46, 0.82, d)) * 1.5708 - 1.5708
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

  const shine = (base) => {
    const reach = Math.max(space.width, space.height) * (small ? 0.62 : 0.5);
    paint.glow({ ...base, box: [star.x - reach, star.y - reach, reach * 2, reach * 2], power: star.power * t.night });
  };

  const fling = (x, y, many = 1) => {
    const scene = order[Math.round(t.at)];
    hover.inside = false;
    if (!paint || t.dive > 0.05 || scene?.grid?.kind !== 'hole' || Math.abs(t.at - order.indexOf(scene)) > 0.4) return;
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
      pose: pose(t.time, ...lean),
      spark: t.spark,
      dive: way_ ? [...way_.core, way_.zoom, way_.fade] : [area[0] / 2, area[1] / 2, 1, 1]
    };
    const doom = hole && dark && !deep && t.sunk > 0 && t.sunk < 1 ? tide(t.sunk, star.handed) : null;
    if (doom) base.pull = [...doom.middle, 1.5 * smooth(0.1, 0.35, t.sunk) * (1 - smooth(0.86, 1, t.sunk))];
    else if (hole && hover.force > 0.01) base.pull = [...where(hole, hover.x, hover.y).slice(0, 2), hover.force * 1.5 * (1 - smooth(0, 0.08, deep))];
    const set = pair();
    const way = change || !set ? 0 : WAYS.indexOf(set.b.spec().enter || 'flow');
    const gate = 1 - t.open;
    const rush = way_ ? smooth(0.2, 0.5, deep) * (1 - smooth(0.82, 0.99, deep)) : 0;
    paint.clear(paper);
    if (dark) {
      const pan = reel ? smooth(reel[0], reel[1], scrollY) * area[0] * 0.22 : 0;
      const values = { ...base, stars: 1, tilt: lean.map((v) => v * 0.5), moveA: [-pan, (-Math.min(scrollY, reel?.[0] ?? scrollY) * 0.14) % area[1]], shown: t.night * (1 - gate * 0.6) * (1 - t.hush * 0.6 * (1 - rush)) };
      if (near > 0.01 && deep < 0.44) {
        const [x, y, unit] = middle(hole);
        values.lens = way_ ? [...way_.core, unit * 3.6 * way_.zoom, near] : [x, y, unit * 3.6, near];
      }
      const tail = rush > 0.01 ? (small || level > 2 ? 2 : 3) : 1;
      for (let i = 0; i < tail; i++) stars.draw({ ...values, dive: [...base.dive.slice(0, 2), 1, 1], warp: [rush, deep * 3 + t.time * 0.05, i] }, night);
    }
    if (dark && gate > 0.01) {
      const reach = Math.max(...area) * 0.75;
      paint.glow({ ...base, box: [area[0] / 2 - reach, area[1] / 2 - reach, reach * 2, reach * 2], power: gate * 0.8 * t.night, slit: 1 });
    }
    if (way_?.hall > 0.004 && dark) {
      paint.cover('hall', { ...base, box: [0, 0, ...area], core: [...way_.core, Math.min(...area) / 2], hall: [way_.hall, way_.run + t.time * 0.16, way_.roll], power: t.night * smooth(0, 0.35, way_.hall), slit: smooth(0.37, 0.6, deep) });
    }
    if (!set) return;
    if (dark && star.power > 0.01 && t.open > 0.5) shine(base);
    if (dark && vessel && t.cruise > 0.01) {
      const { box, map } = vessel;
      const path = space.width + box.width * 2;
      const x = space.width + box.width * 0.2 - ((t.time * (small ? 11 : 19) + path * 0.42) % path);
      const high = space.height * (small ? 0.13 : 0.2) + Math.sin(t.time * 0.09) * 8 - scrollY;
      const values = { ...base, boxA: [0, 0, box.width, box.height], moveA: [x, high], lightA: light(map), shown: t.cruise * t.night };
      craft.draw({ ...values, cells: 1 }, hull, hull, vessel, null);
      craft.draw(values, hull, hull, vessel, null);
    }
    const side = (scene) => {
      const { box, map } = scene.grid;
      return [box ? [box.left, box.top, box.width, box.height] : [0, 0, 1, 1], [0, offset(scene)], light(map)];
    };
    const [boxA, moveA, lightA] = side(set.a);
    const [boxB, moveB, lightB] = side(set.b);
    const all = { ...base, boxA, boxB, moveA, moveB, lightA, lightB, way, tilt: lean, rain: t.rain, busy: t.busy, open: t.open };
    if (way_) Object.assign(all, { aim: way_.aim, hall: [way_.hall, way_.run, way_.roll] });
    const form = (a, b, more) => {
      const values = { ...all, ...more };
      if (values.shown < 0.01) return;
      if (dark && level < 6 && deep < 0.2 && t.open > 0.98 && (values.turn < 0.42 || values.turn > 0.6)) main.draw({ ...values, cells: 1 }, a.slot, b.slot, a.grid, b.grid);
      main.draw(values, a.slot, b.slot, a.grid, b.grid);
    };
    const away = ({ grid: { box } }, [, down]) => box && (down + box.top > area[1] + 60 || down + box.top + box.height < -60);
    if (way === 1 && set.a !== set.b) {
      if (way_ ? way_.fade > 0.01 || way_.hall > 0.004 : !away(set.a, moveA)) form(set.a, set.a, { turn: 0, way: 0 });
      if (!away(set.b, moveB)) form(set.b, set.b, { turn: 0, way: 0, boxA: boxB, moveA: moveB, lightA: lightB, hall: [0, 0, 0], dive: [0, 0, 1, 1] });
    } else if (!way_ || way_.fade > 0.01 || way_.hall > 0.004) form(set.a, set.b, { turn: set.turn, shown: 1 - 0.72 * hushed(set) });
    const host = loose.live && deep < 0.1 && order.find((scene) => scene.id === owner);
    if (host) dust.draw({ ...base, moveA: [0, offset(host)], shown: 1 - deep * 10 }, motes.load(loose));
    if (doom) drown(base, doom, hole);
    if (way_ && dark && deep > 0.4) {
      const reach = Math.max(...area) * (0.32 + 0.3 * smooth(0.5, 0.75, deep));
      const power = smooth(0.4, 0.56, deep) * (1 - smooth(0.66, 0.84, deep)) * t.night;
      if (power > 0.01) paint.glow({ ...base, box: [way_.core[0] - reach, way_.core[1] - reach, reach * 2, reach * 2], power });
    }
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

  const settle = () => {
    const ids = [...document.querySelectorAll('.deck .screen')].map((el) => el.id);
    const line = scrollY + innerHeight * 0.45;
    const here = ids.filter((id) => landing(id) <= line).at(-1) || ids[0];
    const past = Math.min(scrollY - landing(here), innerHeight * 0.4);
    document.documentElement.dataset.still = '';
    if (known && document.querySelector('.page.is-ready')) scrollTo({ top: landing(here) + past, behavior: 'instant' });
  };

  const ease = (key, to, rate) => {
    t[key] += (to - t[key]) * rate;
  };

  const tick = (at) => {
    frame = 0;
    if (!paint || paused) return;
    const gap = Math.min(at - last, 100);
    const quick = at < lively || change || t.opening || t.open < 0.99 || t.busy > 0.05 || loose.live || (t.sunk > 0 && t.sunk < 1) || (t.dive > 0.002 && t.dive < 0.98);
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
    ease('hush', spec.ship || spec.sky ? 1 - close : 1, soft);

    const shift = 1 - Math.exp(-step * 7);
    stops = stops.map((stop, i) => stop.map((v, c) => v + (goal.stops[i][c] - v) * shift));
    paper = paper.map((v, c) => v + (goal.paper[c] - v) * shift);
    ease('sun', clear && !change ? 1 : 0, 1 - Math.exp(-step * (change ? 7 : 1.6)));
    const cruising = spec.ship ? close * clear : 0;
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
    if (quick) slow = gap > (half ? 84 : 27) ? slow + (gap > 60 ? 3 : 1) : Math.max(0, slow - 0.4);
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

  const still = ({ grid, spec, top, id }) => {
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
    if (spec().star === 'rim' && dark) {
      const [dx, dy, dr] = map.disc || [0.5, 0.5, 0.4];
      const x = box.left + (dx + sun[0] * dr * 1.08) * box.width;
      const y = box.top + dy * box.height + sun[1] * dr * 1.08 * box.width;
      const glow = pen.createRadialGradient(x, y, 0, x, y, space.width * 0.4);
      [[0, '#fff'], [0.035, '#fff'], [0.06, css(stops, 0.7, 0.5)], [0.3, css(stops, 0.6, 0.12)], [1, css(stops, 0.6, 0)]].forEach(([stop, tone]) => glow.addColorStop(stop, tone));
      pen.fillStyle = glow;
      pen.fillRect(0, 0, space.width, tall);
    }
    stamp(pen, grid, { stops, sun, back: dark && papers.space[0], letter: (j) => pick(seed[j + 2], seed[j + 3]) });
  };

  let sheets = 0;
  const print = () => {
    const mine = ++sheets;
    heaven();
    tell();
    const left = [...order].sort((a, b) => Math.abs(a.top - scrollY) - Math.abs(b.top - scrollY));
    const next = () => {
      if (mine !== sheets || paint || !left.length) return;
      still(left.shift());
      setTimeout(next, 30);
    };
    next();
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
      const many = loose.b.length / 4;
      const chance = seeds(many);
      dust = made.group(many, chance);
      Object.assign(torn, { b: new Float32Array(many * 4), cb: new Uint8Array(many * 4), seeds: Array.from({ length: many }, (_, i) => [((i * 0.618034) % 1), chance[i * 4], chance[i * 4 + 2], (chance[i * 4] * 7.3) % 1]) });
      night = stars.slot();
      hull = craft.slot();
      motes = dust.slot();
      shreds = dust.slot();
      canvas.addEventListener('webglcontextlost', () => paint && giveUp());
    } else {
      settle();
      await document.fonts.load("700 48px 'Martian Mono'", GLYPHS).catch(() => {});
      canvas = document.createElement('canvas');
      holder.replaceChildren(canvas);
      ratio = sharp = Math.min(devicePixelRatio, 1.5);
    }
    fit();
    measure();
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
