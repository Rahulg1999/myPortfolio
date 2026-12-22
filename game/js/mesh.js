/* Geometry writer. Everything in the world, from palaces to pistols, is written here. */
import * as T from 'three';
import { TAU } from './core.js';

export const S = { plain: 0, roof: 1, facade: 2, blue: 3, water: 4, cloth: 5, plank: 6, glow: 7, sign: 8, metro: 9, brick: 10, hazard: 11 };
const hexes = new Map();
const rgb = h => { let c = hexes.get(h); if (!c) hexes.set(h, c = [h >> 16 & 255, h >> 8 & 255, h & 255]); return c; };
let nextId = 3;
const freshId = () => { nextId = (nextId * 7 + 29) % 241; return nextId + 12; };

export class Geo {
  constructor(cell = 0) { this.cell = cell; this.cells = new Map(); this.tx = this.ty = this.tz = 0; this.c = 1; this.s = 0; this.k = 1; this.stack = []; }
  /* local frame: translate, turn about Y and scale */
  at(x, y, z, yaw = 0, k = 1) {
    this.stack.push([this.tx, this.ty, this.tz, this.c, this.s, this.k]);
    const [X, Y, Z] = this.pt(x, y, z); const a = Math.atan2(this.s, this.c) + yaw;
    this.tx = X; this.ty = Y; this.tz = Z; this.c = Math.cos(a); this.s = Math.sin(a); this.k *= k; return this;
  }
  pop() { [this.tx, this.ty, this.tz, this.c, this.s, this.k] = this.stack.pop(); return this; }
  pt(x, y, z) { x *= this.k; y *= this.k; z *= this.k; return [this.tx + x * this.c + z * this.s, this.ty + y, this.tz - x * this.s + z * this.c]; }
  dir(x, y, z) { return [x * this.c + z * this.s, y, -x * this.s + z * this.c]; }
  buf(p) {
    const key = this.cell ? Math.floor(p[0] / this.cell) + ',' + Math.floor(p[2] / this.cell) : '0';
    let b = this.cells.get(key);
    if (!b) this.cells.set(key, b = { p: [], n: [], c: [], u: [], m: [], i: [] });
    return b;
  }
  vert(b, p, n, c, style, u, id, keep, seed, sway) {
    b.p.push(p[0], p[1], p[2]); b.n.push(n[0] * 127, n[1] * 127, n[2] * 127, 0); b.c.push(c[0], c[1], c[2], style);
    b.u.push(u[0], u[1], u[2], u[3]); b.m.push(id, keep, seed, sway); return b.p.length / 3 - 1;
  }
  /* four corners, counter-clockwise from bottom-left, with sizes in metres for the shader */
  quad(a, b, c, d, hex, o = {}) {
    const A = this.pt(...a), B = this.pt(...b), C = this.pt(...c), D = this.pt(...d);
    const e1 = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], e2 = [D[0] - A[0], D[1] - A[1], D[2] - A[2]];
    let n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]]; const l = Math.hypot(...n) || 1; n = n.map(v => v / l);
    const w = Math.hypot(...e1), h = Math.hypot(...e2); const buf = this.buf(A); const cc = rgb(hex), st = o.style || 0;
    const id = o.id ?? freshId(), keep = o.keep ? 255 : 0, seed = o.seed ?? (id * 97) % 255, sw = (o.sway || 0) * 255;
    const uv = o.uv ? [[o.uv[0], o.uv[1]], [o.uv[0] + o.uv[2], o.uv[1]], [o.uv[0] + o.uv[2], o.uv[1] + o.uv[3]], [o.uv[0], o.uv[1] + o.uv[3]]] : [[0, 0], [w, 0], [w, h], [0, h]];
    const swv = o.hang ? [sw, sw, 0, 0] : [sw, sw, sw, sw];
    const i = [A, B, C, D].map((p, k) => this.vert(buf, p, n, cc, st, [uv[k][0], uv[k][1], w, h], id, keep, seed, swv[k]));
    buf.i.push(i[0], i[1], i[2], i[0], i[2], i[3]);
    if (o.both) { const j = [A, B, C, D].map((p, k) => this.vert(buf, p, n.map(v => -v), cc, st, [uv[k][0], uv[k][1], w, h], id, keep, seed, 0)); buf.i.push(j[0], j[2], j[1], j[0], j[3], j[2]); }
    return this;
  }
  tri(a, b, c, hex, o = {}) {
    const A = this.pt(...a), B = this.pt(...b), C = this.pt(...c); const e1 = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], e2 = [C[0] - A[0], C[1] - A[1], C[2] - A[2]];
    let n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]]; const l = Math.hypot(...n) || 1; n = n.map(v => v / l);
    const buf = this.buf(A), id = o.id ?? freshId(), cc = rgb(hex), k = o.keep ? 255 : 0;
    const i = [A, B, C].map(p => this.vert(buf, p, n, cc, o.style || 0, [0, 0, 9, 9], id, k, id, (o.sway || 0) * 255)); buf.i.push(...i);
    if (o.both) { const j = [A, B, C].map(p => this.vert(buf, p, n.map(v => -v), cc, o.style || 0, [0, 0, 9, 9], id, k, id, 0)); buf.i.push(j[0], j[2], j[1]); }
    return this;
  }
  /* box: x,z centre, y is the bottom */
  box(x, y, z, w, h, d, hex, o = {}) {
    if (o.yaw) this.at(x, y, z, o.yaw); const [X, Y, Z] = o.yaw ? [0, 0, 0] : [x, y, z];
    const a = X - w / 2, b = X + w / 2, e = Z - d / 2, f = Z + d / 2, t = Y + h; const side = { ...o, style: o.style || 0 }; const top = { ...o, style: o.topStyle ?? o.style ?? 0 };
    delete side.id; delete top.id;
    this.quad([a, Y, f], [b, Y, f], [b, t, f], [a, t, f], hex, side).quad([b, Y, e], [a, Y, e], [a, t, e], [b, t, e], hex, side)
      .quad([b, Y, f], [b, Y, e], [b, t, e], [b, t, f], hex, side).quad([a, Y, e], [a, Y, f], [a, t, f], [a, t, e], hex, side)
      .quad([a, t, f], [b, t, f], [b, t, e], [a, t, e], o.top ?? hex, top);
    if (!o.noBottom) this.quad([a, Y, e], [b, Y, e], [b, Y, f], [a, Y, f], hex, { ...side, style: 0 });
    if (o.yaw) this.pop(); return this;
  }
  /* surface of revolution; profile is [radius, height] pairs from bottom to top */
  lathe(x, y, z, prof, seg, hex, o = {}) {
    const buf = this.buf(this.pt(x, y, z)), cc = rgb(hex); const flute = o.flute || 0;
    const ids = o.bands ? prof.map(() => freshId()) : null; const id = o.id ?? freshId(); const keep = o.keep ? 255 : 0; const arc = o.arc || TAU;
    for (let j = 0; j < prof.length - 1; j++) {
      const [r0, y0] = prof[j], [r1, y1] = prof[j + 1]; const sl = Math.hypot(r1 - r0, y1 - y0) || 1; const ny = (r0 - r1) / sl, nr = (y1 - y0) / sl;
      const row = [];
      for (let i = 0; i <= seg; i++) {
        const a = i / seg * arc; const f = 1 + flute * Math.abs(Math.cos(a * (o.lobes || 8) / 2)); const c = Math.cos(a), s = Math.sin(a);
        const n = this.dir(c * nr, ny, s * nr); const v = ids ? ids[j] : id;
        row.push(this.vert(buf, this.pt(x + c * r0 * f, y + y0, z + s * r0 * f), n, cc, o.style || 0, [a * r0, y0, 99, 99], v, keep, id, 0), this.vert(buf, this.pt(x + c * r1 * f, y + y1, z + s * r1 * f), n, cc, o.style || 0, [a * r1, y1, 99, 99], v, keep, id, 0));
      }
      for (let i = 0; i < seg; i++) { const k = i * 2; buf.i.push(row[k], row[k + 1], row[k + 2], row[k + 1], row[k + 3], row[k + 2]); }
    }
    return this;
  }
  cyl(x, y, z, r0, r1, h, seg, hex, o = {}) {
    this.lathe(x, y, z, [[r0, 0], [r1, h]], seg, hex, o); if (r1 > .001) this.lathe(x, y + h, z, [[r1, 0], [0, 0]], seg, o.top ?? hex, o); if (r0 > .001 && !o.noBottom) this.lathe(x, y, z, [[0, 0], [r0, 0]], seg, hex, o); return this;
  }
  ball(x, y, z, r, hex, o = {}) { const p = [], n = o.rows || 7; for (let i = 0; i <= n; i++) { const a = -Math.PI / 2 + Math.PI * i / n; p.push([Math.cos(a) * r, Math.sin(a) * r * (o.squash || 1)]); } return this.lathe(x, y, z, p, o.seg || 12, hex, o); }
  /* thin rod between two points */
  rod(a, b, r, hex, o = {}) {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d); if (l < 1e-5) return this; const u = d.map(v => v / l); const up = Math.abs(u[1]) > .9 ? [1, 0, 0] : [0, 1, 0];
    let s = [u[1] * up[2] - u[2] * up[1], u[2] * up[0] - u[0] * up[2], u[0] * up[1] - u[1] * up[0]]; const sl = Math.hypot(...s); s = s.map(v => v / sl); const t = [s[1] * u[2] - s[2] * u[1], s[2] * u[0] - s[0] * u[2], s[0] * u[1] - s[1] * u[0]];
    const id = freshId(), n = o.seg || 4, r1 = o.r1 ?? r; const ring = (p, i, q) => { const an = (i + .5) / n * TAU, c = Math.cos(an) * q, e = Math.sin(an) * q; return [p[0] + s[0] * c + t[0] * e, p[1] + s[1] * c + t[1] * e, p[2] + s[2] * c + t[2] * e]; };
    for (let i = 0; i < n; i++) this.quad(ring(a, i + 1, r), ring(a, i, r), ring(b, i, r1), ring(b, i + 1, r1), hex, { ...o, id });
    if (o.cap) for (let i = 0; i < n; i++) { this.tri(ring(a, i, r), ring(a, i + 1, r), a, hex, { ...o, id }); this.tri(ring(b, i + 1, r1), ring(b, i, r1), b, hex, { ...o, id }); }
    return this;
  }
  build(material) {
    const g = new T.Group();
    for (const b of this.cells.values()) {
      const q = new T.BufferGeometry(); const n = b.p.length / 3;
      q.setAttribute('position', new T.BufferAttribute(new Float32Array(b.p), 3)); q.setAttribute('normal', new T.BufferAttribute(new Int8Array(b.n), 4, true));
      q.setAttribute('aColor', new T.BufferAttribute(new Uint8Array(b.c), 4, true)); q.setAttribute('aUv', new T.BufferAttribute(new Float32Array(b.u), 4)); q.setAttribute('aMeta', new T.BufferAttribute(new Uint8Array(b.m), 4, true));
      q.setIndex(new T.BufferAttribute(n > 65535 ? new Uint32Array(b.i) : new Uint16Array(b.i), 1)); q.computeBoundingSphere(); g.add(new T.Mesh(q, material));
    }
    return g;
  }
  mesh(material) { return this.build(material).children[0]; }
}
export function trash(o) { o.traverse(m => { m.geometry?.dispose(); if (m.userData.own) m.material.dispose(); }); o.removeFromParent(); }
