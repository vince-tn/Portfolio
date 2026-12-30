import { random } from './sky';

export const WIDE = 0.6;
export const TALL = 0.94;

export function blank(space, count, glyph) {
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

export function spread(out, list, count) {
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
