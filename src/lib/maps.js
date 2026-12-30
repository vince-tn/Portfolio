import { blade, moon } from './logo';

const cache = new Map();
const MOST = 16;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export const keep = (key, make) => {
  if (!cache.has(key)) {
    const made = make().then((map) => (map?.data ? Object.assign(map, { key }) : map));
    cache.set(key, made);
    made.catch(() => cache.delete(key));
    if (cache.size > MOST) cache.delete(cache.keys().next().value);
  }
  return cache.get(key);
};

export const pause = () => (globalThis.scheduler?.yield ? globalThis.scheduler.yield() : new Promise((done) => setTimeout(done)));

function sheet(width, height) {
  const canvas = typeof document === 'undefined' ? new OffscreenCanvas(width, height) : document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas.getContext('2d', { willReadFrequently: true });
}

function blur(values, width, height, reach) {
  const pass = (from, to, length, lines, step, jump) => {
    for (let line = 0; line < lines; line++) {
      let sum = 0;
      const at = line * jump;
      for (let i = -reach; i < length; i++) {
        const add = i + reach;
        if (add < length) sum += from[at + add * step];
        if (i - reach - 1 >= 0) sum -= from[at + (i - reach - 1) * step];
        if (i >= 0) to[at + i * step] = sum / (reach * 2 + 1);
      }
    }
  };
  const a = new Float32Array(values.length);
  const b = new Float32Array(values.length);
  pass(values, a, width, height, 1, width);
  pass(a, b, height, width, width, 1);
  pass(b, a, width, height, 1, width);
  pass(a, b, height, width, width, 1);
  return b;
}

function finish(width, height, data, extra) {
  let cover = 0;
  for (let i = 0; i < width * height; i++) if (data[i * 4] > 110) cover++;
  if (cover < 40) return null;
  return { width, height, data, cover: cover / (width * height), depth: 0.05, fill: 0.12, ...extra };
}

function bevel(solid, width, height, strength) {
  const reach = Math.max(2, Math.round(Math.min(width, height) / 52));
  const soft = blur(solid, width, height, reach);
  return (x, y) => {
    const i = y * width + x;
    const dx = soft[y * width + Math.min(width - 1, x + 2)] - soft[y * width + Math.max(0, x - 2)];
    const dy = soft[Math.min(height - 1, y + 2) * width + x] - soft[Math.max(0, y - 2) * width + x];
    const k = strength * reach * (solid[i] > 0 ? 1 : 0.6);
    const nx = -dx * k;
    const ny = -dy * k;
    const size = Math.max(1, Math.hypot(nx, ny) / 0.92);
    return [nx / size, ny / size];
  };
}

function trace(pen, { light = 0.44, strength = 0.9, extra } = {}) {
  const { width: wide, height: tall } = pen.canvas;
  const from = pen.getImageData(0, 0, wide, tall).data;
  let left = wide;
  let right = 0;
  let top = tall;
  let bottom = 0;
  for (let i = 0; i < wide * tall; i++) {
    if (from[i * 4 + 3] > 90) {
      const x = i % wide;
      const y = (i / wide) | 0;
      left = Math.min(left, x);
      right = Math.max(right, x);
      top = Math.min(top, y);
      bottom = Math.max(bottom, y);
    }
  }
  if (right <= left || bottom <= top) return null;
  left = Math.max(0, left - 2);
  top = Math.max(0, top - 2);
  const width = Math.min(wide, right + 3) - left;
  const height = Math.min(tall, bottom + 3) - top;
  const solid = new Float32Array(width * height);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) solid[y * width + x] = from[((y + top) * wide + x + left) * 4 + 3] / 255;
  const lean = strength ? bevel(solid, width, height, strength) : () => [0, 0];
  const data = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = y * width + x;
      const [nx, ny] = lean(x, y);
      data[i * 4] = solid[i] * 255;
      data[i * 4 + 1] = (typeof light === 'function' ? light(from[((y + top) * wide + x + left) * 4] / 255) : light) * 255;
      data[i * 4 + 2] = 127.5 + nx * 127;
      data[i * 4 + 3] = 127.5 + ny * 127;
    }
  }
  return finish(width, height, data, extra);
}

const rings = (pen, paths) => {
  pen.beginPath();
  for (const ring of paths) {
    ring.forEach(([x, y], i) => (i ? pen.lineTo(x, y) : pen.moveTo(x, y)));
    pen.closePath();
  }
  pen.fill('evenodd');
};

