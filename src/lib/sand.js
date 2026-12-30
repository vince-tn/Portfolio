import { gather, warm } from './grains';

const UPDATE = `#version 300 es
precision highp float;
layout(location = 0) in vec2 pos;
layout(location = 1) in vec2 vel;
layout(location = 2) in vec3 tint;
layout(location = 3) in vec2 goal;
layout(location = 4) in vec4 dye;
layout(location = 5) in vec2 seed;
uniform float age, span, time, ground, stir;
uniform vec4 touch;
uniform vec2 sweep;
out vec2 nextPos;
out vec2 nextVel;
out vec3 nextTint;
const float DT = 1. / 60.;
void main() {
  vec2 p = pos, v = vel;
  vec2 swirl = vec2(
    sin(p.y * .012 + time * 1.9 + seed.x * 2.4) + .5 * sin(p.y * .031 - time * 2.3),
    cos(p.x * .010 - time * 1.5 + seed.y * 2.4) + .5 * cos(p.x * .027 + time * 2.1)
  );
  if (age < dye.a * span) {
    v += (vec2(0., 1300. * (.35 + seed.y)) + swirl * vec2(1100., 420.)) * DT;
    v *= .968;
  } else {
    vec2 d = goal - p;
    float k = mix(58., 104., seed.x);
    v += (d * k - v * 1.94 * sqrt(k)) * DT;
    v += swirl * min(length(d), 200.) * 9. * DT;
    p += d * smoothstep(3., 0., length(d)) * .08;
  }
  v += swirl * stir * (260. + 900. * seed.y) * DT;
  vec2 away = p - touch.xy;
  float near = max(0., 1. - length(away) / touch.w);
  v += (normalize(away + .001) * 5200. + sweep * 26.) * near * near * touch.z * DT;
  p += v * DT;
  if (p.y > ground) {
    p.y = ground - seed.x * 3.;
    v *= vec2(.7, -.12);
  }
  nextPos = p;
  nextVel = v;
  nextTint = mix(tint, dye.rgb, .11);
  gl_Position = vec4(0.);
}`;

const DRAW = `#version 300 es
precision highp float;
layout(location = 0) in vec2 pos;
layout(location = 2) in vec3 tint;
layout(location = 5) in vec2 seed;
uniform vec2 area;
uniform float size, ratio, loose, flow;
out vec4 shade;
void main() {
  vec2 p = pos;
  float alpha = 1.;
  if (seed.y > .93) {
    float f = fract(seed.x * 17.3 + flow * (.07 + .09 * seed.x));
    p += vec2(.16 + .2 * seed.x, 1.) * f * f * loose * (.35 + fract(seed.x * 91.) * 1.1);
    alpha = 1. - f * f;
  }
  gl_Position = vec4(p / area * vec2(2., -2.) + vec2(-1., 1.), 0., 1.);
  gl_PointSize = max(1., size * ratio * (.62 + .76 * fract(seed.x * 53.)));
  shade = vec4(tint * (.9 + .2 * fract(seed.x * 29.)), 1.) * alpha;
}`;

const PAINT = `#version 300 es
precision mediump float;
in vec4 shade;
out vec4 color;
void main() {
  vec2 c = gl_PointCoord - .5;
  if (dot(c, c) > .27) discard;
  color = shade;
}`;

const NOTHING = `#version 300 es
precision mediump float;
out vec4 color;
void main() { color = vec4(0.); }`;

const calm = matchMedia('(prefers-reduced-motion: reduce)');
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

function build(gl, vertex, fragment, outputs) {
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment]
  ]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  if (outputs) gl.transformFeedbackVaryings(program, outputs, gl.INTERLEAVED_ATTRIBS);
  gl.linkProgram(program);
  return program;
}

async function finish(gl, program) {
  const early = gl.getExtension('KHR_parallel_shader_compile');
  while (early && !gl.isContextLost() && !gl.getProgramParameter(program, early.COMPLETION_STATUS_KHR)) {
    await new Promise((done) => setTimeout(done, 12));
  }
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  const at = {};
  const total = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < total; i++) {
    const { name } = gl.getActiveUniform(program, i);
    at[name] = gl.getUniformLocation(program, name);
  }
  return { program, at };
}

