const VERTEX = `#version 300 es
void main() {
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(p * 2. - 1., 0., 1.);
}`;

const FRAGMENT = `#version 300 es
precision highp float;
uniform sampler2D map;
uniform float height;
uniform vec4 box;
uniform vec2 dir, focus, soft, glowDir;
uniform float len, up, split, detail, glow, cool, warm, melt, grain;
uniform vec3 paper;
out vec4 color;
const int TAPS = 34;
float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * .1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
float line(float x) {
  float i = floor(x), f = fract(x);
  f = f * f * (3. - 2. * f);
  return mix(hash(vec2(i, 7.)), hash(vec2(i + 1., 7.)), f);
}
void main() {
  vec2 frag = vec2(gl_FragCoord.x, height - gl_FragCoord.y);
  vec2 uv = (frag - box.xy) / box.zw;
  vec2 size = vec2(box.z / box.w, 1.);
  vec2 p = (uv - focus) * size;
  float along = dot(p, dir);
  float across = dot(p, vec2(-dir.y, dir.x));
  float streak = line(across * 70. + 140.) * .55 + line(across * 210. + 390.) * .45;
  float reach = mix(smoothstep(soft.x, soft.y, abs(along)), 1., melt);
  float l = .004 + (len * (along < 0. ? up : 1.) + melt * .34) * reach * (.48 + 1.04 * streak);
  float k = split * (.12 + .88 * reach);
  vec2 stride = dir * l / size;
  float jitter = hash(floor(frag / grain));
  float lod = max(0., log2(l * float(textureSize(map, 0).y) / float(TAPS))) * .9 + reach * 2.;
  vec3 a = vec3(0.), w = vec3(0.);
  for (int i = 0; i < TAPS; i++) {
    float t = (float(i) + jitter) / float(TAPS) * 2. - 1.;
    vec4 s = textureLod(map, uv + stride * t, lod);
    float lum = s.a > .01 ? clamp(s.r / s.a, 0., 1.) : 0.;
    vec3 amount = s.a * max(vec3(0.), 1. - detail * lum * mix(vec3(.72, .8, 1.), vec3(1.), max(0., detail - 1.)));
    vec3 q = vec3(t - k, abs(t) - k * .35, t + k);
    vec3 g = exp(-vec3(5., 3.4, 5.) * q * q);
    a += g * amount;
    w += g;
  }
  a /= w;
  float heat = along / soft.y;
  a.r *= 1. - warm * smoothstep(0., .95, heat);
  a.g *= 1. - warm * .42 * smoothstep(.15, 1., heat);
  a.b *= 1. - cool * smoothstep(-.05, -.95, heat);
  float shade = 0.;
  for (int i = 1; i <= 9; i++) {
    float t = (float(i) + jitter - .5) / 9.;
    shade += textureLod(map, uv - glowDir * t / size, 3.5 + 2.5 * t).a * (1. - t * .7);
  }
  shade *= glow / 9.;
  float n = hash(floor(frag / grain) * 1.7 + 3.) - .5;
  a = clamp(a + a * (1. - a) * n * 1.1, 0., 1.);
  float keep = 1. - smoothstep(.45, 1., melt);
  a *= keep;
  shade *= keep * keep;
  vec3 through = exp(-vec3(3.7, 3.1, 1.95) * a - vec3(0., .85, 1.7) * shade * (1. + n * .8));
  vec3 c = max(paper * through, vec3(.035, .03, .11));
  c = clamp(c + n * .045 * smoothstep(0., .12, max(a.g, shade)), 0., 1.);
  vec3 open = c / paper;
  float alpha = clamp(1. - min(open.r, min(open.g, open.b)), 0., 1.);
  color = vec4(max(c - paper * (1. - alpha), 0.), alpha);
}`;

const DEFAULTS = {
  dir: [0, 1],
  focus: [0.5, 0.4],
  soft: [0.02, 0.32],
  len: 0.15,
  up: 0.7,
  split: 0.42,
  detail: 0.95,
  glow: 0.55,
  glowDir: [0.2, 0.1],
  cool: 0.9,
  warm: 1
};

