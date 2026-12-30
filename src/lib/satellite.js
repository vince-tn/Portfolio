import { pause } from './maps';
import { random } from './sky';

const HULL = 0;
const METAL = 1;
const SOLAR = 2;
const NOZZLE = 3;
const LAMP = 4;
const PORTS = 5;
export const REACH = 5.3;

const cross = ([a, b, c], [x, y, z]) => [b * z - c * y, c * x - a * z, a * y - b * x];
const unit = (v) => {
  const size = Math.hypot(...v) || 1;
  return v.map((n) => n / size);
};
const same = (p) => p;

function kit() {
  const spots = [];
  const faces = [];
  const looks = [];
  const order = [];
  let count = 0;

  const add = (place, facing, uv, kind, dim, seed) => {
    spots.push(...place, ...uv);
    faces.push(...unit(facing).map((n) => Math.round(n * 127)), 0);
    looks.push(kind, Math.round(dim * 255), seed, 0);
    return count++;
  };

  const quad = (a, b, c, d) => order.push(a, b, c, a, c, d);

  const lathe = (outline, sides, kind, { put = same, spin = same, dim = 1, seed = 0, inside = false } = {}) => {
    const flip = inside ? -1 : 1;
    let run = 0;
    for (let i = 0; i < outline.length - 1; i++) {
      const [r, y] = outline[i];
      const [s, z] = outline[i + 1];
      const long = Math.hypot(s - r, z - y);
      const rise = z < y ? -1 : 1;
      const slope = [((z - y) / long) * rise, ((r - s) / long) * rise];
      const wide = Math.max(r, s);
      const first = count;
      for (let k = 0; k <= sides; k++) {
        const angle = (k / sides) * Math.PI * 2;
        const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
        const facing = spin([slope[0] * cos * flip, slope[1] * flip, slope[0] * sin * flip]);
        add(put([r * cos, y, r * sin]), facing, [angle * wide, run], kind, dim, seed);
        add(put([s * cos, z, s * sin]), facing, [angle * wide, run + long], kind, dim, seed);
      }
      for (let k = 0; k < sides; k++) {
        const at = first + k * 2;
        if (inside) quad(at, at + 1, at + 3, at + 2);
        else quad(at, at + 2, at + 3, at + 1);
      }
      run += long;
    }
  };

  const box = ([w, h, d], kind, { put = same, spin = same, dim = 1, seed = 0 } = {}) => {
    for (const [a, b, c] of [[0, 1, 2], [1, 2, 0], [2, 0, 1]]) {
      const size = [w, h, d].map((v) => v / 2);
      for (const way of [-1, 1]) {
        const facing = [0, 0, 0];
        facing[a] = way;
        const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([p, q]) => {
          const at = [0, 0, 0];
          at[a] = size[a] * way;
          at[b] = size[b] * p;
          at[c] = size[c] * q;
          return add(put(at), spin(facing), [size[b] * (p + 1), size[c] * (q + 1)], kind, dim, seed);
        });
        if (way > 0) quad(...corners);
        else quad(...corners.reverse());
      }
    }
  };

  const face = (points, facing, kind, { dim = 1, seed = 0 } = {}, uv = null) => {
    const side = Math.abs(facing[2]) > 0.95 ? [1, 0, 0] : unit(points[1].map((v, i) => v - points[0][i]));
    const up = cross(facing, side);
    const flat = points.map((p) => [side, up].map((axis) => axis.reduce((sum, v, i) => sum + v * (p[i] - points[0][i]), 0)));
    const own = points.map((p, i) => add(p, facing, uv ? uv[i] : flat[i], kind, dim, seed));
    for (let i = 1; i < own.length - 1; i++) order.push(own[0], own[i], own[i + 1]);
  };

  const loft = (rings, kind, more = {}, ends = true) => {
    const middle = (ring) => [0, 1, 2].map((i) => ring.reduce((sum, p) => sum + p[i], 0) / ring.length);
    const outward = (points, core) => {
      const facing = unit(cross(points[1].map((v, i) => v - points[0][i]), points[points.length - 1].map((v, i) => v - points[0][i])));
      const mid = middle(points);
      return facing.reduce((sum, v, i) => sum + v * (mid[i] - core[i]), 0) < 0 ? facing.map((v) => -v) : facing;
    };
    let run = 0;
    for (let i = 0; i < rings.length - 1; i++) {
      const [low, high] = [rings[i], rings[i + 1]];
      const [from, to] = [middle(low), middle(high)];
      const core = from.map((v, k) => (v + to[k]) / 2);
      const long = Math.hypot(...low[0].map((v, k) => high[0][k] - v));
      let round = 0;
      low.forEach((p, k) => {
        const next = (k + 1) % low.length;
        const points = [p, low[next], high[next], high[k]];
        const wide = Math.max(Math.hypot(...p.map((v, j) => low[next][j] - v)), Math.hypot(...high[k].map((v, j) => high[next][j] - v)));
        face(points, outward(points, core), kind, more, [[round, run], [round + wide, run], [round + wide, run + long], [round, run + long]]);
        round += wide;
      });
      run += long;
    }
    if (!ends) return;
    const all = middle(rings.map(middle));
    for (const ring of [rings[0], rings[rings.length - 1]]) face(ring, outward(ring, all), kind, more);
  };

  const along = (from, to) => {
    const up = unit(to.map((v, i) => v - from[i]));
    const side = unit(cross(up, Math.abs(up[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]));
    const front = cross(side, up);
    const spin = ([x, y, z]) => [0, 1, 2].map((i) => side[i] * x + up[i] * y - front[i] * z);
    return { spin, put: (p) => spin(p).map((v, i) => v + from[i]), long: Math.hypot(...to.map((v, i) => v - from[i])) };
  };

  const rod = (from, to, radius, kind = METAL, sides = 6, more = {}) => {
    const { spin, put, long } = along(from, to);
    lathe([[radius, 0], [radius, long]], sides, kind, { spin, put, ...more });
  };

  const done = () => ({ spots: new Float32Array(spots), faces: new Int8Array(faces), looks: new Uint8Array(looks), order: new Uint16Array(order) });
  return { lathe, box, rod, loft, along, done };
}