export const logo = () =>
  keep('logo', async () => {
    const scale = 292;
    const left = 1.15;
    const top = 1.01;
    const width = Math.round(2.16 * scale);
    const height = Math.round(2.79 * scale);
    const part = (paths) => {
      const pen = sheet(width, height);
      pen.setTransform(scale, 0, 0, scale, left * scale, top * scale);
      rings(pen, paths);
      return pen.getImageData(0, 0, width, height).data;
    };
    const disc = part(moon.slice(0, 2));
    const shine = part(moon.slice(2));
    const stick = part(blade);
    await pause();
    const solid = new Float32Array(width * height);
    for (let i = 0; i < solid.length; i++) solid[i] = stick[i * 4 + 3] / 255;
    const lean = bevel(solid, width, height, 0.75);
    await pause();
    const data = new Uint8Array(width * height * 4);
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const i = (y * width + x) * 4;
        const onStick = stick[i + 3] > 20;
        let nx;
        let ny;
        if (onStick) [nx, ny] = lean(x, y);
        else {
          nx = x / scale - left;
          ny = y / scale - top;
          const far = Math.hypot(nx, ny);
          if (far > 0.995) {
            nx *= 0.995 / far;
            ny *= 0.995 / far;
          }
        }
        data[i] = Math.max(disc[i + 3], shine[i + 3], stick[i + 3]);
        data[i + 1] = shine[i + 3] > 60 ? 235 : onStick ? 128 : 118;
        data[i + 2] = 127.5 + nx * 127;
        data[i + 3] = 127.5 + ny * 127;
      }
    }
    return finish(width, height, data, { depth: 0.16, fill: 0.16, disc: [left / 2.16, top / 2.79, 1 / 2.16] });
  });

export const picture = (src, options) =>
  keep(src, async () => {
    const response = await fetch(src);
    if (!response.ok || !response.headers.get('content-type')?.startsWith('image/')) throw new Error(`Missing ${src}`);
    const image = await createImageBitmap(await response.blob());
    const scale = Math.min(1, 620 / Math.max(image.width, image.height));
    const pen = sheet(Math.round(image.width * scale), Math.round(image.height * scale));
    pen.drawImage(image, 0, 0, pen.canvas.width, pen.canvas.height);
    image.close();
    return trace(pen, options);
  });

export const shape = (name) => picture(`/shapes/${name.replace(/[^a-z0-9]+/g, '-')}.webp`, { light: (v) => 0.16 + v * 0.62, strength: 0.8 });

function wrap(pen, words, ratio) {
  let best = null;
  for (let rows = 1; rows <= Math.min(words.length, 5); rows++) {
    const goal = pen.measureText(words.join(' ')).width / rows;
    const out = [''];
    for (const word of words) {
      const line = out[out.length - 1];
      const longer = line ? `${line} ${word}` : word;
      if (line && out.length < rows && pen.measureText(longer).width > goal * 1.12) out.push(word);
      else out[out.length - 1] = longer;
    }
    const wide = Math.max(...out.map((line) => pen.measureText(line).width));
    const size = Math.min(ratio / wide, 1 / (out.length * 100));
    if (!best || size > best.size) best = { size, out, wide };
  }
  return best;
}

const face = () =>
  keep('face', async () => {
    if (typeof document !== 'undefined') return document.fonts.load("800 100px 'Martian Mono'");
    const made = await new FontFace('Martian Mono', 'url(/fonts/martian-mono.woff2)', { weight: '100 800', stretch: '75% 112.5%' }).load();
    globalThis.fonts.add(made);
    return made;
  });

export const lettering = (text, ratio) =>
  keep(`text ${text} ${ratio.toFixed(1)}`, async () => {
    await face();
    const probe = sheet(1, 1);
    const style = (size) => `800 ${size}px 'Martian Mono', monospace`;
    probe.font = style(100);
    const { out, wide } = wrap(probe, text.trim().split(/\s+/), ratio);
    const scale = Math.min(620 / wide, 420 / (out.length * 100));
    const pen = sheet(Math.ceil(wide * scale) + 24, Math.ceil(out.length * 100 * scale) + 50);
    pen.font = style(100 * scale);
    pen.textBaseline = 'alphabetic';
    out.forEach((line, i) => pen.fillText(line, 12, 12 + (i * 100 + 80) * scale));
    return trace(pen, { light: 0.5 });
  });

export const outline = (path) =>
  keep(`path ${path}`, async () => {
    const pen = sheet(380, 380);
    pen.scale(3.8, 3.8);
    pen.fill(new Path2D(path), 'evenodd');
    return trace(pen);
  });

