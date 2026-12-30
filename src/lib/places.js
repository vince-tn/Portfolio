import { horizon, lettering, logo, outline, pause, picture, planets, rocket, shape, ship, wallpaper } from './maps';
import { random } from './sky';

const WIDE = 0.6;
const TALL = 0.94;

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

function spread(out, list, count) {
  const step = count / list.length;
  const used = new Uint8Array(count);
  list.forEach((write, j) => {
    const i = Math.min(count - 1, Math.floor(j * step));
    used[i] = 1;
    write(i);
  });
  return used;
}

function solid(map, box, space, count, glyph, { sit = 0.5, plume, fill } = {}) {
  const scale = fill ? box.width / map.width : Math.min(box.width / map.width, box.height / map.height);
  const wide = map.width * scale;
  const tall = map.height * scale;
  const place = { left: box.left + (box.width - wide) / 2, top: box.top + (box.height - tall) * sit, width: wide, height: tall };
  const spare = plume ? Math.round(count * 0.14) : 0;
  const most = (count - spare) * 0.96;
  const needed = (size) => (wide * tall * map.cover) / (size * WIDE * size * TALL);
  let size = glyph;
  if (needed(size) > most) size *= Math.sqrt(needed(size) / most);
  else size = Math.max(size * 0.74, size * Math.sqrt(needed(size) / most));
  const out = blank(space, count, size);
  const deep = Math.min(wide, tall) * map.depth;
  const list = [];
  const cw = size * WIDE;
  const ch = size * TALL;
  const next = random(9);
  for (let x = place.left + cw / 2; x < place.left + wide; x += cw) {
    for (let y = place.top + ch / 2; y < Math.min(place.top + tall, space.height + ch); y += ch) {
      const mx = Math.min(map.width - 1, ((x - place.left) / scale) | 0);
      const my = Math.min(map.height - 1, ((y - place.top) / scale) | 0);
      const at = (my * map.width + mx) * 4;
      const near = (dx, dy) => {
        const qx = Math.min(map.width - 1, Math.max(0, mx + Math.round((dx * cw) / scale)));
        const qy = Math.min(map.height - 1, Math.max(0, my + Math.round((dy * ch) / scale)));
        return map.data[(qy * map.width + qx) * 4];
      };
      if (map.data[at] < 90 && Math.max(near(-0.4, 0), near(0.4, 0), near(0, -0.35), near(0, 0.35)) < 150) continue;
      const nx = map.data[at + 2] / 127.5 - 1;
      const ny = map.data[at + 3] / 127.5 - 1;
      const z = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny)) * deep;
      list.push((i) => {
        out.b.set([x, y, z, size], i * 4);
        out.cb.set([0, map.data[at + 1], 0, 255], i * 4);
      });
    }
  }
  if (!list.length) return null;
  if (list.length > count - spare) list.length = count - spare;
  if (plume) {
    const reach = tall * 0.5;
    for (let j = 0; j < spare; j++) {
      const f = next();
      const side = (next() + next() - 1) * wide * 0.16 * (1 + f * 1.6);
      list.push((i) => {
        out.b.set([place.left + wide / 2 + side, place.top + tall * 0.965 + f * reach, 0, size * 1.2], i * 4);
        out.cb.set([255, 200, 0, 255], i * 4);
      });
    }
  }
  spread(out, list, count);
  return { ...out, map, box: place, size };
}

function wall(map, rects, space, count) {
  const all = rects.reduce((sum, { width, height }) => sum + width * height, 0);
  const size = Math.max(9, Math.sqrt(all / (count * 0.95) / (WIDE * TALL)));
  const out = blank(space, count, size);
  const cw = size * WIDE;
  const ch = size * TALL;
  const list = [];
  const { left, right } = rects.reduce((edge, r) => ({ left: Math.min(edge.left, r.left), right: Math.max(edge.right, r.right) }), { left: 1e6, right: 0 });
  for (let x = left + cw / 2; x < right; x += cw) {
    rects.forEach((r, tile) => {
      if (x - cw / 2 < r.left || x + cw / 2 > r.right || r.bottom < 0 || r.top > space.height) return;
      const scale = Math.max(r.width / map.width, r.height / map.height);
      for (let y = r.top + ch / 2; y + ch / 2 < r.bottom; y += ch) {
        const mx = Math.min(map.width - 1, ((x - r.left) / scale) | 0);
        const my = Math.min(map.height - 1, ((y - r.top) / scale) | 0);
        const at = ((tile * map.height + my) * map.width + mx) * 4;
        list.push((i) => {
          out.b.set([x, y, 0, size * 1.08], i * 4);
          out.cb.set([map.data[at], map.data[at + 1], map.data[at + 2], 255], i * 4);
        });
      }
    });
  }
  if (!list.length) return null;
  if (list.length > count) list.length = count;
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
