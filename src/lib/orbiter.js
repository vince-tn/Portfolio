import { METAL, PASTE, SHADE, SOLID } from './metal';
import { satellite } from './shaper';
import { PLACE } from './shaders';

const VEIL = 1024;
const UNIT = 3;

const unit = (v) => {
  const size = Math.hypot(...v) || 1;
  return v.map((n) => n / size);
};
const cross = ([a, b, c], [x, y, z]) => [b * z - c * y, c * x - a * z, a * y - b * x];
const times = (a, b) => a.map((row) => b[0].map((_, j) => row.reduce((sum, v, k) => sum + v * b[k][j], 0)));
const columns = (m) => new Float32Array([0, 1, 2].flatMap((c) => m.map((row) => row[c])));

export function stance(angle, pitch, roll) {
  const [a, b, c, d, e, f] = [Math.cos(angle), Math.sin(angle), Math.cos(pitch), Math.sin(pitch), Math.cos(roll), Math.sin(roll)];
  return columns(times([[e, -f, 0], [f, e, 0], [0, 0, 1]], times([[1, 0, 0], [0, c, -d], [0, d, c]], [[a, 0, b], [0, 1, 0], [-b, 0, a]])));
}

function beam(way) {
  const sun = unit(way);
  const side = unit(cross([0, 1, 0.01], sun));
  return { sun, lamp: columns([side, cross(sun, side), sun]) };
}

async function picture(gl, paste) {
  const image = new Image();
  image.src = '/art/ship.webp';
  await image.decode();
  if (gl.isContextLost()) return null;
  const photo = gl.createTexture();
  gl.activeTexture(gl.TEXTURE0 + UNIT);
  gl.bindTexture(gl.TEXTURE_2D, photo);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const bare = gl.createVertexArray();
  const view = [0, 0, 1, 1];
  return {
    live: false,
    shoot(size, frame) {
      frame.forEach((v, i) => (view[i] = v / size));
    },
    show(values) {
      gl.activeTexture(gl.TEXTURE0 + UNIT);
      gl.bindTexture(gl.TEXTURE_2D, photo);
      paste({ ...values, view: [...view], photo: UNIT });
      gl.bindVertexArray(bare);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
  };
}

export default async function orbiter(gl, compile, light) {
  const paste = await compile(PLACE, PASTE);
  if (!paste) return null;
  if (light) return picture(gl, paste).catch(() => null);
  const solid = await compile(SOLID, METAL);
  const shade = await compile(SOLID, SHADE);
  if (!solid || !shade) return null;
  const { spots, faces, looks, order } = await satellite();
  if (gl.isContextLost()) return null;

  const bare = gl.createVertexArray();
  const shape = gl.createVertexArray();
  gl.bindVertexArray(shape);
  const load = (data, kind = gl.ARRAY_BUFFER) => {
    gl.bindBuffer(kind, gl.createBuffer());
    gl.bufferData(kind, data, gl.STATIC_DRAW);
  };
  load(spots);
  gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 20, 0);
  gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 20, 12);
  load(faces);
  gl.vertexAttribPointer(2, 3, gl.BYTE, true, 4, 0);
  load(looks);
  gl.vertexAttribPointer(3, 3, gl.UNSIGNED_BYTE, false, 4, 0);
  load(order, gl.ELEMENT_ARRAY_BUFFER);
  for (let i = 0; i < 4; i++) gl.enableVertexAttribArray(i);
  gl.bindVertexArray(null);

  const sheet = (format, across, down, filter, more = []) => {
    const made = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + UNIT);
    gl.bindTexture(gl.TEXTURE_2D, made);
    gl.texStorage2D(gl.TEXTURE_2D, 1, format, across, down);
    for (const [key, value] of [[gl.TEXTURE_MIN_FILTER, filter], [gl.TEXTURE_MAG_FILTER, filter], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], ...more]) gl.texParameteri(gl.TEXTURE_2D, key, value);
    return made;
  };
  const veil = sheet(gl.DEPTH_COMPONENT24, VEIL, VEIL, gl.LINEAR, [[gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE]]);
  const dark = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, dark);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, veil, 0);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  const many = gl.createFramebuffer();
  const one = gl.createFramebuffer();
  const [paint, depth] = [gl.createRenderbuffer(), gl.createRenderbuffer()];
  const samples = Math.min(4, gl.getParameter(gl.MAX_SAMPLES));
  let photo = null;
  let [wide, high] = [0, 0];

  const fit = (across, down) => {
    if (across === wide && down === high) return;
    [wide, high] = [across, down];
    if (photo) gl.deleteTexture(photo);
    photo = sheet(gl.RGBA8, wide, high, gl.LINEAR);
    gl.bindFramebuffer(gl.FRAMEBUFFER, one);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, photo, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, many);
    for (const [buffer, format, slot] of [[paint, gl.RGBA8, gl.COLOR_ATTACHMENT0], [depth, gl.DEPTH_COMPONENT16, gl.DEPTH_ATTACHMENT]]) {
      gl.bindRenderbuffer(gl.RENDERBUFFER, buffer);
      gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, format, wide, high);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, slot, gl.RENDERBUFFER, buffer);
    }
  };

  const wear = (map) => {
    gl.activeTexture(gl.TEXTURE0 + UNIT);
    gl.bindTexture(gl.TEXTURE_2D, map);
  };

  const pass = (target, view, look, values) => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, target);
    gl.viewport(...view);
    gl.clear(gl.DEPTH_BUFFER_BIT | (target === many ? gl.COLOR_BUFFER_BIT : 0));
    look(values);
    gl.drawElements(gl.TRIANGLES, order.length, gl.UNSIGNED_SHORT, 0);
  };

  return {
    live: true,
    shoot(size, [left, top, across, down], { turn, way, ...values }) {
      fit(across, down);
      const { sun, lamp } = beam(way);
      gl.disable(gl.BLEND);
      gl.enable(gl.DEPTH_TEST);
      gl.clearColor(0, 0, 0, 0);
      gl.bindVertexArray(shape);
      if (values.soft) {
        wear(null);
        pass(dark, [0, 0, VEIL, VEIL], shade, { turn, lamp, shadow: 1 });
      }
      wear(veil);
      pass(many, [-left, top + down - size, size, size], solid, { ...values, turn, sun, lamp, shadow: 0, veil: UNIT });
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, many);
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, one);
      gl.blitFramebuffer(0, 0, wide, high, 0, 0, wide, high, gl.COLOR_BUFFER_BIT, gl.NEAREST);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, gl.canvas.width, gl.canvas.height);
      gl.disable(gl.DEPTH_TEST);
      gl.enable(gl.BLEND);
    },
    show(values) {
      if (!photo) return;
      wear(photo);
      paste({ ...values, view: [0, 0, 1, 1], photo: UNIT });
      gl.bindVertexArray(bare);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
  };
}
