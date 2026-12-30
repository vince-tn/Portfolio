import { horizon, lettering, logo, outline, pause, picture, planets, rocket, shape, ship, wallpaper } from './maps';
import { random } from './sky';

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

function solid(map, box, space, count, glyph, { sit = 0.5, plume, fill } = {}) {
  const scale = fill ? box.width / map.width : Math.min(box.width / map.width, box.height / map.height);
  const wide = map.width * scale;
  const tall = map.height * scale;
  const place = { left: box.left + (box.width - wide) / 2, top: box.top + (box.height - tall) * sit, width: wide, height: tall };
  const spare = plume ? Math.round(count * 0.14) : 0;
  const most = count - spare;
  const needed = (size) => (wide * tall * map.cover) / (size * WIDE * size * TALL);
  let size = glyph;
  if (needed(size) > most) size *= Math.sqrt(needed(size) / most);
  else size = Math.max(size * 0.74, size * Math.sqrt(needed(size) / most));
  const lay = () => {
    const cw = size * WIDE;
    const ch = size * TALL;
    const marks = [];
    for (let y = ch / 2; y < Math.min(tall, space.height * 1.6 - place.top); y += ch) {
      for (const span of spans(map, scale, y, ch, cw * 0.4)) for (const [x, stretch] of letters(span, cw)) marks.push([x, y, Math.min(1.06, stretch) * size]);
    }
    return marks;
  };
  let marks = lay();
  while (marks.length > most) {
    size *= 1.015;
    marks = lay();
  }
  if (!marks.length) return null;
  const out = blank(space, count, size);
  const deep = Math.min(wide, tall) * map.depth;
  const next = random(9);
  const list = marks.map(([x, y, own]) => [x, y, (i) => {
    const at = (Math.min(map.height - 1, (y / scale) | 0) * map.width + Math.min(map.width - 1, (x / scale) | 0)) * 4;
    const nx = map.data[at + 2] / 127.5 - 1;
    const ny = map.data[at + 3] / 127.5 - 1;
    out.b.set([place.left + x, place.top + y, Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny)) * deep, own], i * 4);
    out.cb.set([0, map.data[at + 1], 0, 255], i * 4);
  }]);
  if (plume) {
    const reach = tall * 0.5;
    for (let j = 0; j < spare; j++) {
      const f = next();
      const side = (next() + next() - 1) * wide * 0.16 * (1 + f * 1.6);
      list.push([wide / 2 + side, tall * 0.965 + f * reach, (i) => {
        out.b.set([place.left + wide / 2 + side, place.top + tall * 0.965 + f * reach, 0, size * 1.2], i * 4);
        out.cb.set([255, 200, 0, 255], i * 4);
      }]);
    }
  }
  spread(out, list, count);
  return { ...out, map, box: place, size };
}

function wall(map, rects, space, count) {
  const all = rects.reduce((sum, { width, height }) => sum + width * height, 0);
  const size = Math.max(9, Math.sqrt(all / (count * 0.99) / (WIDE * TALL)));
  const out = blank(space, count, size);
  const cw = size * WIDE;
  const ch = size * TALL;
  const list = [];
  const { left, right } = rects.reduce((edge, r) => ({ left: Math.min(edge.left, r.left), right: Math.max(edge.right, r.right) }), { left: 1e6, right: 0 });
  for (let x = left + cw / 2; x < right; x += cw) {
    rects.forEach((r, tile) => {
      if (x - cw / 2 < r.left || x + cw / 2 > r.right) return;
      const scale = Math.max(r.width / map.width, r.height / map.height);
      for (let y = r.top + ch / 2; y + ch / 2 < r.bottom; y += ch) {
        const mx = Math.min(map.width - 1, ((x - r.left) / scale) | 0);
        const my = Math.min(map.height - 1, ((y - r.top) / scale) | 0);
        const at = ((tile * map.height + my) * map.width + mx) * 4;
        list.push([x, y, (i) => {
          out.b.set([x, y, 0, size * 1.08], i * 4);
          out.cb.set([map.data[at], map.data[at + 1], map.data[at + 2], 255], i * 4);
        }]);
      }
    });
  }
  if (!list.length) return null;
  spread(out, list, count);
  return { ...out, map: null, box: null, size };
}

const maps = {
  logo: () => logo(),
  shape: ({ value }) => shape(value),
  text: ({ value, box }) => lettering(value, box.width / box.height),
  path: ({ value }) => outline(value),
  rocket: () => rocket(),
  planets: () => planets(),
  horizon: () => horizon(),
  ship: () => ship(),
  wall: () => wallpaper(),
  picture: ({ value }) => picture(value)
};

export async function make(scene, space, count, glyph) {
  const { type, box, rects } = scene;
  if (type === 'wall') return wall(await maps.wall(), rects, space, count);
  if (!box || box.width < 20 || box.height < 20) return { ...blank(space, count, glyph), map: null, box: null, size: glyph };
  const map = await maps[type](scene);
  if (!map) return null;
  await pause();
  return solid(map, box, space, count, glyph, { sit: scene.sit, plume: type === 'rocket', fill: type === 'horizon' });
}

export const single = async (type, value) => ({ map: await maps[type]({ value }) });
