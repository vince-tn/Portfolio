import { ACROSS, ROLL, TILT, bend } from './gravity';
import { lettering, logo, outline, pause, picture, shape, ship } from './maps';
import { random } from './sky';
import { glance, pose } from './station';

const WIDE = 0.6;
const TALL = 0.94;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

function blank(space, count, glyph) {
  const next = random(5);
  const b = new Float32Array(count * 4);
  const cb = new Uint8Array(count * 4);
  for (let i = 0; i < count; i++) {
    b[i * 4] = ((i + next()) / count) * space.width;
    b[i * 4 + 1] = next() * space.height;
    b[i * 4 + 3] = glyph;
  }
  return { b, cb };
}

function near(list) {
  const split = (part, axis, deep) => {
    if (part.length < 3 || deep > 11) return part;
    part.sort((a, b) => a[axis] - b[axis]);
    const half = part.length >> 1;
    return [...split(part.slice(0, half), 1 - axis, deep + 1), ...split(part.slice(half), 1 - axis, deep + 1)];
  };
  return split(list, 1, 0);
}

function spread(out, list, count) {
  const step = count / list.length;
  near(list).forEach(([, , write], j) => {
    const from = Math.ceil(j * step - 1e-6);
    const to = Math.min(count, Math.max(from + 1, Math.ceil((j + 1) * step - 1e-6)));
    if (from >= count) return;
    write(from);
    for (let i = from + 1; i < to; i++) {
      out.b.copyWithin(i * 4, from * 4, from * 4 + 4);
      out.cb.copyWithin(i * 4, from * 4, from * 4 + 4);
      out.cb[i * 4 + 3] = 0;
    }
  });
}

function spans(map, scale, y, tall, least) {
  const rows = [-0.32, 0, 0.32].map((d) => clamp(((y + d * tall) / scale) | 0, 0, map.height - 1) * map.width);
  const found = [];
  let from = -1;
  for (let x = 0; x <= map.width; x++) {
    const inside = x < map.width && rows.reduce((sum, row) => sum + map.data[(row + x) * 4], 0) > 382;
    if (inside && from < 0) from = x;
    if (!inside && from >= 0) {
      if ((x - from) * scale > least) found.push([from * scale, x * scale]);
      from = -1;
    }
  }
  return found;
}

function letters([from, to], wide) {
  const whole = to - from;
  const even = (start, length, many) => Array.from({ length: many }, (_, i) => [start + (length * (i + 0.5)) / many, length / many / wide]);
  if (whole < wide * 10) return even(from, whole, Math.max(1, Math.round(whole / wide)));
  const first = Math.ceil(from / wide) + 4;
  const last = Math.floor(to / wide) - 4;
  const left = first * wide - from;
  const right = to - last * wide;
  return [...even(from, left, Math.round(left / wide)), ...even(first * wide, (last - first) * wide, last - first), ...even(last * wide, right, Math.round(right / wide))];
}

function solid(map, box, space, count, glyph, { sit = 0.5 } = {}) {
  const scale = Math.min(box.width / map.width, box.height / map.height);
  const wide = map.width * scale;
  const tall = map.height * scale;
  const place = { left: box.left + (box.width - wide) / 2, top: box.top + (box.height - tall) * sit, width: wide, height: tall };
  const needed = (size) => (wide * tall * map.cover) / (size * WIDE * size * TALL);
  let size = glyph;
  if (needed(size) > count) size *= Math.sqrt(needed(size) / count);
  else size = Math.max(size * 0.74, size * Math.sqrt(needed(size) / count));
  const lay = () => {
    const cw = size * WIDE;
    const ch = size * TALL;
    const marks = [];
    for (let y = ch / 2; y < tall; y += ch) {
      for (const span of spans(map, scale, y, ch, cw * 0.4)) for (const [x, stretch] of letters(span, cw)) marks.push([x, y, Math.min(1.06, stretch) * size]);
    }
    return marks;
  };
  let marks = lay();
  while (marks.length > count) {
    size *= 1.015;
    marks = lay();
  }
  if (!marks.length) return null;
  const out = blank(space, count, size);
  const deep = Math.min(wide, tall) * map.depth;
  const list = marks.map(([x, y, own]) => [x, y, (i) => {
    const at = (Math.min(map.height - 1, (y / scale) | 0) * map.width + Math.min(map.width - 1, (x / scale) | 0)) * 4;
    const nx = map.data[at + 2] / 127.5 - 1;
    const ny = map.data[at + 3] / 127.5 - 1;
    out.b.set([place.left + x, place.top + y, Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny)) * deep, own], i * 4);
    out.cb.set([0, map.data[at + 1], 0, 255], i * 4);
  }]);
  spread(out, list, count);
  return { ...out, map, box: place, size };
}