const ring = (angle, radius, y) => [Math.cos(angle) * radius, y, Math.sin(angle) * radius];
const turned = (angle, radius, y) => {
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
  const spin = ([x, h, z]) => [cos * x - sin * z, h, sin * x + cos * z];
  return { spin, put: (p) => spin([p[0] + radius, p[1] + y, p[2]]) };
};
const bell = (r, from, long) => Array.from({ length: 9 }, (_, i) => [r * (0.32 + 0.68 * Math.sqrt(i / 8)), from - (i / 8) * long]);

const FULL = Math.PI * 2;
const cut = (y, wide, deep = wide, { corner = 0.414, high = 0, side = 0 } = {}) => [[1, -corner], [1, corner], [corner, 1], [-corner, 1], [-1, corner], [-1, -corner], [-corner, -1], [corner, -1]].map(([x, z]) => [x * wide + side, y, z * deep + high]);

const hoop = (it, y, radius, thick, high, sides, kind = HULL, more = {}) => {
  const [low, top, near] = [y - high / 2, y + high / 2, radius - thick];
  it.lathe([[near, low], [radius, low], [radius, top], [near, top]], sides, kind, more);
  it.lathe([[near, low], [near, top]], sides, kind, { ...more, inside: true });
};

const girder = (it, from, to, wide, thick, kind = HULL, more = {}) => {
  const { spin, put, long } = it.along(from, to);
  it.box([thick, long, wide], kind, { spin, put: ([x, y, z]) => put([x, y + long / 2, z]), ...more });
};

const lattice = (it, from, to, radius, bays, { sides = 4, thick = 0.02, end = radius } = {}) => {
  const { put, long } = it.along(from, to);
  const at = (k, step) => put(ring(((k + 0.5) * FULL) / sides, radius + (end - radius) * (step / bays), (step / bays) * long));
  for (let k = 0; k < sides; k++) {
    it.rod(at(k, 0), at(k, bays), thick, HULL, 5);
    for (let step = 0; step <= bays; step++) {
      it.rod(at(k, step), at(k + 1, step), thick * 0.62, METAL, 4);
      if (step < bays) it.rod(at(k + (step % 2), step), at(k + 1 - (step % 2), step + 1), thick * 0.55, METAL, 4);
    }
  }
};

const WHEEL = { y: -1.75, out: 2.62, near: 2.28, wide: 1.36 };

