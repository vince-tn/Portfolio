import { ramp } from '../data/colours';

const PHI = 0.6180339887498949;
const cache = new Map();

function random(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const pause = () => (window.scheduler?.yield ? window.scheduler.yield() : new Promise((done) => setTimeout(done)));

async function each(count, work) {
  let began = performance.now();
  for (let i = 0; i < count; i++) {
    work(i);
    if ((i & 511) === 511 && performance.now() - began > 5) {
      await pause();
      began = performance.now();
    }
  }
}

function sheet(width, height) {
  const canvas = document.createElement('canvas');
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

function read(pen) {
  const { width, height } = pen.canvas;
  const { data } = pen.getImageData(0, 0, width, height);
  const total = width * height;
  const sums = new Float32Array(total + 1);
  const light = new Uint8Array(total);
  let left = width;
  let right = 0;
  let top = height;
  let bottom = 0;
  for (let i = 0; i < total; i++) {
    const a = data[i * 4 + 3];
    light[i] = data[i * 4];
    sums[i + 1] = sums[i] + (a > 40 ? a / 255 : 0);
    if (a > 90) {
      const x = i % width;
      const y = (i / width) | 0;
      if (x < left) left = x;
      if (x > right) right = x;
      if (y < top) top = y;
      if (y > bottom) bottom = y;
    }
  }
  if (sums[total] < 60) return null;
  return { width, height, sums, light, left, top, wide: right - left + 1, tall: bottom - top + 1 };
}

function carve(pen) {
  const { width, height } = pen.canvas;
  const picture = pen.getImageData(0, 0, width, height);
  const { data } = picture;
  const solid = new Float32Array(width * height);
  for (let i = 0; i < solid.length; i++) solid[i] = data[i * 4 + 3] / 255;
  const reach = Math.max(2, Math.round(Math.min(width, height) / 60));
  const soft = blur(solid, width, height, reach);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = y * width + x;
      if (!solid[i]) continue;
      const before = soft[Math.max(0, y - reach) * width + Math.max(0, x - reach)];
      const after = soft[Math.min(height - 1, y + reach) * width + Math.min(width - 1, x + reach)];
      data[i * 4] = Math.max(0, Math.min(255, 118 + (after - before) * 190));
    }
  }
  pen.putImageData(picture, 0, 0);
  return read(pen);
}

async function picture(src) {
  const response = await fetch(src);
  if (!response.ok || !response.headers.get('content-type')?.startsWith('image/')) throw new Error(`Missing ${src}`);
  const image = await createImageBitmap(await response.blob());
  const scale = Math.min(1, 520 / Math.max(image.width, image.height));
  const pen = sheet(Math.round(image.width * scale), Math.round(image.height * scale));
  pen.drawImage(image, 0, 0, pen.canvas.width, pen.canvas.height);
  image.close();
  return read(pen);
}

function wrap(pen, words, ratio) {
  let best = null;
  const lines = Math.min(words.length, 5);
  for (let rows = 1; rows <= lines; rows++) {
    const goal = pen.measureText(words.join(' ')).width / rows;
    const out = [''];
    for (const word of words) {
      const line = out[out.length - 1];
      const longer = line ? `${line} ${word}` : word;
      if (line && out.length < rows && pen.measureText(longer).width > goal * 1.12) out.push(word);
      else out[out.length - 1] = longer;
    }
    const wide = Math.max(...out.map((line) => pen.measureText(line).width));
    const size = Math.min(ratio / wide, 1 / (out.length * 92));
    if (!best || size > best.size) best = { size, out, wide };
  }
  return best;
}

async function lettering(text, ratio) {
  await document.fonts.load("800 100px 'Host Grotesk'");
  const probe = sheet(1, 1);
  const face = (size) => `800 ${size}px 'Host Grotesk', sans-serif`;
  probe.font = face(100);
  const { out, wide } = wrap(probe, text.trim().split(/\s+/), ratio);
  const scale = Math.min(620 / wide, 420 / (out.length * 92));
  const pen = sheet(Math.ceil(wide * scale) + 24, Math.ceil(out.length * 92 * scale) + 40);
  pen.font = face(100 * scale);
  pen.textBaseline = 'alphabetic';
  out.forEach((line, i) => pen.fillText(line, 12, 12 + (i * 92 + 76) * scale));
  return carve(pen);
}

function outline(path) {
  const pen = sheet(320, 320);
  pen.scale(3.2, 3.2);
  pen.fill(new Path2D(path), 'evenodd');
  pen.setTransform(1, 0, 0, 1, 0, 0);
  return carve(pen);
}

async function solid(map, box, count, look, { shade = 0, order = 'up' } = {}) {
  const scale = Math.min(box.width / map.wide, box.height / map.tall);
  const left = box.left + (box.width - map.wide * scale) / 2 - map.left * scale;
  const top = box.top + (box.height - map.tall * scale) / 2 - map.top * scale;
  const xy = new Float32Array(count * 2);
  const rgba = new Uint8Array(count * 4);
  const next = random(7);
  const tone = ramp(look);
  const full = map.sums[map.sums.length - 1];
  await each(count, (i) => {
    const want = ((i * PHI + 0.5) % 1) * full;
    let a = 0;
    let b = map.sums.length - 1;
    while (b - a > 1) {
      const middle = (a + b) >> 1;
      if (map.sums[middle] <= want) a = middle;
      else b = middle;
    }
    const x = a % map.width;
    const y = (a / map.width) | 0;
    const high = (y - map.top) / map.tall;
    const wide = (x - map.left) / map.wide;
    xy[i * 2] = left + (x + next()) * scale;
    xy[i * 2 + 1] = top + (y + next()) * scale;
    const light = map.light[a] / 255;
    tone(light * 0.66 + high * 0.3 + shade + (next() - 0.5) * 0.17, rgba, i * 4);
    const wait = order === 'across' ? wide * 0.72 : (1 - high) * 0.66;
    rgba[i * 4 + 3] = (0.12 + wait + next() * 0.2) * 255;
  });
  const size = Math.sqrt((full * scale * scale * 2) / count);
  return { xy, rgba, size: Math.min(4.2, Math.max(1.25, size)), loose: Math.min(190, box.height * 0.34) };
}