const poses = [[0, 0, 0], [2.4, -0.3, -0.2], [4.9, 0.3, -0.2], [7.3, -0.3, 0.2], [9.8, 0.3, 0.2]].map((at) => pose(...at));
const kinds = {
  hole: {
    wide: ACROSS,
    tall: 13.6,
    shift: [1, 0.35],
    across: 200,
    slant: ROLL,
    fit: ({ width, height }) => Math.min(height / 10.9, width / (width > height * 2 ? 23 : 12)),
    seen: (x, y) => Math.max(bend(x, y, TILT, 0), bend(x, y, TILT - 0.09, -0.06), bend(x, y, TILT + 0.09, 0.06)) > 0.045 || (Math.abs(x) < 9 && Math.max(bend(x, y, 1.24, 0), bend(x, y, 1.08, 0)) > 0.14),
    tone: (x, y) => bend(x, y, TILT, 0),
    loose: 0.45
  },
  station: {
    wide: 2.5,
    tall: 2.5,
    fit: ({ width, height }) => Math.min(width, height) / 2.5,
    across: 90,
    seen: (x, y) => Math.hypot(x, y) < 1.24 && poses.some((from) => glance(x, y, from) > 0),
    tone: (x, y) => glance(x, y),
    loose: 0.05
  }
};

function field(kind, box, space, count, glyph) {
  const { wide, tall, fit, seen, tone, loose, slant = 0, across = 150, shift = [0, 0] } = kinds[kind];
  const [cos, sin] = [Math.cos(slant), Math.sin(slant)];
  const unit = fit(box);
  const place = { left: box.left + box.width / 2 + (shift[0] - wide / 2) * unit, top: box.top + box.height / 2 + (shift[1] - tall / 2) * unit, width: wide * unit, height: tall * unit };
  const down = Math.round((across * tall) / wide);
  const cell = wide / across;
  const near = new Uint8Array(across * down);
  const reach = Math.ceil(loose / cell);
  for (let j = 0; j < down; j++) {
    for (let i = 0; i < across; i++) {
      if (!seen((i + 0.5) * cell - wide / 2, tall / 2 - (j + 0.5) * cell)) continue;
      for (let y = Math.max(0, j - reach); y <= Math.min(down - 1, j + reach); y++) near.fill(1, y * across + Math.max(0, i - reach), y * across + Math.min(across, i + reach + 1));
    }
  }
  const lay = (size) => {
    const marks = [];
    for (let y = size * 0.47; y < place.height; y += size * TALL) {
      const row = Math.min(down - 1, (y / unit / cell) | 0) * across;
      for (let x = size * 0.3; x < place.width; x += size * WIDE) {
        if (!near[row + Math.min(across - 1, (x / unit / cell) | 0)]) continue;
        const [dx, dy] = [x - place.width / 2, y - place.height / 2];
        const left = place.left + place.width / 2 + dx * cos + dy * sin;
        if (left > -size && left < space.width + size) marks.push([x, y, left, place.top + place.height / 2 - dx * sin + dy * cos]);
      }
    }
    return marks;
  };
  let size = glyph * 0.74;
  let marks = lay(size);
  while (marks.length > count) {
    size *= Math.max(1.01, Math.sqrt(marks.length / count));
    marks = lay(size);
  }
  if (!marks.length) return null;
  const out = blank(space, count, size);
  spread(out, marks.map(([x, y, left, top]) => [x, y, (i) => {
    out.b.set([left, top, 0, size], i * 4);
    out.cb.set([0, clamp(tone(x / unit - wide / 2, tall / 2 - y / unit), 0, 1) * 255, 0, 255], i * 4);
  }]), count);
  return { ...out, kind, map: null, box: place, size };
}

const maps = {
  logo: () => logo(),
  shape: ({ value }) => shape(value),
  text: ({ value, box }) => lettering(value, box.width / box.height),
  path: ({ value }) => outline(value),
  ship: () => ship(),
  picture: ({ value }) => picture(value)
};

export async function make(scene, space, count, glyph) {
  const { type, box } = scene;
  if (!box || box.width < 20 || box.height < 20) return { ...blank(space, count, glyph), map: null, box: null, size: glyph };
  if (kinds[type]) return field(type, box, space, count, glyph);
  const map = await maps[type](scene);
  if (!map) return null;
  await pause();
  return solid(map, box, space, count, glyph, { sit: scene.sit });
}

export const single = async (type, value) => ({ map: await maps[type]({ value }) });
