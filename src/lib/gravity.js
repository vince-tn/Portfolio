export const TILT = 1.42;
export const ROLL = 0.3;
export const ACROSS = 30;
export const PARTS = 12;
const PACE = 9;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const ease = (a, b, v) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

function disc(u, ex, b, lean) {
  const r = 1 / Math.max(u, 0.01);
  const body = ease(2.9, 3.5, r) * ease(15, 8.5, r);
  if (body < 0.01) return 0;
  const shift = Math.sqrt(1 - 1.5 / r) / (1 + Math.sqrt(0.5 / r ** 3) * b * ex * lean);
  return body * Math.pow(3.7 / r, 1.8) * 0.62 * Math.pow(shift, 2.8) * 2.3;
}

const halo = (b, ex, lean) => 1.5 * Math.exp(-(((b - 2.74) / 0.15) ** 2)) * Math.pow(1 / (1 + 0.36 * ex * lean), 2.8);

export function bend(x, y, tilt = TILT, roll = ROLL) {
  const qx = Math.cos(roll) * x + Math.sin(roll) * y;
  const qy = -Math.sin(roll) * x + Math.cos(roll) * y;
  const b = Math.max(Math.hypot(qx, qy), 0.02);
  const lean = Math.sin(tilt);
  const phi = Math.atan2(Math.cos(tilt), (-qy / b) * lean);
  let u = 0;
  let v = 1 / b;
  let h = phi / 14;
  let got = 0;
  for (let n = 0; n < 28; n++) {
    if (n === 14) {
      got = disc(u, qx / b, b, lean);
      h = 0.2244;
    }
    v += u * (1.5 * u - 1) * h * 0.5;
    u += v * h;
    v += u * (1.5 * u - 1) * h * 0.5;
    if (u > 1 || u < 0) return 1 - Math.exp(-got - halo(b, qx / b, lean) * (1 - Math.min(got, 1)));
  }
  got += (disc(u, qx / b, b, lean) * 1.8 + halo(b, qx / b, lean)) * (1 - Math.min(got, 1));
  return 1 - Math.exp(-got);
}

const track = (() => {
  const radius = (p) => 1.15 + 14.6 * Math.pow(1 - p, 0.82);
  const rates = Array.from({ length: 240 }, (_, i) => Math.pow(radius(i / 240) + 1.5, -1.8));
  const whole = rates.reduce((sum, rate) => sum + rate, 0);
  let turned = 0.7;
  return rates.map((rate, i) => {
    const r = radius(i / 240);
    const lie = 0.72 + 0.56 * ease(13, 4, r);
    const [x, y] = [r * Math.cos(turned), r * Math.sin(turned) * Math.cos(lie)];
    const point = [Math.cos(ROLL) * x - Math.sin(ROLL) * y, Math.sin(ROLL) * x + Math.cos(ROLL) * y, r * Math.sin(turned) * Math.sin(lie), r];
    turned += (rate / whole) * 2.5 * Math.PI;
    return point;
  });
})();

function along(p) {
  const at = clamp(p, 0, 0.9999) * (track.length - 1);
  const [a, b] = [track[Math.floor(at)], track[Math.ceil(at)]];
  return a.map((v, i) => v + (b[i] - v) * (at % 1));
}

export const START = along(0);

const lens = (deep) => 1.7 * Math.max(0, deep);
const seen = (x, y, deep) => {
  const far = Math.max(Math.hypot(x, y), 0.01);
  const k = (0.5 * (far + Math.sqrt(far * far + 4 * lens(deep)))) / far;
  return [x * k, y * k];
};

const parts = new Float32Array(PARTS * 4);
const forms = new Float32Array(PARTS * 4);

export function tide(s, handed) {
  const long = 0.24 * ease(0.3, 0.92, s);
  const head = s * 1.12;
  const many = long > 0.002 ? PARTS : 1;
  const wide = 1.5 - 0.95 * ease(0.28, 0.95, s);
  const points = Array.from({ length: many + 1 }, (_, i) => along(head + (i / PARTS - 0.5) * (many > 1 ? long : 0)));
  const edge = [1e3, -1e3, 1e3, -1e3];
  for (let i = 0; i < many; i++) {
    const [x, y, deep, r] = points[i];
    const [dx, dy] = [points[i + 1][0] - x, points[i + 1][1] - y];
    const gap = Math.hypot(dx, dy);
    const aim = gap > 1e-4 ? [dx / gap, dy / gap] : [1, 0];
    const at = head + (i / PARTS - 0.5) * long;
    const mass = many > 1 ? 1 / clamp((wide * 1.35) / Math.max(gap, 1e-4), 1, PARTS) : 1;
    parts.set([x, y, lens(deep), mass * Math.sqrt(1 - 1 / r) * ease(1, 0.965, at)], i * 4);
    forms.set([...aim, Math.max(1, (gap / wide) * 1.1), wide], i * 4);
    const spots = [seen(x, y, deep)];
    if (deep > 0.1) {
      const ring = Math.sqrt(lens(deep));
      spots.push([ring, ring], [-ring, -ring]);
    }
    for (const [sx, sy] of spots) {
      edge[0] = Math.min(edge[0], sx);
      edge[1] = Math.max(edge[1], sx);
      edge[2] = Math.min(edge[2], sy);
      edge[3] = Math.max(edge[3], sy);
    }
  }
  const [x, y, deep] = along(head);
  return { parts, forms, many, long, head, wide, edge, middle: seen(x, y, deep), power: handed ? 1 : ease(0, 0.12, s) };
}