function wheel(it, next) {
  const { y, out, near, wide } = WHEEL;
  const [low, top] = [y - wide / 2, y + wide / 2];
  it.lathe([[near, low], [out - 0.06, low]], 72, HULL, { seed: 20, dim: 0.8 });
  it.lathe([[out - 0.06, low], [out, low + 0.05], [out, low + 0.44]], 72, HULL, { seed: 24 });
  it.lathe([[out, low + 0.44], [out, top - 0.44]], 72, PORTS, { seed: 3 });
  it.lathe([[out, top - 0.44], [out, top - 0.05], [out - 0.06, top]], 72, HULL, { seed: 28 });
  it.lathe([[out - 0.06, top], [near, top]], 72, HULL, { seed: 32, dim: 0.8 });
  it.lathe([[near, low], [near, low + 0.4]], 72, HULL, { seed: 36, inside: true });
  it.lathe([[near, low + 0.4], [near, top - 0.4]], 72, PORTS, { seed: 9, inside: true });
  it.lathe([[near, top - 0.4], [near, top]], 72, HULL, { seed: 40, inside: true });
  for (const [at, high] of [[low + 0.45, 0.05], [top - 0.45, 0.05]]) hoop(it, at, out + 0.035, 0.05, high, 72, METAL);
  for (let i = 0; i < 36; i++) {
    const angle = (i / 36) * FULL;
    it.box([0.07, wide - 0.06, 0.05], HULL, { ...turned(angle, near - 0.03, y), seed: 50 + i });
    if (i % 9 < 5) {
      for (const way of [-1, 1]) {
        const spot = turned(angle, out + 0.02, y + way * 0.46);
        it.box([0.05, 0.36, 0.42], HULL, { ...spot, seed: 90, dim: 0.8 });
        it.box([0.075, 0.31, 0.37], SOLAR, { ...spot, seed: i + way });
      }
    } else {
      for (let k = 0; k < 4; k++) {
        const thick = 0.03 + next() * 0.09;
        const spot = turned(angle + (next() - 0.5) * 0.12, out + thick / 2, y + (next() < 0.5 ? -1 : 1) * (0.3 + next() * 0.24));
        it.box([thick, 0.06 + next() * 0.2, 0.07 + next() * 0.24], next() < 0.7 ? HULL : METAL, { ...spot, seed: Math.floor(next() * 200) });
      }
    }
    const rim = turned(angle + 0.05, (near + out) / 2, top + 0.015);
    it.box([0.16, 0.04, 0.1 + next() * 0.12], next() < 0.6 ? METAL : NOZZLE, { ...rim, seed: i });
  }
  for (let i = 0; i < 4; i++) {
    const angle = (i / 4) * FULL + 0.62;
    for (const way of [-1, 1]) {
      const spot = turned(angle + way * 0.045, out + 0.56, y);
      it.box([0.92, 0.3, 0.022], HULL, { ...spot, seed: 96, dim: 0.7 });
      it.box([0.86, 0.25, 0.034], SOLAR, { ...spot, seed: 4 + i });
    }
    it.box([0.16, 0.42, 0.4], HULL, { ...turned(angle, out + 0.06, y), seed: 99 });
    const [from, to] = [out, out + 0.5].map((radius) => ring(angle + 0.8, radius, y + 0.5));
    it.rod(from, to, 0.012, METAL, 4);
    it.box([0.05, 0.05, 0.05], LAMP, { ...turned(angle + 0.8, out + 0.52, y + 0.5), seed: i % 2 ? 1 : 3 });
  }
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * FULL + 0.2;
    const way = i % 2 ? 0.34 : -0.34;
    lattice(it, ring(angle, 0.36, y + way * 0.5), ring(angle, near, y + way), 0.13, 7, { sides: 3, thick: 0.018 });
    it.box([0.14, 0.34, 0.34], HULL, { ...turned(angle, near - 0.07, y + way), seed: 110 + i });
  }
}

function spine(it, next) {
  lattice(it, [0, -3.5, 0], [0, 2.35, 0], 0.42, 18, { thick: 0.026 });
  let y = -3.4;
  while (y < 2.2) {
    const long = 0.2 + next() * 0.34;
    const wide = 0.15 + next() * 0.1;
    it.lathe([[0, y], [wide - 0.03, y], [wide, y + 0.03], [wide, y + long - 0.03], [wide - 0.03, y + long], [0, y + long]], 16, next() < 0.65 ? HULL : METAL, { seed: Math.floor(next() * 200) });
    y += long + 0.05;
  }
  it.rod([0, -3.4, 0], [0, 2.3, 0], 0.09, METAL, 8);
  for (let i = 0; i < 16; i++) {
    const spot = turned(Math.floor(next() * 4) * (FULL / 4), 0.36, -3.1 + i * 0.33);
    it.box([0.1 + next() * 0.1, 0.12 + next() * 0.16, 0.14 + next() * 0.2], next() < 0.6 ? HULL : METAL, { ...spot, seed: i * 5 });
  }
  for (const [at, wide] of [[WHEEL.y - 0.36, 0.56], [WHEEL.y + 0.36, 0.56], [0.5, 0.52]]) it.loft([cut(at - 0.07, wide), cut(at + 0.07, wide)], HULL, { seed: 130 });
}

