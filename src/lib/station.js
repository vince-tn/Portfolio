const block = (x, y, a, b) => {
  const dx = Math.abs(x) - a;
  const dy = Math.abs(y) - b;
  return Math.min(Math.max(dx, dy), 0) + Math.hypot(Math.max(dx, 0), Math.max(dy, 0));
};

function hull(x, y, z) {
  const far = Math.hypot(x, y);
  const off = Math.abs(z) - 0.36;
  const part = Math.atan2(y, x) / 1.5708 + 0.5;
  const lane = (part - Math.floor(part) - 0.5) * 1.5708;
  return Math.min(
    block(far - 1, off, 0.085, 0.07),
    Math.max(block(Math.sin(lane) * far, off, 0.036, 0.036), far - 1),
    block(far, z, 0.11, 0.5),
    block(far, off, 0.21, 0.05)
  );
}

export function pose(time = 0, leanX = 0, leanY = 0) {
  const spin = time * 0.16 + 0.4;
  const pitch = 0.35 + leanY * 0.5;
  const yaw = -1.1 + leanX * 0.55;
  const [cs, ss, cp, sp, cy, sy] = [Math.cos(spin), Math.sin(spin), Math.cos(pitch), Math.sin(pitch), Math.cos(yaw), Math.sin(yaw)];
  const turn = (x, y, z) => {
    const [ax, az] = [cy * x - sy * z, sy * x + cy * z];
    const [by, bz] = [cp * y + sp * az, -sp * y + cp * az];
    return [cs * ax + ss * by, -ss * ax + cs * by, bz];
  };
  return [...turn(1, 0, 0), ...turn(0, 1, 0), ...turn(0, 0, 1)];
}

const still = pose();

export function glance(x, y, from = still) {
  const apply = (a, b, c) => [0, 1, 2].map((i) => from[i] * a + from[i + 3] * b + from[i + 6] * c);
  const size = Math.hypot(x, y, 4.6);
  const eye = apply(0, 0, 4.6);
  const ray = apply(x / size, y / size, -4.6 / size);
  let t = 3.1;
  for (let n = 0; n < 38; n++) {
    const p = eye.map((v, i) => v + ray[i] * t);
    const d = hull(...p);
    if (d < 0.005) {
      const n = [0, 1, 2].map((i) => hull(...p.map((v, j) => v + (i === j ? 0.012 : 0))) - d);
      const long = Math.hypot(...n) || 1;
      const sun = apply(-0.62, 0.62, 0.48);
      const far = Math.hypot(p[0], p[1]);
      return 0.12 + 0.72 * Math.max(0, n.reduce((sum, v, i) => sum + (v / long) * sun[i], 0)) + (far > 0.96 && far < 1.04 && Math.sin(Math.atan2(p[1], p[0]) * 96) > 0 ? 0.5 : 0);
    }
    t += d;
    if (t > 6.2) return 0;
  }
  return 0;
}
