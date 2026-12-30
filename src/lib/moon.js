import { moon, slice, blade } from './logo';

const MOON = '#e9efea';
const FLASH = '#f7c04a';
const D = Math.SQRT1_2;

const half = (ring, nx, ny, c) => {
  const out = [];
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i];
    const b = ring[(i + 1) % ring.length];
    const da = a[0] * nx + a[1] * ny - c;
    const db = b[0] * nx + b[1] * ny - c;
    if (da >= 0) out.push(a);
    if (da >= 0 !== db >= 0) {
      const t = da / (da - db);
      out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
    }
  }
  return out;
};

const makePiece = (rings, from = {}) => {
  let minX = 9, minY = 9, maxX = -9, maxY = -9;
  for (const [x, y] of rings[0]) {
    minX = Math.min(minX, x);
    maxX = Math.max(maxX, x);
    minY = Math.min(minY, y);
    maxY = Math.max(maxY, y);
  }
  return {
    rings,
    cx: (minX + maxX) / 2,
    cy: (minY + maxY) / 2,
    size: Math.max(maxX - minX, maxY - minY),
    x: 0, y: 0, r: 0, vx: 0, vy: 0, vr: 0,
    ...from
  };
};

const easeOut = (t) => 1 - (1 - t) ** 4;
const clamp = (t) => Math.min(1, Math.max(0, t));