const PAPER = [0.89, 0.902, 0.933];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

function compile(gl) {
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, FRAGMENT]
  ]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  const at = {};
  const count = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < count; i++) {
    const { name } = gl.getActiveUniform(program, i);
    at[name] = gl.getUniformLocation(program, name);
  }
  return at;
}

async function pixels(source) {
  if (typeof source === 'function') return createImageBitmap(await source(), { premultiplyAlpha: 'premultiply' });
  const res = await fetch(source);
  return createImageBitmap(await res.blob(), { premultiplyAlpha: 'premultiply' });
}

function start() {
  const surface = document.createElement('canvas');
  const gl = surface.getContext('webgl2', {
    alpha: true,
    premultipliedAlpha: true,
    antialias: false,
    failIfMajorPerformanceCaveat: true
  });
  const at = gl && compile(gl);
  if (!at) return null;

  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const items = new Set();
  const pointer = { x: 0, y: 0, on: false };
  let quality = 1;
  let slow = 0;
  let tested = false;
  let stopped = false;
  let frame = 0;
  let last = 0;

  const upload = (image) => {
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return texture;
  };

  const measure = (item) => {
    const c = item.canvas.getBoundingClientRect();
    const f = item.frame.getBoundingClientRect();
    const area = c.width * c.height;
    const budget = (innerWidth < 800 ? 5e5 : 1.1e6) * quality;
    const scale = Math.min(devicePixelRatio, 1.5, Math.sqrt(budget / Math.max(1, area)));
    item.w = Math.max(1, Math.round(c.width * scale));
    item.h = Math.max(1, Math.round(c.height * scale));
    item.box = [(f.left - c.left) * scale, (f.top - c.top) * scale, f.width * scale, f.height * scale];
    item.scale = scale;
    item.top = f.top + scrollY;
    item.left = f.left;
    item.width = f.width;
    item.height = f.height;
    if (item.canvas.width !== item.w || item.canvas.height !== item.h) {
      item.canvas.width = item.w;
      item.canvas.height = item.h;
    }
    item.drawn = '';
  };

  const draw = (item) => {
    const { w, h, look } = item;
    if (surface.width < w) surface.width = w;
    if (surface.height < h) surface.height = h;
    gl.viewport(0, surface.height - h, w, h);
    gl.enable(gl.SCISSOR_TEST);
    gl.scissor(0, surface.height - h, w, h);
    gl.bindTexture(gl.TEXTURE_2D, item.texture);
    gl.uniform1f(at.height, surface.height);
    gl.uniform4fv(at.box, item.box);
    gl.uniform2fv(at.dir, look.dir);
    gl.uniform2fv(at.focus, item.focus);
    gl.uniform2fv(at.soft, look.soft);
    gl.uniform2fv(at.glowDir, look.glowDir);
    for (const key of ['len', 'up', 'split', 'detail', 'glow', 'cool', 'warm']) gl.uniform1f(at[key], look[key]);
    gl.uniform1f(at.melt, item.melt);
    gl.uniform1f(at.grain, Math.max(1, item.scale));
    gl.uniform3fv(at.paper, PAPER);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    item.context.clearRect(0, 0, w, h);
    item.context.drawImage(surface, 0, 0, w, h, 0, 0, w, h);
  };

  const stop = () => {
    stopped = true;
    for (const item of [...items]) item.onStop();
  };

  const test = (item, tries = 0) => {
    tested = true;
    if (stopped || !items.has(item)) return;
    const pixel = new Uint8Array(4);
    draw(item);
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
    const began = performance.now();
    draw(item);
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
    const cost = performance.now() - began;
    if (cost > 90 && tries < 2) setTimeout(test, 500, item, tries + 1);
    else if (cost > 90) stop();
    else if (cost > 28) {
      quality = Math.max(0.5, 28 / cost);
      items.forEach(measure);
    }
  };

  const aim = (item) => {
    const middle = (item.top - scrollY + item.height * 0.5) / innerHeight;
    const goal = [...item.look.focus];
    if (still.matches) return { melt: 0, goal };
    const arrive = item.first ? 0 : smooth(0.86, 1.3, middle);
    const leave = item.last ? 0 : smooth(0.22, -0.32, middle);
    if (pointer.on) {
      const x = (pointer.x - item.left) / item.width;
      const y = (pointer.y - item.top + scrollY) / item.height;
      if (x > -0.15 && x < 1.15 && y > -0.05 && y < 1.05) {
        goal[0] = clamp(x, 0.1, 0.9);
        goal[1] = clamp(y, 0.12, 0.88);
      }
    }
    return { melt: Math.max(arrive, leave), goal };
  };

  const tick = (now) => {
    frame = 0;
    if (stopped) return;
    const gap = now - last;
    const dt = clamp(gap / 1000, 0.001, 0.05);
    last = now;
    let busy = false;
    for (const item of items) {
      if (!item.near || !item.texture) continue;
      const { melt, goal } = aim(item);
      const pace = 1 - Math.exp(-dt * (item.settled ? 9 : 2.4));
      const turn = 1 - Math.exp(-dt * 4.5);
      if (still.matches) {
        item.melt = melt;
        item.focus = goal;
      } else {
        item.melt += (melt - item.melt) * pace;
        item.focus = item.focus.map((v, i) => v + (goal[i] - v) * turn);
        if (Math.abs(melt - item.melt) < 0.002) {
          item.melt = melt;
          item.settled = true;
        }
      }
      const key = `${item.melt.toFixed(3)} ${item.focus.map((v) => v.toFixed(3))}`;
      if (key !== item.drawn) {
        item.drawn = key;
        busy = true;
        draw(item);
      }
      if (item.melt !== melt) busy = true;
    }
    if (busy) {
      slow = gap > 27 && gap < 1500 ? slow + (gap > 60 ? 3 : 1) : Math.max(0, slow - 0.5);
      if (slow > 14) {
        if (quality <= 0.3) {
          stop();
          return;
        }
        quality = Math.max(0.3, quality * 0.55);
        slow = 0;
        items.forEach(measure);
      }
      wake();
    }
  };

  const wake = () => {
    if (!frame) frame = requestAnimationFrame(tick);
  };

  const load = (item) => {
    if (item.loading) return;
    item.loading = true;
    pixels(item.source)
      .then((image) => {
        if (!items.has(item)) return;
        item.texture = upload(image);
        image.close();
        measure(item);
        if (!tested) test(item);
        if (stopped) return;
        item.canvas.dataset.ready = '';
        wake();
      })
      .catch(() => {
        item.loading = false;
      });
  };

  const sight = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        const item = [...items].find((i) => i.canvas === entry.target);
        if (!item) continue;
        item.near = entry.isIntersecting;
        if (item.near) load(item);
      }
      wake();
    },
    { rootMargin: '60% 0%' }
  );

  const size = new ResizeObserver(() => {
    items.forEach(measure);
    wake();
  });
  size.observe(document.body);

  addEventListener('scroll', wake, { passive: true });
  addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerType === 'touch') return;
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.on = true;
      wake();
    },
    { passive: true }
  );
  document.documentElement.addEventListener('pointerleave', () => {
    pointer.on = false;
    wake();
  });

  return {
    add(canvas, frameElement, { source, look, first, last: final, onStop }) {
      if (stopped) {
        onStop();
        return undefined;
      }
      const item = {
        canvas,
        frame: frameElement,
        context: canvas.getContext('2d'),
        source,
        look: { ...DEFAULTS, ...look },
        first,
        last: final,
        onStop,
        melt: 1,
        drawn: ''
      };
      item.focus = [...item.look.focus];
      items.add(item);
      measure(item);
      size.observe(canvas);
      sight.observe(canvas);
      return () => {
        items.delete(item);
        size.unobserve(canvas);
        sight.unobserve(canvas);
        if (item.texture) gl.deleteTexture(item.texture);
      };
    }
  };
}

let shared;

export function ink() {
  if (shared === undefined) shared = start();
  return shared;
}