function frame(it, next) {
  const [y, far] = [1.12, 1.86];
  const corner = (k, radius = far, high = y) => ring((k * FULL) / 6, radius, high);
  for (let k = 0; k < 6; k++) {
    girder(it, corner(k), corner(k + 1), 0.36, 0.09, HULL, { seed: 140 + k * 7 });
    girder(it, corner(k, far + 0.055), corner(k + 1, far + 0.055), 0.05, 0.03, METAL);
    const { put, spin, long } = it.along(corner(k), corner(k + 1));
    for (let i = 0; i < 7; i++) {
      const at = ((i + 0.8) / 7.6) * long;
      const skip = next() < 0.3;
      it.box([0.115, 0.13, skip ? 0.1 : 0.2], NOZZLE, { spin, put: ([a, b, c]) => put([a, b + at, c + (skip ? 0.06 : 0)]) });
    }
    it.box([0.2, 0.44, 0.24], HULL, { ...turned((k * FULL) / 6, far, y), seed: 150 + k });
    it.rod(corner(k, 0.4, y - 0.5), corner(k, far - 0.06, y - 0.08), 0.026, METAL, 5);
    it.rod(corner(k, 0.4, y + 0.62), corner(k, far - 0.06, y + 0.08), 0.026, HULL, 5);
    it.rod(corner(k, far, y), corner(k, far + 0.34 + next() * 0.7, y + (next() - 0.5) * 0.3), 0.009, HULL, 4);
    const angle = ((k + 0.5) * FULL) / 6;
    if (k % 2) {
      const spot = turned(angle, 0.92, y);
      it.loft([cut(-0.36, 0.2, 0.26, { corner: 0.6 }), cut(-0.28, 0.27, 0.34, { corner: 0.6 }), cut(0.24, 0.27, 0.34, { corner: 0.6 }), cut(0.34, 0.18, 0.24, { corner: 0.6 })].map((points) => points.map(spot.put)), HULL, { seed: 160 + k });
      for (const at of [-0.16, 0.04]) it.loft([cut(at, 0.29, 0.36, { corner: 0.6 }), cut(at + 0.05, 0.29, 0.36, { corner: 0.6 })].map((points) => points.map(spot.put)), METAL);
      it.box([0.06, 0.06, 0.06], LAMP, { ...turned(angle, 1.24, y + 0.3), seed: k > 2 ? 2 : 1 });
    } else {
      for (let i = 0; i < 6; i++) it.box([0.14 + next() * 0.2, 0.1 + next() * 0.3, 0.12 + next() * 0.24], next() < 0.6 ? HULL : METAL, { ...turned(angle + (next() - 0.5) * 0.5, 0.62 + next() * 0.6, y + (next() - 0.5) * 0.44), seed: Math.floor(next() * 200) });
    }
    it.rod(ring(angle, 0.4, y), ring(angle, 1.56, y), 0.03, METAL, 5);
  }
}

const RIBS = [[2.14, 0.92], [2.52, 1.13], [2.92, 1.22], [3.32, 1.18], [3.7, 1.04], [4.04, 0.8], [4.3, 0.5]];

