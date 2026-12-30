import { blade, moon } from './logo';

const cache = new Map();
const MOST = 16;
const flat = { depth: 0, crisp: 1 };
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
  return { width, height, data, cover: cover / (width * height), depth: 0.05, ...extra };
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

function veil(data, width, height) {
  const solid = new Float32Array(width * height);
  for (let i = 0; i < solid.length; i++) solid[i] = data[i * 4];
  const soft = blur(solid, width, height, Math.max(3, Math.round(Math.min(width, height) / 42)));
  for (let i = 0; i < solid.length; i++) data[i * 4 + 2] = soft[i];
}

function trace(pen, { light = 0.44, strength = 0.9, round = 0, extra } = {}) {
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
  const lean = round ? (x, y) => [(x / width - 0.42) * round, (y / height - 0.42) * round] : strength ? bevel(solid, width, height, strength) : () => [0, 0];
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
  if (extra?.crisp) veil(data, width, height);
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
    const data = new Uint8Array(width * height * 4);
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const i = (y * width + x) * 4;
        const across = x / scale - left;
        const down = y / scale - top;
        const lean = (across * 0.55 + down * 0.83 + 1) / 2;
        data[i] = Math.max(disc[i + 3], shine[i + 3], stick[i + 3]);
        data[i + 1] = 255 * (shine[i + 3] > 60 ? 0.92 : stick[i + 3] > 20 ? clamp(0.86 - 0.34 * lean, 0.4, 0.86) : clamp(1.04 - 0.8 * lean, 0.3, 0.98));
        data[i + 2] = data[i + 3] = 127;
      }
    }
    await pause();
    veil(data, width, height);
    return finish(width, height, data, { depth: 0, crisp: 1, disc: [left / 2.16, top / 2.79, 1 / 2.16] });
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

export const shape = (name) => picture(`/shapes/${name.replace(/[^a-z0-9]+/g, '-')}.webp`, { light: (v) => 0.2 + v * 0.72, strength: 0, extra: flat });

export const portrait = () => picture('/art/paul.webp', { light: (v) => v, round: 0.7, extra: { depth: 0.3, real: 1, disc: [0.36, 0.33, 0.4] } });
export const rabbit = () => picture('/art/rabbit.webp', { light: (v) => v, round: 0.8, extra: { depth: 0.2, real: 0.7, drop: true, disc: [0.52, 0.5, 0.66] } });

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
    return trace(pen, { light: 0.62, strength: 0, extra: flat });
  });

export const outline = (path) =>
  keep(`path ${path}`, async () => {
    const pen = sheet(380, 380);
    pen.scale(3.8, 3.8);
    pen.fill(new Path2D(path), 'evenodd');
    return trace(pen, { light: 0.62, strength: 0, extra: flat });
  });