async function moving(canvas, count) {
  await new Promise((done) => setTimeout(done));
  const gl = canvas.getContext('webgl2', {
    alpha: true,
    antialias: false,
    depth: false,
    failIfMajorPerformanceCaveat: true
  });
  if (!gl) return null;
  const programs = [build(gl, UPDATE, NOTHING, ['nextPos', 'nextVel', 'nextTint']), build(gl, DRAW, PAINT)];
  const update = await finish(gl, programs[0]);
  const draw = await finish(gl, programs[1]);
  if (!update || !draw) return null;

  const STRIDE = 28;
  const goals = gl.createBuffer();
  const dyes = gl.createBuffer();
  const seeds = gl.createBuffer();
  const states = [gl.createBuffer(), gl.createBuffer()];
  const values = new Float32Array(count * 2);
  for (let i = 0; i < values.length; i++) values[i] = Math.random();
  gl.bindBuffer(gl.ARRAY_BUFFER, seeds);
  gl.bufferData(gl.ARRAY_BUFFER, values, gl.STATIC_DRAW);

  const layouts = states.map((state) => {
    const layout = gl.createVertexArray();
    gl.bindVertexArray(layout);
    gl.bindBuffer(gl.ARRAY_BUFFER, state);
    gl.bufferData(gl.ARRAY_BUFFER, count * STRIDE, gl.DYNAMIC_COPY);
    [[0, 2, 0], [1, 2, 8], [2, 3, 16]].forEach(([index, parts, offset]) => {
      gl.enableVertexAttribArray(index);
      gl.vertexAttribPointer(index, parts, gl.FLOAT, false, STRIDE, offset);
    });
    gl.bindBuffer(gl.ARRAY_BUFFER, goals);
    gl.enableVertexAttribArray(3);
    gl.vertexAttribPointer(3, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, dyes);
    gl.enableVertexAttribArray(4);
    gl.vertexAttribPointer(4, 4, gl.UNSIGNED_BYTE, true, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, seeds);
    gl.enableVertexAttribArray(5);
    gl.vertexAttribPointer(5, 2, gl.FLOAT, false, 0, 0);
    return layout;
  });
  gl.bindVertexArray(null);
  const feedback = gl.createTransformFeedback();
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  let turn = 0;

  return {
    gl,
    place(xy, rgba, width, height) {
      const state = new Float32Array(count * 7);
      for (let i = 0; i < count; i++) {
        state[i * 7] = xy[i * 2] + (Math.random() - 0.5) * width * 0.5;
        state[i * 7 + 1] = -Math.random() * height * 0.7 - 10;
        for (let c = 0; c < 3; c++) state[i * 7 + 4 + c] = rgba[i * 4 + c] / 255;
      }
      gl.bindBuffer(gl.ARRAY_BUFFER, states[turn]);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, state);
      gl.bindBuffer(gl.ARRAY_BUFFER, null);
    },
    aim(xy, rgba) {
      gl.bindBuffer(gl.ARRAY_BUFFER, goals);
      gl.bufferData(gl.ARRAY_BUFFER, xy, gl.DYNAMIC_DRAW);
      gl.bindBuffer(gl.ARRAY_BUFFER, dyes);
      gl.bufferData(gl.ARRAY_BUFFER, rgba, gl.DYNAMIC_DRAW);
      gl.bindBuffer(gl.ARRAY_BUFFER, null);
    },
    step(now, live) {
      const { program, at } = update;
      gl.useProgram(program);
      gl.uniform1f(at.age, now.age);
      gl.uniform1f(at.span, now.span);
      gl.uniform1f(at.time, now.time);
      gl.uniform1f(at.ground, now.ground);
      gl.uniform1f(at.stir, now.stir);
      gl.uniform4fv(at.touch, now.touch);
      gl.uniform2fv(at.sweep, now.sweep);
      gl.bindVertexArray(layouts[turn]);
      gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, feedback);
      gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, states[1 - turn]);
      gl.enable(gl.RASTERIZER_DISCARD);
      gl.beginTransformFeedback(gl.POINTS);
      gl.drawArrays(gl.POINTS, 0, live);
      gl.endTransformFeedback();
      gl.disable(gl.RASTERIZER_DISCARD);
      gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, null);
      gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, null);
      turn = 1 - turn;
    },
    draw(now, live) {
      const { program, at } = draw;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(program);
      gl.uniform2f(at.area, now.width, now.height);
      gl.uniform1f(at.size, now.size);
      gl.uniform1f(at.ratio, now.ratio);
      gl.uniform1f(at.loose, now.loose);
      gl.uniform1f(at.flow, now.flow);
      gl.bindVertexArray(layouts[turn]);
      gl.drawArrays(gl.POINTS, 0, live);
      gl.bindVertexArray(null);
    }
  };
}

