// Car bodies: lofted panels from a handful of design numbers, with real wheel arches, fenders and a separate glasshouse.
import * as THREE from 'three';
import { clamp, curve, lerp, smooth } from '../util';
import type { Build, Shape } from './specs';
import { carById } from './specs';

const smax = (a: number, b: number, k = 0.06) => 0.5 * (a + b + Math.sqrt((a - b) ** 2 + k * k)) - k * 0.12;
export interface Layout { K: number; KF: number; sideY: number; topY: number; capY: number; wT: number; S: number }
export interface Form {
  s: Shape; b: Build; hw: number; zf: number; zr: number; Ra: number; yw: number; gc: number; fl: number;
  plan(f: number): number; top(f: number): number; edge(f: number): number; belt(f: number): number; roof(f: number): number; ghw(f: number): number; sideX(f: number, y: number): number; lay: Layout; capF(x: number, y: number): number; capR(x: number, y: number): number; noseZ(y: number): number; tailZ(y: number): number; trackX(front: boolean): number; tyreW(front: boolean): number;
}
export function form(b: Build): Form {
  const s = carById(b.car).shape, L = s.L, hw = s.W / 2, zf = L / 2 - s.fo, zr = zf - s.wb, lift = [0, -0.035, -0.065, 0.07, 0.15][b.ride];
  const yw = s.tr - lift, gap = b.ride === 1 ? 0.045 : b.ride === 2 ? 0.035 : 0.055, Ra = s.tr + gap, gc = s.gc;
  const fl = s.flare + (b.kit === 2 ? 0.06 : b.kit === 1 ? 0.01 : b.kit === 4 ? 0.02 : 0);
  const el = (t: number) => Math.sqrt(1 - (1 - clamp(t)) ** 2);
  const nr = lerp(0.2, 0.07, s.box), plan = (f: number) => (s.nw + (1 - s.nw) * el(f / nr)) * (s.tw + (1 - s.tw) * el((1 - f) / nr));
  const c = curve([[0, s.noseY - 0.05], [0.012, s.noseY - 0.018], [0.035, s.noseY], [s.cowl * 0.6, lerp(s.noseY, s.hoodY, 0.66)], [s.cowl, s.hoodY], [s.f3, s.deckY], [Math.max(0.965, s.f3 + 0.012), s.tailY + 0.004], [0.99, s.tailY - 0.014 + s.lip], [1, s.tailY - 0.04 + s.lip]]);
  const top = (f: number) => c(f);
  const fen = (f: number, zw: number, h: number) => { const z = L / 2 - f * L - zw; return h - 0.42 * z * z - 0.5 * z * z * z * z; };
  const aT = s.tr + Ra - 0.0; // arch top, in the body frame at stock height
  const bump = (f: number, zw: number, w: number) => Math.exp(-(((L / 2 - f * L - zw) / w) ** 2));
  const edge = (f: number) => smax(top(f), Math.max(fen(f, zf, Math.max(aT + 0.085, 0)), fen(f, zr, aT + 0.1)), 0.05) + s.ffh * (s.ffh < 0 ? smooth(s.cowl + 0.02, s.cowl - 0.05, f) : bump(f, zf, 0.52)) + s.frh * bump(f, zr + 0.05, 0.58);
  const belt = (f: number) => top(f) - 0.015;
  const rc = curve([[s.cowl, s.hoodY - 0.02], [lerp(s.cowl, s.f1, 0.5), lerp(s.hoodY, s.H, 0.565)], [s.f1, s.H - 0.035], [lerp(s.f1, s.f2, 0.35), s.H], [s.f2, s.H - 0.03], [lerp(s.f2, s.f3, 0.5), lerp(s.H, s.deckY, 0.5) + 0.025], [s.f3, s.deckY - 0.02]]);
  const roof = (f: number) => rc(f);
  const ghw = (f: number) => hw * s.gw * Math.min(1, 0.8 + 0.2 * el((f - s.cowl) / Math.max(0.02, (s.f1 - s.cowl) * 0.9)), 0.84 + 0.16 * el((s.f3 - f) / Math.max(0.02, (s.f3 - s.f2) * 1.1)));
  const sx = curve([[0, 0.93], [0.07, 0.968], [0.2, 0.985], [0.42, 0.982], [0.66, 1], [0.84, 0.992], [1, 0.955]]);
  const sideX = (f: number, y: number) => {
    const z = L / 2 - f * L, yb = gc, sh = edge(f) - s.drop, t = clamp((y - yb) / (sh - yb)); let x = hw * plan(f) * sx(t);
    const u = Math.max(0, Math.abs(t - 0.58) - 0.08) / 0.5; x -= hw * 0.085 * (1 - s.sec) * u * u; // barrel sides on round cars, slabs on square ones
    if (s.crs) { const near = Math.min(Math.abs(z - zf), Math.abs(z - zr)), k = smooth(Ra * 0.95, Ra * 1.35, near); x -= s.crs * smooth(s.crsY, s.crsY - 0.12, t) * smooth(0.02, 0.2, t) * k; }
    if (s.coke) { const m = (zf + zr) / 2 - 0.12; x -= s.coke * Math.exp(-(((z - m) / 0.62) ** 2)) * smooth(0.1, 0.7, t); }
    x += s.hip * Math.exp(-(((z - zr) / 0.55) ** 2)) * smooth(0.15, 0.75, t) * 0.8;
    for (const zw of [zf, zr]) { const d = Math.hypot(z - zw, y - s.tr) - Ra; if (y > s.tr - 0.16) x += fl * Math.exp(-((Math.max(0, d) / 0.1) ** 2)) * smooth(s.tr - 0.16, s.tr + 0.1, y); }
    return x;
  };
  const yp = gc + 0.27, noseZ = (y: number) => { const u = (y - yp) / 0.4; return -s.lean * (u > 0 ? u * u : 0.35 * u * u); }, tailZ = (y: number) => { const u = (y - yp - 0.12) / 0.5; return s.leanR * (u > 0 ? u * u : 0.7 * u * u); };
  const blg = lerp(0.13, 0.035, s.box), cap = (f: number, x: number, y: number) => 1 - Math.min(1, Math.abs(x) / Math.max(0.1, sideX(f, y))) ** 2.4, capF = (x: number, y: number) => L / 2 + noseZ(y) + blg * cap(0, x, y), capR = (x: number, y: number) => -L / 2 + tailZ(y) - blg * 0.6 * cap(1, x, y);
  const S = 2048, K = (2040 / L) * 0.8, wT = s.W + 0.36, sideH = (s.H + 0.03) * K, topH = wT * K, capH = S - sideH - topH - 8, KF = Math.min(1020 / wT, capH / (s.H + 0.03));
  return { s, b, hw, zf, zr, Ra, yw, gc, fl, plan, top, edge, belt, roof, ghw, sideX, capF, capR, noseZ, tailZ, lay: { K, KF, sideY: 0, topY: sideH + 4, capY: sideH + topH + 8, wT, S }, 
    trackX: (fr) => hw * (fr ? 0.985 : 0.99) + fl + (fr ? 0 : s.hip * 0.35) + (b.kit === 3 ? 0.062 : 0) - 0.012, tyreW: (fr) => (s.tyre ?? (fr ? 0.225 : 0.255)) + (b.kit === 3 ? 0.07 : b.kit === 2 ? 0.045 : 0) };
}
export const bedIn = (s: Shape, f: number) => !!s.bed && f > s.bed[0] && f < s.bed[1];