export function strand({ head, long, wide }, [a, b, c, d], write) {
  const at = head + (a - 0.5) * long * 1.7;
  const [x, y, deep, r] = along(at);
  const off = wide * (0.25 + 1.1 * b * b) * ease(1.1, 5, r);
  const [sx, sy] = seen(x + Math.cos(c * 6.28318) * off, y + Math.sin(c * 6.28318) * off * 0.8, deep);
  const clear = deep > 0.02 ? ease(2.4, 2.9, Math.hypot(sx, sy)) : 1;
  write(sx, sy, clear * ease(0.02, 0.12, long) * ease(1, 0.965, at) * (0.45 + 0.55 * d));
}

export const swallow = (s) => ease(0.66, 0.92, s) * (s < 1 ? 1 : 0);
export const circle = (r) => Math.sqrt(0.5 * r) / Math.max(r - 1, 0.2);

export function bodies(most) {
  const all = [];
  const b = new Float32Array(most * 4);
  const cb = new Uint8Array(most * 4);
  let next = 0;
  let live = 0;
  return {
    b,
    cb,
    get live() {
      return live;
    },
    add(body) {
      all[next] = { age: 0, life: 9, drag: 0.03, size: 1, ...body };
      next = (next + 1) % most;
      live = Math.max(live, 1);
    },
    clear() {
      all.length = next = live = 0;
      cb.fill(0);
    },
    pull(body, seconds) {
      const parts = clamp(Math.ceil((seconds * PACE * 6) / Math.max(1, Math.hypot(body.x, body.y) - 1)), 2, 12);
      const h = (seconds * PACE) / parts;
      const keep = Math.exp(-h * body.drag);
      for (let i = 0; i < parts; i++) {
        const r = Math.hypot(body.x, body.y);
        if (r < 1.06) return false;
        const a = (-0.5 / ((r - 1) * (r - 1)) / r) * h;
        body.vx = (body.vx + body.x * a) * keep;
        body.vy = (body.vy + body.y * a) * keep;
        body.x += body.vx * h;
        body.y += body.vy * h;
      }
      return Math.hypot(body.x, body.y) > 1.06;
    },
    step(seconds, place) {
      live = 0;
      let eaten = 0;
      for (let i = 0; i < all.length; i++) {
        const body = all[i];
        if (!body) {
          cb[i * 4 + 3] = 0;
          continue;
        }
        body.age += seconds;
        let shown = 0;
        if (body.goal) {
          const t = clamp(body.age / body.life, 0, 1);
          const k = t * t * (3 - 2 * t);
          const lift = Math.sin(Math.PI * t) * body.lift;
          const x = body.x + (body.goal[0] - body.x) * k;
          const y = body.y + (body.goal[1] - body.y) * k - lift;
          b.set([x, y, 0, body.size * (1 - 0.45 * k)], i * 4);
          shown = ease(0, 0.08, t) * ease(1, 0.94, t);
          if (t >= 1) eaten++;
        } else {
          const kept = this.pull(body, seconds);
          const r = Math.hypot(body.x, body.y);
          if (!kept) eaten++;
          else {
            const far = Math.sqrt(1 + 1 / r) * place.unit;
            b.set([place.x + body.x * far, place.y - body.y * far, 0, body.size], i * 4);
            shown = Math.sqrt(1 - 1 / r) * ease(26, 18, r);
          }
          if (!kept || r > 27) body.age = 1e3;
        }
        if (body.age >= body.life) {
          all[i] = null;
          cb[i * 4 + 3] = 0;
          continue;
        }
        live++;
        const fade = body.goal ? 1 : ease(body.life, body.life - 2.5, body.age);
        const [red, green, blue] = place.tint(body.goal ? 0.9 : clamp(0.42 + 1.9 / Math.hypot(body.x, body.y) + (body.hot || 0), 0, 1));
        cb.set([red * 255, green * 255, blue * 255, shown * fade * 255], i * 4);
      }
      return eaten;
    }
  };
}