function body(width, height, extra) {
  const data = new Uint8Array(width * height * 4);
  const tall = new Float32Array(width * height).fill(-1);
  for (let i = 0; i < width * height; i++) data[i * 4 + 2] = data[i * 4 + 3] = 127;
  const put = (x, y, z, light, nx, ny, edge = 1) => {
    const i = y * width + x;
    if (x < 0 || y < 0 || x >= width || y >= height || z < tall[i]) return;
    tall[i] = z;
    data[i * 4] = Math.max(data[i * 4], edge * 255);
    data[i * 4 + 1] = clamp(light, 0, 1) * 255;
    data[i * 4 + 2] = 127.5 + nx * 127;
    data[i * 4 + 3] = 127.5 + ny * 127;
  };
  return {
    turn({ along, middle, from, to, radius, light = 0.46, upright = true, near = 0 }) {
      for (let a = Math.round(from * along); a < Math.round(to * along); a++) {
        const t = (a / along - from) / (to - from);
        const r = radius(t);
        const slope = (radius(Math.min(1, t + 0.01)) - radius(Math.max(0, t - 0.01))) / (0.02 * (to - from) * along);
        const lie = 1 / Math.hypot(1, slope);
        const tone = typeof light === 'function' ? light(t) : light;
        for (let c = Math.ceil(middle - r); c <= middle + r; c++) {
          const side = clamp((c - middle) / Math.max(0.5, r), -1, 1);
          const across = side * lie;
          const down = -slope * lie * 0.9;
          const z = near + Math.sqrt(1 - side * side) * r;
          if (upright) put(c, a, z, tone, across, down);
          else put(a, c, z, tone, down, across);
        }
      }
    },
    plate(points, light, nx = 0, ny = 0) {
      const pen = sheet(width, height);
      rings(pen, [points]);
      const { data: from } = pen.getImageData(0, 0, width, height);
      for (let i = 0; i < width * height; i++) if (from[i * 4 + 3] > 20) put(i % width, (i / width) | 0, 0, light, nx, ny, from[i * 4 + 3] / 255);
    },
    ball(cx, cy, r, tone) {
      for (let y = Math.max(0, Math.floor(cy - r)); y <= Math.min(height - 1, cy + r + 1); y++) {
        for (let x = Math.max(0, Math.floor(cx - r)); x <= Math.min(width - 1, cx + r + 1); x++) {
          const far = Math.hypot(x - cx, y - cy);
          if (far > r + 0.7) continue;
          const nx = clamp((x - cx) / r, -0.99, 0.99);
          const ny = clamp((y - cy) / r, -0.99, 0.99);
          const lean = Math.max(1, Math.hypot(nx, ny) / 0.995);
          put(x, y, 1, tone(nx / lean, ny / lean), nx / lean, ny / lean, clamp(r + 0.7 - far, 0, 1));
        }
      }
    },
    done: () => finish(width, height, data, extra)
  };
}

const bands = (cuts, base, low) => (t) => (cuts.some((cut) => Math.abs(t - cut) < 0.006) ? low : base);

export const rocket = () =>
  keep('rocket', async () => {
    const wide = 260;
    const along = 1000;
    const it = body(wide, along, { depth: 0.12, fill: 0.55 });
    const mid = 130;
    const part = (from, to, radius, light) => it.turn({ along, middle: mid, from, to, radius, light });
    it.plate([[mid - 50, 700], [mid - 124, 880], [mid - 124, 930], [mid - 50, 880]], 0.5, -0.5, 0);
    it.plate([[mid + 50, 700], [mid + 124, 880], [mid + 124, 930], [mid + 50, 880]], 0.3, 0.5, 0);
    part(0, 0.05, () => 2.5, 0.6);
    part(0.045, 0.2, (t) => 5 + 37 * Math.pow(Math.sin((t * Math.PI) / 2), 0.8), 0.52);
    part(0.2, 0.4, () => 42, bands([0.03, 0.5, 0.97], 0.52, 0.12));
    part(0.4, 0.45, (t) => 42 + 18 * t, 0.2);
    part(0.45, 0.86, () => 60, (t) => (Math.abs(t - 0.28) < 0.008 || Math.abs(t - 0.62) < 0.008 ? 0.1 : t > 0.3 && t < 0.38 ? 0.2 : 0.52));
    part(0.86, 0.9, (t) => 60 - 8 * t, 0.2);
    for (const x of [-32, 32, 0]) it.turn({ along, middle: mid + x, from: 0.895, to: 0.965, radius: (t) => 9 + 13 * Math.sqrt(t), light: 0.36, near: x ? 0 : 4 });
    for (const y of [262, 288, 314]) for (const x of [-18, 0, 18]) it.turn({ along, middle: mid + x, from: y / along, to: (y + 9) / along, radius: () => 4.5, light: 0.02, near: 60 });
    return it.done();
  });