interface Grid { p: number[]; ix: number[] }
export function bodyGeometry(F: Form, hi: boolean): THREE.BufferGeometry {
  const { s } = F, L = s.L, g: Grid = { p: [], ix: [] };
  // ---- lower body stations
  const st = new Set<number>(); const add = (f: number) => { if (f >= 0 && f <= 1) st.add(+f.toFixed(5)); };
  for (const e of [0, 0.006, 0.016, 0.03, 0.05, 0.075]) { add(e); add(1 - e); }
  const n = hi ? 30 : 16; for (let i = 1; i < n; i++) add(0.075 + (0.85 * i) / n);
  const fz = (z: number) => (L / 2 - z) / L; const na = hi ? 9 : 5;
  for (const zw of [F.zf, F.zr]) { for (let i = -na; i <= na; i++) add(fz(zw + F.Ra * Math.sin((i / na) * Math.PI / 2))); for (const k of [1.004, 1.12, 1.3]) { add(fz(zw + F.Ra * k)); add(fz(zw - F.Ra * k)); } }
  if (s.bed) for (const b of s.bed) { add(b - 0.0015); add(b + 0.0015); }
  const fs = [...st].sort((a, b) => a - b).filter((f, i, a) => i === 0 || f - a[i - 1] > 0.0012 || f === 1);
  const ts = hi ? [0, 0.05, 0.14, 0.27, 0.42, 0.56, 0.66, 0.76, 0.88, 1] : [0, 0.08, 0.28, 0.5, 0.66, 0.84, 1];
  const round = hi ? [0.3, 0.62, 0.87, 1] : [0.5, 1], tops = hi ? [0.8, 0.6, 0.4, 0.2, 0] : [0.66, 0.33, 0];
  const half = ts.length + round.length + tops.length, full = half * 2 - 1;
  const section = (f: number): number[][] => {
    const z = L / 2 - f * L, hw = F.hw * F.plan(f), E = F.edge(f), T = F.top(f), sh = E - s.drop, o: number[][] = []; let yb = F.gc + 0.02 * (1 - clamp(f / 0.06)) + 0.05 * (1 - clamp((1 - f) / 0.06));
    for (const zw of [F.zf, F.zr]) { const d = Math.abs(z - zw); if (d <= F.Ra * 1.002) yb = Math.max(yb, s.tr + Math.sqrt(Math.max(0, F.Ra * F.Ra - d * d))); }
    for (const t of ts) { const y = lerp(yb, sh, t); o.push([F.sideX(f, y), y]); }
    const x1 = F.sideX(f, sh), xe = hw * lerp(0.84, 0.9, s.box);
    for (const r of round) { const a = r * Math.PI / 2; o.push([lerp(x1, xe, 1 - Math.cos(a)), lerp(sh, E - 0.006, Math.sin(a))]); }
    const bed = bedIn(s, f);
    for (const t of tops) { const q = smooth(0.95, 0.45, t); let y = lerp(E, T + 0.012, q) + 0.014 * (1 - t * t); if (s.dome && f < s.cowl) y += s.dome * smooth(0.62, 0.36, t) * smooth(0.02, 0.09, f) * smooth(s.cowl + 0.01, s.cowl - 0.05, f); if (bed && t < 0.9) y = E - 0.44; o.push([xe * (bed && t > 0.7 ? 0.9 : t), y]); }
    return o;
  };
  const dz = (f: number, y: number) => (f < 0.13 ? F.noseZ(y) * (1 - f / 0.13) ** 1.5 : 0) + (f > 0.88 ? F.tailZ(y) * ((f - 0.88) / 0.12) ** 1.5 : 0);
  for (const f of fs) { const q = section(f), z = L / 2 - f * L; for (let j = 0; j < full; j++) { const k = j < half ? j : full - 1 - j, sg = j < half ? -1 : 1; g.p.push(q[k][0] * sg, q[k][1], z + dz(f, q[k][1])); } }
  for (let i = 0; i < fs.length - 1; i++) for (let j = 0; j < full - 1; j++) { const a = i * full + j, b = a + 1, c = a + full, d = c + 1; g.ix.push(a, b, c, b, d, c); }
  // ---- nose and tail caps
  const nx = hi ? 14 : 8;
  for (const end of [0, 1]) {
    const row = end ? (fs.length - 1) * full : 0, bulge = lerp(0.13, 0.035, s.box) * (end ? 0.6 : 1), rows: number[][] = [];
    for (let k = 0; k < half - 1; k++) {
      const l = row + k, r = row + full - 1 - k, ids = [l], X = Math.abs(g.p[l * 3]), y = g.p[l * 3 + 1], z = g.p[l * 3 + 2];
      for (let i = 1; i < nx; i++) { const u = -1 + (2 * i) / nx, h = 1 - Math.abs(u) ** 2.4; ids.push(g.p.length / 3); const yy = k > ts.length ? lerp(y, g.p[(row + half - 1) * 3 + 1], 0) : y; g.p.push(u * X, yy, z + (end ? -1 : 1) * bulge * h * (k >= ts.length + round.length - 1 ? 0.35 : k >= ts.length ? lerp(1, 0.5, (k - ts.length) / round.length) : 1)); }
      ids.push(r); rows.push(ids);
    }
    for (let k = 0; k < rows.length - 1; k++) for (let i = 0; i < nx; i++) { const a = rows[k][i], b = rows[k][i + 1], c = rows[k + 1][i], d = rows[k + 1][i + 1]; if (end) g.ix.push(a, c, b, b, c, d); else g.ix.push(a, b, c, b, d, c); }
    const lr = rows[rows.length - 1], ce = row + half - 1; for (let i = 0; i < nx; i++) end ? g.ix.push(lr[i], ce, lr[i + 1]) : g.ix.push(lr[i], lr[i + 1], ce);
  }
  const low = finish(g, F, false);
  // ---- glasshouse
  const h: Grid = { p: [], ix: [] }, gs: number[] = [], m1 = hi ? 9 : 5, m2 = hi ? 6 : 3, m3 = hi ? 9 : 5;
  for (let i = 0; i <= m1; i++) gs.push(lerp(s.cowl, s.f1, i / m1)); for (let i = 1; i <= m2; i++) gs.push(lerp(s.f1, s.f2, i / m2)); for (let i = 1; i <= m3; i++) gs.push(lerp(s.f2, s.f3, i / m3));
  const gt = hi ? [0, 0.3, 0.6, 0.85, 1] : [0, 0.5, 1], gr = hi ? [0.25, 0.5, 0.75, 1] : [0.5, 1], gp = hi ? [0.75, 0.5, 0.25, 0] : [0.5, 0], gh = gt.length + gr.length + gp.length, gf = gh * 2 - 1;
  for (const f of gs) {
    const B = Math.min(F.belt(f), F.edge(f)) - 0.03, R = Math.max(B + 0.004, F.roof(f)), H = R - B, r = Math.min(0.085 * s.rnd, H * 0.42), x0 = F.ghw(f), xt = (y: number) => x0 - s.tum * (y - B) * (0.75 + 0.5 * (y - B)), z = L / 2 - f * L, o: number[][] = [];
    for (const t of gt) { const y = B + (H - r) * t; o.push([xt(y), y]); }
    const xr = xt(R - r); for (const t of gr) { const a = t * Math.PI / 2; o.push([xr - r * 1.15 * (1 - Math.cos(a)), R - r + r * 0.82 * Math.sin(a)]); }
    const xe = o[o.length - 1][0], ye = o[o.length - 1][1]; for (const t of gp) o.push([xe * t, ye + r * 0.18 * (1 - t * t)]);
    const wr = 0.05 * smooth(s.f1, s.cowl, f), wb = 0.05 * smooth(s.f2, s.f3, f);
    for (let j = 0; j < gf; j++) { const k = j < gh ? j : gf - 1 - j, u = o[k][0] / x0; h.p.push(o[k][0] * (j < gh ? -1 : 1), o[k][1], z + wr * (1 - u * u) - wb * (1 - u * u)); }
  }
  for (let i = 0; i < gs.length - 1; i++) for (let j = 0; j < gf - 1; j++) { const a = i * gf + j, b = a + 1, c = a + gf, d = c + 1; h.ix.push(a, b, c, b, d, c); }
  return join(low, finish(h, F, true));
}
/** Smooth normals first, then split quads by the direction they face and project them into the paint atlas. */
function finish(g: Grid, F: Form, glass: boolean) {
  const t = new THREE.BufferGeometry(); t.setAttribute('position', new THREE.Float32BufferAttribute(g.p, 3)); t.setIndex(g.ix); t.computeVertexNormals();
  const P = g.p, N = t.attributes.normal.array, { K, KF, topY, capY, wT, S } = F.lay, L = F.s.L, H = F.s.H, out = { p: [] as number[], n: [] as number[], u: [] as number[], ix: [] as number[] }, map = new Map<number, number>();
  const vert = (i: number, r: number) => {
    const k = i * 4 + r; let o = map.get(k); if (o !== undefined) return o; o = out.p.length / 3; map.set(k, o); const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; out.p.push(x, y, z); out.n.push(N[i * 3], N[i * 3 + 1], N[i * 3 + 2]);
    let px: number, py: number; const a = L / 2 - z + 0.02;
    if (r === 0) { px = a * K; py = (H + 0.02 - y) * K; } else if (r === 1) { px = a * K; py = topY + (x + wT / 2) * K; } else { px = (r === 3 ? 1024 : 0) + ((r === 3 ? -x : x) + wT / 2) * KF; py = capY + (H + 0.02 - y) * KF; }
    out.u.push(px / S, 1 - py / S); return o;
  };
  for (let i = 0; i < g.ix.length; i += 6) {
    const q = g.ix.slice(i, i + 6); let nx = 0, ny = 0, nz = 0;
    for (let k = 0; k < q.length; k += 3) { const [a, b, c] = [q[k] * 3, q[k + 1] * 3, q[k + 2] * 3], ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2]; nx += uy * vz - uz * vy; ny += uz * vx - ux * vz; nz += ux * vy - uy * vx; }
    const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    const ax = Math.abs(nx), steep = glass && F.s.f2 > 0.9 && nz < -0.4, r = steep && ax < 0.6 ? 3 : ax > (glass ? 0.6 : 0.66) ? 0 : ny > (glass ? 0.3 : 0.62) || ny < -0.8 ? 1 : nz > 0 ? (ax > Math.abs(nz) + 0.25 ? 0 : 2) : ax > Math.abs(nz) + 0.25 ? 0 : 3;
    for (const v of q) out.ix.push(vert(v, r));
  }
  return out;
}
function join(a: ReturnType<typeof finish>, b: ReturnType<typeof finish>) {
  const o = new THREE.BufferGeometry(), n = a.p.length / 3; o.setAttribute('position', new THREE.Float32BufferAttribute(a.p.concat(b.p), 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(a.n.concat(b.n), 3)); o.setAttribute('uv', new THREE.Float32BufferAttribute(a.u.concat(b.u), 2)); o.setIndex(a.ix.concat(b.ix.map((i) => i + n))); return o;
}