async function pixels(image, ratio) {
  if (!image.complete) await image.decode();
  const wide = 420;
  const tall = Math.max(1, Math.round(wide / ratio));
  const scale = Math.max(wide / image.naturalWidth, tall / image.naturalHeight);
  const response = await fetch(image.currentSrc);
  const small = await createImageBitmap(await response.blob(), {
    resizeWidth: Math.round(image.naturalWidth * scale),
    resizeHeight: Math.round(image.naturalHeight * scale),
    resizeQuality: 'medium'
  });
  const pen = sheet(wide, tall);
  pen.drawImage(small, (wide - small.width) / 2, 0);
  small.close();
  return { wide, tall, data: pen.getImageData(0, 0, wide, tall).data };
}

const shot = (image, { width, height }) => keep(`photo ${image.currentSrc} ${(width / height).toFixed(2)}`, () => pixels(image, width / height));

async function photo({ wide, tall, data }, box, count) {
  const xy = new Float32Array(count * 2);
  const rgba = new Uint8Array(count * 4);
  const next = random(11);
  await each(count, (i) => {
    const x = (0.5 + i * 0.7548776662466927) % 1;
    const y = (0.5 + i * 0.5698402909980532) % 1;
    const at = (((y * tall) | 0) * wide + ((x * wide) | 0)) * 4;
    xy[i * 2] = box.left + x * box.width;
    xy[i * 2 + 1] = box.top + y * box.height;
    for (let c = 0; c < 3; c++) rgba[i * 4 + c] = data[at + c];
    rgba[i * 4 + 3] = (0.08 + (1 - y) * 0.5 + next() * 0.22) * 255;
  });
  return { xy, rgba, size: Math.sqrt((box.width * box.height) / count) * 1.34, loose: 46 };
}

const spare = (height) => {
  const screen = document.querySelector('.screen.is-active');
  if (!screen) return height;
  if (screen.scrollHeight - screen.clientHeight > 1) return 0;
  return height - Math.max(...[...screen.children].map((child) => child.getBoundingClientRect().bottom));
};

async function dunes(space, count, look, seed) {
  const { width, height } = space;
  const xy = new Float32Array(count * 2);
  const rgba = new Uint8Array(count * 4);
  const next = random(seed * 97 + 3);
  const tone = ramp(look);
  const rise = Math.min(height * 0.13, 130, Math.max(12, (spare(height) - 10) / 1.6));
  const sink = rise < 14 ? 30 : 0;
  const crest = (x, k, s) => Math.pow(0.5 + 0.5 * Math.sin(x * k + s + Math.sin(x * k + s) * 0.55), 1.4);
  const long = width / 620;
  let area = 0;
  await each(count, (i) => {
    const x = (0.5 + i * 0.7548776662466927) % 1;
    const back = i % 3 === 0;
    const h = back
      ? rise * (0.5 + 1.1 * crest(x * long, 2.6, seed * 2.1 + 2))
      : rise * (0.16 + 0.86 * crest(x * long, 3.7, seed * 1.3));
    area += h;
    const depth = Math.pow(next(), 1.35);
    xy[i * 2] = x * (width + 40) - 20;
    xy[i * 2 + 1] = height - h * (1 - depth) + 1 + sink;
    tone((back ? 0.62 : 0.8) - depth * (back ? 0.4 : 0.95) + (next() - 0.5) * 0.2, rgba, i * 4);
    rgba[i * 4 + 3] = next() * 0.55 * 255;
  });
  const size = Math.sqrt(((area / count) * width * 1.5) / count);
  return { xy, rgba, size: Math.min(3, Math.max(1.3, size)), loose: 0 };
}

const keep = (key, make) => {
  if (!cache.has(key)) {
    const made = make();
    cache.set(key, made);
    made.catch(() => cache.delete(key));
  }
  return cache.get(key);
};

export async function gather(scene, space, count, look) {
  const { type, value, element } = scene;
  if (type === 'dunes') return dunes(space, count, look, value);
  const { left, top, width, height } = element.getBoundingClientRect();
  const box = { left, top, width, height };
  if (type === 'photo') {
    return photo(await shot(value(), box), box, count);
  }
  if (type === 'text') {
    const ratio = width / height;
    const map = await keep(`text ${value} ${ratio.toFixed(1)}`, () => lettering(value, ratio));
    return map && solid(map, box, count, look, { order: 'across' });
  }
  if (type === 'path') {
    const map = outline(value);
    return map && solid(map, box, count, look);
  }
  const src = type === 'shape' ? `/shapes/${value.replace(/[^a-z0-9]+/g, '-')}.webp` : value;
  const map = await keep(src, () => picture(src));
  return map && solid(map, box, count, look, scene);
}

export const warm = (src) => keep(src, () => picture(src)).catch(() => {});
export const ready = (image) => shot(image, image.getBoundingClientRect()).catch(() => {});
