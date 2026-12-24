/* Collision world: upright boxes that may be turned about Y, wedges for ramps, and movers. */
const CELL = 10;
export class World {
  constructor() { this.grid = new Map(); this.boxes = []; this.movers = []; this.mark = 0; }
  /* y0 bottom, y1 top. flags: blue (run on it), bounce, hurt, rise (ramp), thin (no camera/shot block) */
  add(x, y0, z, w, h, d, yaw = 0, o = {}) {
    const b = { x, y0, z, y1: y0 + h, hw: w / 2, hd: d / 2, c: Math.cos(yaw), s: Math.sin(yaw), r: Math.hypot(w, d) / 2, seen: 0, vx: 0, vy: 0, vz: 0, on: true, ...o };
    if (o.mover) this.movers.push(b); else { this.boxes.push(b); this.cells(b, k => { let l = this.grid.get(k); if (!l) this.grid.set(k, l = []); l.push(b); }); }
    return b;
  }
  cells(b, fn) { for (let i = Math.floor((b.x - b.r - 1) / CELL); i <= Math.floor((b.x + b.r + 1) / CELL); i++) for (let j = Math.floor((b.z - b.r - 1) / CELL); j <= Math.floor((b.z + b.r + 1) / CELL); j++) fn(i * 73856093 ^ j * 19349663); }
  near(x, z, out) {
    out.length = 0; const l = this.grid.get(Math.floor(x / CELL) * 73856093 ^ Math.floor(z / CELL) * 19349663);
    if (l) for (const b of l) if (b.on) out.push(b);
    for (const b of this.movers) if (b.on && Math.abs(b.x - x) < b.r + 3 && Math.abs(b.z - z) < b.r + 3) out.push(b);
    return out;
  }
  static top(b, lx, lz) {
    if (!b.rise) return b.y1;
    const t = Math.min(1, Math.max(0, (b.hd - lz) / (2 * b.hd))); const y = b.y1 - b.rise + b.rise * t;
    return b.steps ? b.y1 - b.rise + b.rise * Math.ceil(t * b.steps - .001) / b.steps : y;
  }
  /* nearest hit along a ray, or null */
  ray(ox, oy, oz, dx, dy, dz, max, filter) {
    let best = max, hit = null, nx = 0, ny = 0, nz = 0;
    const test = b => {
      if (!b.on || (filter && !filter(b))) return;
      const mx = b.x - ox, mz = b.z - oz; const along = mx * dx + mz * dz; const h2 = dx * dx + dz * dz; const off = mx * mx + mz * mz - (h2 > 1e-6 ? along * along / h2 : 0); if (off > b.r * b.r || (h2 > 1e-6 && along < -b.r)) return;
      const px = -mx * b.c + mz * b.s, pz = -mx * b.s - mz * b.c; const qx = dx * b.c - dz * b.s, qz = dx * b.s + dz * b.c;
      let t0 = 0, t1 = best, ax = -1, sg = 0;
      const slab = (p, q, lo, hi, axis) => { if (Math.abs(q) < 1e-7) return p >= lo && p <= hi; let a = (lo - p) / q, c = (hi - p) / q, s = -1; if (a > c) { const t = a; a = c; c = t; s = 1; } if (a > t0) { t0 = a; ax = axis; sg = s; } if (c < t1) t1 = c; return t0 <= t1; };
      if (!slab(px, qx, -b.hw, b.hw, 0) || !slab(oy, dy, b.y0, b.y1, 1) || !slab(pz, qz, -b.hd, b.hd, 2)) return;
      if (b.rise) { for (let i = 0; i <= 12; i++) { const t = t0 + (t1 - t0) * i / 12; if (oy + dy * t <= World.top(b, px + qx * t, pz + qz * t)) { t0 = t; ax = i ? 1 : ax; sg = 1; break; } if (i === 12) return; } }
      if (t0 >= best || ax < 0) return;
      best = t0; hit = b; ny = ax === 1 ? sg : 0; const lx = ax === 0 ? sg : 0, lz = ax === 2 ? sg : 0; nx = lx * b.c + lz * b.s; nz = -lx * b.s + lz * b.c;
    };
    for (const b of this.boxes) test(b); for (const b of this.movers) test(b);
    return hit && { t: best, b: hit, nx, ny, nz };
  }
  /* does a ball of radius r at x,y,z touch anything solid? */
  touches(x, y, z, r) { const l = []; return this.near(x, z, l).some(b => { const [lx, lz] = toLocal(b, x, z); return Math.hypot(Math.max(0, Math.abs(lx) - b.hw), Math.max(0, b.y0 - y, y - World.top(b, lx, lz)), Math.max(0, Math.abs(lz) - b.hd)) < r; }); }
  clear(a, b, filter) { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d); return l < .01 || !this.ray(a[0], a[1], a[2], d[0] / l, d[1] / l, d[2] / l, l - .1, filter); }
}
/* world direction (dx,dz) into box space: lx = dx*c - dz*s, lz = dx*s + dz*c */
export const toLocal = (b, x, z) => { const dx = x - b.x, dz = z - b.z; return [dx * b.c - dz * b.s, dx * b.s + dz * b.c]; };
export const toWorld = (b, lx, lz) => [lx * b.c + lz * b.s, -lx * b.s + lz * b.c];