export function createMoon(canvas, { onCut, onReady }) {
  const ctx = canvas.getContext('2d');
  const whole = () => [makePiece(moon), makePiece(blade)];
  let pieces = whole();
  let at = { x: 0, y: 0, r: 1 };
  let dpr = 1;
  let frame = 0;
  let last = 0;
  let drift = 0;
  let intro = -1;
  let open = 0;
  let trail = null;
  let flash = null;

  const trace = (rings) => {
    ctx.beginPath();
    for (const ring of rings) {
      ring.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.closePath();
    }
  };

  const paint = (piece, dx = 0, dy = 0, alpha = 1) => {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(piece.cx + piece.x + dx, piece.cy + piece.y + dy);
    ctx.rotate(piece.r);
    ctx.translate(-piece.cx, -piece.cy);
    trace(piece.rings);
    ctx.fillStyle = MOON;
    ctx.fill('evenodd');
    ctx.restore();
  };

  const stroke = (a, b, width, alpha) => {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = FLASH;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(a[0], a[1]);
    ctx.lineTo(b[0], b[1]);
    ctx.stroke();
    ctx.restore();
  };

  const draw = () => {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(dpr * at.r, 0, 0, dpr * at.r, dpr * at.x, dpr * at.y);

    if (intro >= 0) {
      const [disc, sword] = pieces;
      paint(disc);
      const fall = clamp((intro - 1.05) / 0.75);
      if (fall < 1) {
        const s = fall * fall;
        paint(makePiece(slice), s * 0.55, s * 0.55 + s * s * 2.4);
      }
      const swing = clamp((intro - 1.45) / 0.6);
      if (swing > 0) {
        const s = (1 - easeOut(swing)) * -4.4;
        paint(sword, s, s);
      }
      const line = clamp((intro - 0.5) / 0.09);
      const fade = 1 - clamp((intro - 0.62) / 0.3);
      if (line > 0 && fade > 0) {
        const o = 0.82 * D;
        const from = [-o * D - 6, o * D - 6];
        stroke(from, [from[0] + 12 * line, from[1] + 12 * line], 0.012 + 0.02 * fade, fade);
      }
      return;
    }

    pieces.forEach((piece, i) => {
      if (open <= 0) return paint(piece);
      const sword = pieces.length === 2 ? i === 1 : piece.cy - piece.cx > 0.82;
      const s = open * open;
      if (sword) paint(piece, s * 4.6, s * 4.6);
      else paint(piece, s * 1.9, -s * 1.9, 1 - clamp((open - 0.55) / 0.4));
    });
    if (trail) stroke(trail[0], trail[1], 0.012, 0.9);
    if (flash) stroke(flash.a, flash.b, 0.03 * flash.t, flash.t);
  };

  const step = (now) => {
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    let busy = false;

    if (intro >= 0) {
      intro += dt;
      busy = true;
      if (intro > 2.1) {
        intro = -1;
        onReady();
      }
    }

    if (flash) {
      flash.t -= dt * 4;
      if (flash.t <= 0) flash = null;
      busy = true;
    }

    if (pieces.length > 2) {
      busy = true;
      drift -= dt;
      let rest = drift <= 0;
      for (const p of pieces) {
        if (drift > 0) {
          const drag = Math.exp(-1.5 * dt);
          p.vx *= drag;
          p.vy *= drag;
          p.vr *= drag;
        } else {
          p.vx += (-11 * p.x - 6.6 * p.vx) * dt;
          p.vy += (-11 * p.y - 6.6 * p.vy) * dt;
          p.vr += (-11 * p.r - 6.6 * p.vr) * dt;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.r += p.vr * dt;
        if (Math.abs(p.x) + Math.abs(p.y) + Math.abs(p.r) > 0.004) rest = false;
      }
      if (rest) pieces = whole();
    }

    draw();
    frame = busy ? requestAnimationFrame(step) : 0;
  };

  const wake = () => {
    if (frame) return;
    last = performance.now();
    frame = requestAnimationFrame(step);
  };

  const toLocal = (x, y) => [(x - at.x) / at.r, (y - at.y) / at.r];

  const cut = (a, b) => {
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const len = Math.hypot(dx, dy);
    if (len < 0.25 || intro >= 0 || open > 0) return false;
    const tx = dx / len;
    const ty = dy / len;
    const next = [];
    let hits = 0;
    for (const p of pieces) {
      const ox = p.cx + p.x;
      const oy = p.cy + p.y;
      const along = (ox - a[0]) * tx + (oy - a[1]) * ty;
      const inReach = along > -p.size * 0.4 && along < len + p.size * 0.4;
      const cos = Math.cos(-p.r);
      const sin = Math.sin(-p.r);
      const local = (x, y) => [
        (x - ox) * cos - (y - oy) * sin + p.cx,
        (x - ox) * sin + (y - oy) * cos + p.cy
      ];
      const q = local(a[0], a[1]);
      const nx = -ty * cos - tx * sin;
      const ny = -ty * sin + tx * cos;
      const c = q[0] * nx + q[1] * ny;
      const one = p.rings.map((ring) => half(ring, nx, ny, c)).filter((r) => r.length > 2);
      const two = p.rings.map((ring) => half(ring, -nx, -ny, -c)).filter((r) => r.length > 2);
      if (!inReach || pieces.length + hits > 40 || !half(p.rings[0], nx, ny, c + 0.02).length || !half(p.rings[0], -nx, -ny, 0.02 - c).length) {
        next.push(p);
        continue;
      }
      hits++;
      [[one, 1], [two, -1]].forEach(([rings, side]) => {
        const made = makePiece(rings);
        const rx = made.cx - p.cx;
        const ry = made.cy - p.cy;
        const rc = Math.cos(p.r);
        const rs = Math.sin(p.r);
        made.x = p.x + rx * rc - ry * rs - rx;
        made.y = p.y + rx * rs + ry * rc - ry;
        made.r = p.r;
        const push = 0.34 + Math.random() * 0.12;
        made.vx = p.vx * 0.5 + (-ty * side * push + tx * side * 0.22);
        made.vy = p.vy * 0.5 + (tx * side * push + ty * side * 0.22);
        made.vr = p.vr + side * (0.05 + Math.random() * 0.16);
        next.push(made);
      });
    }
    if (!hits) return false;
    pieces = next;
    drift = 1.9;
    flash = { a: [a[0] - tx * 0.5, a[1] - ty * 0.5], b: [b[0] + tx * 0.5, b[1] + ty * 0.5], t: 1 };
    onCut();
    wake();
    return true;
  };

  return {
    place(width, height, x, y, r) {
      dpr = Math.min(window.devicePixelRatio || 1, width > 1500 ? 1.5 : 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      at = { x, y, r };
      if (!frame) draw();
    },
    play() {
      intro = 0;
      wake();
    },
    skip() {
      if (intro < 0) return;
      intro = -1;
      onReady();
    },
    open(value) {
      if (value === open) return;
      open = value;
      if (value > 0 && pieces.length > 2) pieces = whole();
      if (!frame) draw();
    },
    drag(x0, y0, x1, y1) {
      trail = [toLocal(x0, y0), toLocal(x1, y1)];
      if (!frame) draw();
    },
    release(commit) {
      if (!trail) return;
      const [a, b] = trail;
      trail = null;
      if (!commit || !cut(a, b)) if (!frame) draw();
    },
    stop() {
      cancelAnimationFrame(frame);
    }
  };
}