export const ship = () =>
  keep('ship', async () => {
    const along = 1000;
    const tall = 150;
    const it = body(along, tall, { depth: 0, fill: 0.72 });
    const mid = 75;
    const part = (from, to, radius, light, middle = mid, near = 0) => it.turn({ along, middle, from, to, radius, light, upright: false, near });
    const lines = (count, width, base, low) => (t) => ((t * count) % 1 < width ? low : base);
    part(0, 0.035, () => 1.6, 0.5);
    part(0.03, 0.2, (t) => 34 * Math.pow(t, 0.55), (t) => (t > 0.42 && t < 0.52 ? 0.02 : 0.56));
    part(0.2, 0.31, () => 34, lines(4, 0.08, 0.56, 0.14));
    part(0.31, 0.335, (t) => 34 - 14 * t, 0.22);
    part(0.335, 0.66, () => 17, lines(13, 0.18, 0.46, 0.12));
    it.plate([[455, 10], [540, 10], [556, 62], [440, 62]], 0.6, 0, -0.35);
    it.plate([[455, 140], [540, 140], [556, 88], [440, 88]], 0.34, 0, 0.35);
    for (const x of [470, 492, 514]) it.plate([[x, 10], [x + 3, 10], [x + 3, 62], [x, 62]], 0.1);
    part(0.66, 0.7, (t) => 17 + 26 * t, 0.24);
    part(0.7, 0.87, () => 43, lines(3, 0.05, 0.56, 0.12));
    part(0.87, 0.9, (t) => 43 - 9 * t, 0.2);
    for (const y of [-24, 24, 0]) part(0.895, 1, (t) => 9 + 9 * Math.sqrt(t), 0.34, mid + y, y ? 0 : 4);
    for (const x of [0.225, 0.245, 0.265, 0.285]) part(x, x + 0.008, () => 5, 0.02, mid - 8, 60);
    return it.done();
  });

const noise = (() => {
  const grid = Array.from({ length: 4096 }, (_, i) => ((Math.sin(i * 127.1 + 11.7) * 43758.5453) % 1 + 1) % 1);
  const at = (x, y) => grid[((y & 63) << 6) | (x & 63)];
  const soft = (x, y) => {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const fx = x - ix;
    const fy = y - iy;
    const u = fx * fx * (3 - 2 * fx);
    const v = fy * fy * (3 - 2 * fy);
    return (at(ix, iy) * (1 - u) + at(ix + 1, iy) * u) * (1 - v) + (at(ix, iy + 1) * (1 - u) + at(ix + 1, iy + 1) * u) * v;
  };
  return (x, y) => soft(x, y) * 0.55 + soft(x * 2.1, y * 2.1) * 0.28 + soft(x * 4.3, y * 4.3) * 0.17;
})();

export const planets = () =>
  keep('planets', async () => {
    const it = body(520, 900, { depth: 0.1, fill: 0.2, disc: [0.5, 642 / 900, 256 / 520], aim: -Math.PI / 2 });
    it.ball(260, 62, 34, () => 0.4);
    await pause();
    it.ball(260, 258, 92, (x, y) => 0.24 + 0.3 * noise(x * 3 + 9, y * 3 + 4));
    await pause();
    it.ball(260, 642, 256, (x, y) => 0.12 + 0.52 * noise(x * 2.2 + 20 + y, y * 7 + 3 + Math.sin(x * 2) * 0.6));
    return it.done();
  });

export const horizon = () =>
  keep('horizon', async () => {
    const it = body(900, 420, { depth: 0.05, fill: 0.2, disc: [0.5, 700 / 420, 680 / 900], aim: -Math.PI / 2 });
    it.ball(450, 700, 680, (x, y) => 0.14 + 0.5 * noise(x * 6 + 20 + y, y * 16 + 3 + Math.sin(x * 5) * 0.6));
    return it.done();
  });

export const wallpaper = () =>
  keep('wall', async () => {
    const image = await createImageBitmap(await (await fetch('/work/wall.webp')).blob());
    const pen = sheet(image.width, image.height);
    pen.drawImage(image, 0, 0);
    const tiles = image.height / 80;
    image.close();
    return { width: pen.canvas.width, height: 80, tiles, data: pen.getImageData(0, 0, pen.canvas.width, pen.canvas.height).data };
  });