function settle(canvas, grains, width, height, ratio) {
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  const pen = canvas.getContext('2d');
  const sheet = pen.createImageData(canvas.width, canvas.height);
  const pixels = new Uint32Array(sheet.data.buffer);
  const side = Math.max(1, Math.round(grains.size * ratio * 0.9));
  const { xy, rgba } = grains;
  for (let i = 0; i < xy.length / 2; i++) {
    const x = Math.round(xy[i * 2] * ratio);
    const y = Math.round(xy[i * 2 + 1] * ratio);
    const light = 0.9 + ((i * 0.618) % 1) * 0.2;
    const tone =
      (255 << 24) |
      (Math.min(255, rgba[i * 4 + 2] * light) << 16) |
      (Math.min(255, rgba[i * 4 + 1] * light) << 8) |
      Math.min(255, rgba[i * 4] * light);
    for (let dy = 0; dy < side; dy++) {
      for (let dx = 0; dx < side; dx++) {
        const px = x + dx;
        const py = y + dy;
        if (px >= 0 && py >= 0 && px < canvas.width && py < canvas.height) pixels[py * canvas.width + px] = tone;
      }
    }
  }
  pen.putImageData(sheet, 0, 0);
}

function start() {
  const holder = document.createElement('div');
  const small = innerWidth < 800;
  const count = small ? 34000 : 72000;
  const look = { night: false, colour: 'spectral' };
  const now = {
    age: 9,
    span: 0.62,
    time: 0,
    ground: 0,
    stir: 0,
    touch: [-999, -999, 0, 95],
    sweep: [0, 0],
    width: 1,
    height: 1,
    size: 2,
    ratio: 1,
    loose: 0,
    flow: 0
  };
  let canvas = document.createElement('canvas');
  let machine = null;
  let open = false;
  holder.append(canvas);

  let scene = null;
  let ticket = 0;
  let live = count;
  let sizeGoal = 2;
  let looseGoal = 0;
  let stirGoal = 0;
  let empty = true;
  let frame = 0;
  let last = 0;
  let owed = 0;
  let awake = 0;
  let slow = 0;
  let timer = 0;

  const fit = () => {
    now.width = holder.clientWidth || innerWidth;
    now.height = holder.clientHeight || innerHeight;
    now.ground = now.height - 1;
    now.ratio = Math.min(devicePixelRatio, small ? 2 : 1.5);
    if (machine) {
      canvas.width = Math.round(now.width * now.ratio);
      canvas.height = Math.round(now.height * now.ratio);
    }
  };

  const stay = (seconds) => {
    awake = Math.max(awake, performance.now() + seconds * 1000);
    if (!frame && machine) {
      last = performance.now();
      frame = requestAnimationFrame(tick);
    }
  };

  const giveUp = () => {
    cancelAnimationFrame(frame);
    frame = 0;
    machine.gl.getExtension('WEBGL_lose_context')?.loseContext();
    machine = null;
    canvas = document.createElement('canvas');
    holder.replaceChildren(canvas);
    holder.dataset.still = '';
    if (scene) form(scene, true);
  };

  const tick = (at) => {
    frame = 0;
    if (!machine) return;
    const gap = at - last;
    last = at;
    if (gap > 400) awake += gap;
    owed = Math.min(owed + gap / 1000, 0.05);
    const ease = 1 - Math.exp(-gap / 160);
    now.size += (sizeGoal * Math.sqrt(count / live) - now.size) * ease;
    now.loose += (looseGoal - now.loose) * ease * 0.5;
    now.stir += (stirGoal - now.stir) * ease;
    while (owed >= 1 / 60 - 0.002) {
      owed -= 1 / 60;
      now.age += 1 / 60;
      now.time += 1 / 60;
      now.flow += (1 / 60) * clamp((awake - at) / 2500, 0, 1);
      machine.step(now, live);
      now.touch[2] *= 0.9;
    }
    machine.draw(now, live);
    if (gap < 1500) slow = gap > 27 ? slow + (gap > 60 ? 3 : 1) : Math.max(0, slow - 0.4);
    if (slow > 16) {
      slow = 0;
      if (live < count * 0.2) {
        giveUp();
        return;
      }
      live = Math.round(live * 0.6);
    }
    if (at < awake) frame = requestAnimationFrame(tick);
  };

  const form = async (next, quiet = false) => {
    const mine = ++ticket;
    scene = next;
    clearTimeout(timer);
    if (!open) {
      if (String(next.value).startsWith('/')) warm(next.value);
      await opening;
      if (mine !== ticket) return false;
    }
    if (!quiet && machine && !empty) {
      now.age = 0;
      now.span = 1e6;
      stay(1.5);
    }
    let grains = null;
    try {
      const space = { width: now.width, height: now.height };
      grains = await gather(next, space, machine ? count : small ? 22000 : 46000, look);
    } catch (error) {
      console.error(error);
    }
    if (mine !== ticket) return false;
    if (!grains) {
      now.age = 9;
      now.span = 0.62;
      next.onFormed?.();
      return false;
    }
    if (!machine) {
      settle(canvas, grains, now.width, now.height, now.ratio);
      if (!quiet) canvas.animate({ opacity: [0, 1] }, 260);
      next.onFormed?.();
      return true;
    }
    machine.aim(grains.xy, grains.rgba);
    sizeGoal = grains.size;
    looseGoal = grains.loose;
    if (empty) {
      empty = false;
      machine.place(grains.xy, grains.rgba, now.width, now.height);
      now.size = grains.size;
      now.age = 0;
    }
    now.span = quiet ? 0 : 0.62;
    if (quiet) now.age = 9;
    stay(quiet ? 3 : 9);
    if (next.onFormed) timer = setTimeout(next.onFormed, quiet ? 0 : 1050);
    return true;
  };

  const opening = (calm.matches ? Promise.resolve(null) : moving(canvas, count).catch(() => null)).then((made) => {
    machine = made;
    open = true;
    if (made) {
      canvas.addEventListener('webglcontextlost', () => machine && giveUp());
    } else {
      canvas = document.createElement('canvas');
      holder.replaceChildren(canvas);
      holder.dataset.still = '';
    }
    fit();
  });

  let wait = 0;
  addEventListener('resize', () => {
    clearTimeout(wait);
    wait = setTimeout(() => {
      fit();
      if (scene) form(scene, true);
    }, 120);
  });

  let from = null;
  addEventListener(
    'pointermove',
    (e) => {
      const { clientX: x, clientY: y, timeStamp: t } = e;
      if (from && machine && scene?.push !== false) {
        const dt = Math.max(8, t - from.t);
        now.sweep = [clamp(((x - from.x) / dt) * 16, -40, 40), clamp(((y - from.y) / dt) * 16, -40, 40)];
        now.touch[0] = x;
        now.touch[1] = y;
        now.touch[2] = clamp(Math.hypot(...now.sweep) / 12, now.touch[2], 1);
        stay(3.5);
      }
      from = { x, y, t };
    },
    { passive: true }
  );
  return {
    holder,
    look,
    show: form,
    fit,
    stir(on) {
      stirGoal = on ? 1 : 0;
      stay(on ? 25 : 2);
    },
    dress(change) {
      if (Object.keys(change).every((key) => look[key] === change[key])) return;
      Object.assign(look, change);
      if (scene) form(scene, true);
    },
    refit() {
      if (scene) form(scene, true);
    },
    get grains() {
      return machine ? live : 0;
    }
  };
}

let shared;

export function sand() {
  shared ??= start();
  return shared;
}