function cage(it, next) {
  RIBS.forEach(([y, radius], i) => {
    hoop(it, y, radius, 0.07, i % 2 ? 0.07 : 0.13, 48, HULL, { seed: 170 + i * 5 });
    if (i % 2 || i > 4) return;
    hoop(it, y, radius * 0.74, 0.05, 0.05, 36, METAL);
    for (let k = 0; k < 20; k++) {
      if ((k * 7 + i) % 10 < 3) continue;
      it.box([radius * 0.22, 0.04, 0.05], HULL, { ...turned((k / 20) * FULL, radius * 0.85, y), seed: k });
    }
  });
  for (let k = 0; k < 12; k++) {
    const angle = (k / 12) * FULL;
    for (let i = 0; i < RIBS.length - 1; i++) {
      const [from, to] = [ring(angle, RIBS[i][1] - 0.035, RIBS[i][0]), ring(angle, RIBS[i + 1][1] - 0.035, RIBS[i + 1][0])];
      if (next() < 0.24) girder(it, from, to, 0.24, 0.05, HULL, { seed: 180 + k });
      else it.rod(from, to, 0.018, METAL, 4);
      if (next() < 0.3) girder(it, ring(angle, RIBS[i][1] - 0.035, RIBS[i][0]), ring(angle + FULL / 12, RIBS[i + 1][1] - 0.035, RIBS[i + 1][0]), 0.05, 0.035, HULL, { seed: 190 });
    }
  }
  it.loft([cut(1.9, 0.42), cut(2.02, 0.6), cut(2.24, 0.6), cut(2.34, 0.42)], HULL, { seed: 200 });
  lattice(it, [0, 2.3, 0], [0, 4.3, 0], 0.3, 7, { thick: 0.022, end: 0.2 });
  for (let i = 0; i < 46; i++) {
    const y = 2.36 + next() * 1.7;
    const most = 0.28 + 0.54 * Math.sin(((y - 1.9) / 2.6) * Math.PI);
    const spot = turned(next() * FULL, 0.18 + next() * most * 0.8, y);
    it.box([0.08 + next() * 0.2, 0.08 + next() * 0.26, 0.08 + next() * 0.26], next() < 0.62 ? HULL : METAL, { ...spot, seed: Math.floor(next() * 200), dim: 0.7 + next() * 0.3 });
  }
  for (let i = 0; i < 10; i++) it.box([0.045, 0.045, 0.045], LAMP, { ...turned(next() * FULL, 0.6 + next() * 0.36, 2.4 + next() * 1.4), seed: 1 + (i % 3) });
  lattice(it, [0, 4.3, 0], [0.05, 4.82, 0], 0.12, 3, { sides: 3, thick: 0.014 });
  it.box([0.6, 0.06, 0.06], HULL, { put: ([a, b, c]) => [a, b + 4.62, c], seed: 210 });
  it.box([0.06, 0.05, 0.5], HULL, { put: ([a, b, c]) => [a, b + 4.5, c], seed: 211 });
  it.rod([0.05, 4.8, 0], [0.08, 5.1, 0], 0.01, METAL, 4);
  it.box([0.05, 0.05, 0.05], LAMP, { put: ([a, b, c]) => [a + 0.08, b + 5.1, c], seed: 1 });
}

function engines(it, next) {
  const bowl = [[-3.42, 0.78], [-3.7, 1.08], [-4.02, 1.2], [-4.32, 1.14]];
  bowl.forEach(([y, radius], i) => hoop(it, y, radius, 0.05, i % 3 ? 0.05 : 0.1, 48, HULL, { seed: 214 + i }));
  for (let k = 0; k < 18; k++) {
    const angle = (k / 18) * FULL;
    for (let i = 0; i < bowl.length - 1; i++) it.rod(ring(angle, bowl[i][1] - 0.025, bowl[i][0]), ring(angle, bowl[i + 1][1] - 0.025, bowl[i + 1][0]), 0.014, METAL, 4);
  }
  it.loft([cut(-3.9, 0.62), cut(-3.8, 0.72), cut(-3.52, 0.72), cut(-3.42, 0.5)], HULL, { seed: 222 });
  for (let i = 0; i < 14; i++) it.box([0.06 + next() * 0.08, 0.08 + next() * 0.14, 0.1 + next() * 0.18], next() < 0.5 ? METAL : HULL, { ...turned(((i % 8) * FULL) / 8, 0.74, -3.66 + (next() - 0.5) * 0.12), seed: i });
  for (let k = 0; k < 6; k++) it.rod(ring((k * FULL) / 6, 0.7, -3.6), ring((k * FULL) / 6, 1.12, -3.76), 0.03, HULL, 5);
  for (let k = 0; k < 4; k++) {
    const angle = ((k + 0.5) * FULL) / 4;
    const put = ([a, b, c]) => [a + Math.cos(angle) * 0.37, b, c + Math.sin(angle) * 0.37];
    it.lathe(bell(0.29, -3.88, 0.52).reverse(), 24, METAL, { put });
    it.lathe(bell(0.275, -3.88, 0.52).reverse(), 24, NOZZLE, { put, inside: true, dim: 0.6 });
    it.lathe([[0.275, -4.4], [0.3, -4.4], [0.3, -4.36], [0.285, -4.35]], 24, METAL, { put });
  }
}

export async function satellite() {
  const it = kit();
  const next = random(11);
  for (const part of [wheel, spine, frame, cage, engines]) {
    part(it, next);
    await pause();
  }
  return it.done();
}
