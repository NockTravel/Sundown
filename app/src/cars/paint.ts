// Draws everything that lives on the skin: glass, shut lines, lamps, grilles, vents, vinyls. One atlas per car, four layers.
import type { Build } from './specs';
import * as THREE from 'three';
import { lerp, rng } from '../util';
import { bedIn, type Form } from './body';

type Pt = [number, number];
interface Ink { col?: string; rough?: number; metal?: number; coat?: number; emi?: [number, number, number]; bump?: number }
type Side = 'side' | 'top' | 'front' | 'rear';
const FIN = [[0.32, 0.15, 1], [0.34, 0.72, 1], [0.62, 0.1, 0], [0.28, 0.5, 1], [0.04, 1, 0.4], [0.2, 0.86, 1]]; // rough, metal, coat per finish
export interface Skin { map: THREE.CanvasTexture; orm: THREE.CanvasTexture; emi: THREE.CanvasTexture; bump: THREE.CanvasTexture }

export function paintSkin(F: Form, size: number, aniso = 8): Skin {
  const cs = [0, 1, 2, 3].map(() => { const c = document.createElement('canvas'); c.width = c.height = size; return c; }), g = cs.map((c) => c.getContext('2d')!), q = size / 2048;
  const { s, lay } = F, b: Build = F.b.worn && F.b.worn < 3 ? { ...F.b, paint: F.b.worn === 1 ? '#8d8a84' : F.b.paint, finish: 2, vinyl: 0 } : F.b, L = s.L, H = s.H, W2 = lay.wT / 2, [fr, fm, fc] = FIN[b.finish];
  let cur: Side = 'side';
  const on = (v: Side) => { cur = v; for (const c of g) { c.restore(); c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.beginPath(); const R = v === 'side' ? [0, 0, size, (lay.topY - 2) * q] : v === 'top' ? [0, lay.topY * q, size, (lay.capY - lay.topY - 2) * q] : [(v === 'rear' ? 1026 : 0) * q, lay.capY * q, 1020 * q, size]; c.rect(R[0], R[1], R[2], R[3]); c.clip(); if (v === 'side') c.setTransform(lay.K * q, 0, 0, -lay.K * q, 0.02 * lay.K * q, (H + 0.02) * lay.K * q); else if (v === 'top') c.setTransform(lay.K * q, 0, 0, lay.K * q, 0.02 * lay.K * q, (lay.topY + W2 * lay.K) * q); else c.setTransform(lay.KF * q, 0, 0, -lay.KF * q, ((v === 'rear' ? 1024 : 0) + W2 * lay.KF) * q, (lay.capY + (H + 0.02) * lay.KF) * q); } };
  const orm = (i: Ink) => `rgb(${Math.round((i.coat ?? 0) * 255)},${Math.round((i.rough ?? 0.5) * 255)},${Math.round((i.metal ?? 0) * 255)})`;
  const go = (path: () => void, i: Ink, line = 0) => { [i.col, i.rough === undefined ? undefined : orm(i), i.emi && `rgb(${i.emi.map((v) => Math.round(v * 255)).join(',')})`, i.bump === undefined ? undefined : `rgb(${i.bump},${i.bump},${i.bump})`].forEach((st, k) => { if (!st) return; g[k].beginPath(); CTX = g[k]; path(); if (line) { g[k].lineWidth = line; g[k].strokeStyle = st; g[k].lineJoin = 'round'; g[k].stroke(); } else { g[k].fillStyle = st; g[k].fill(); } }); };
  let CTX = g[0];
  const poly = (p: Pt[], close = true) => () => { p.forEach(([x, y], i) => (i ? CTX.lineTo(x, y) : CTX.moveTo(x, y))); if (close) CTX.closePath(); };
  const soft = (p: Pt[], r: number) => () => { const n = p.length; for (let i = 0; i < n; i++) { const a = p[i], c = p[(i + 1) % n], m: Pt = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2]; if (!i) { const z = p[n - 1]; CTX.moveTo((a[0] + z[0]) / 2, (a[1] + z[1]) / 2); } const z = p[(i + n - 1) % n], l0 = Math.hypot(a[0] - z[0], a[1] - z[1]), l1 = Math.hypot(a[0] - c[0], a[1] - c[1]), ca = ((a[0] - z[0]) * (c[0] - a[0]) + (a[1] - z[1]) * (c[1] - a[1])) / (l0 * l1 || 1), tn = Math.sqrt((1 - Math.min(0.9999, ca)) / (1 + Math.max(-0.99, ca))), rr = Math.min(r, (0.48 * Math.min(l0, l1)) / (tn || 1)); if (rr > 1e-3 && tn > 0.02) CTX.arcTo(a[0], a[1], m[0], m[1], rr); else CTX.lineTo(a[0], a[1]); } CTX.closePath(); };
  const circ = (x: number, y: number, r: number) => () => { CTX.moveTo(x + r, y); CTX.arc(x, y, r, 0, 7); };
  const both = (f: (k: 1 | -1) => void) => { f(1); f(-1); };
  const GL: Ink = { col: ['#10161a', '#0a0e11', '#040506', '#1b3a63', '#6a4c18'][b.tint], rough: 0.04, metal: b.tint > 2 ? 0.95 : 0.35, coat: 1, bump: 122 };
  const BLK: Ink = { col: '#0b0c0e', rough: 0.45, metal: 0.1, coat: 0.2 }, GAP: Ink = { col: 'rgba(4,5,6,.82)', rough: 0.9, metal: 0, coat: 0, bump: 40 }, CARB: Ink = { col: '#15171a', rough: 0.3, metal: 0.4, coat: 1 };
  const BODY: Ink = { col: b.paint, rough: fr, metal: fm, coat: fc };
  // base coat
  for (const c of g) c.save();
  for (const c of g) c.setTransform(1, 0, 0, 1, 0, 0);
  g[0].fillStyle = b.paint; g[1].fillStyle = orm(BODY); g[2].fillStyle = '#000'; g[3].fillStyle = '#808080'; for (const c of g) c.fillRect(0, 0, size, size);
  vinyl();
  // ------------------------------------------------ side
  on('side');
  const A = (f: number) => f * L, rk = s.gc, arch = (zw: number) => L / 2 - zw;
  if (!b.vinyl && s.stripe) { const [c, y0, y1] = s.stripe, yy = (t: number) => lerp(rk, s.deckY, t); go(poly([[0, yy(y0)], [L, yy(y0)], [L, yy(y1)], [0, yy(y1)]]), { col: c, rough: 0.3, metal: 0, coat: fc }); }
  if (s.clad) { go(poly([[0, 0], [L, 0], [L, rk + s.clad], [0, rk + s.clad]]), { col: '#1b1d1f', rough: 0.82, metal: 0, coat: 0 }); if (s.H > 1.5) for (const zw of [F.zf, F.zr]) go(circ(arch(zw), s.tr, F.Ra + 0.075), { col: '#1b1d1f', rough: 0.82, metal: 0, coat: 0 }); }
  if (s.roofCol && b.roof !== 1) { const u: Pt[] = [], d: Pt[] = []; for (let i = 0; i <= 40; i++) { const f = lerp(s.f1 - 0.015, s.f3, i / 40); u.push([A(f), F.roof(f) + 0.05]); d.push([A(f), F.belt(f) + 0.03]); } go(poly(u.concat(d.reverse())), { col: s.roofCol, rough: 0.8, metal: 0, coat: 0, bump: 150 }); }
  const ga: Ink = { col: 'rgba(0,0,0,.16)' }; go(poly([[0, rk], [L, rk], [L, rk + 0.12], [0, rk + 0.12]]), ga);
  go(poly([[0, 0], [L, 0], [L, rk + 0.045], [0, rk + 0.045]]), BLK);
  if (s.tr > 0.4 || b.roof === 4) for (const zw of [F.zf, F.zr]) go(circ(arch(zw), s.tr, F.Ra + 0.06), { col: '#17191b', rough: 0.8, metal: 0, coat: 0 });
  else for (const zw of [F.zf, F.zr]) go(circ(arch(zw), s.tr, F.Ra + 0.006), { col: 'rgba(0,0,0,.35)', bump: 90 }, 0.012);
  { // daylight opening
    const hatch = s.f3 > 0.94 && s.f2 > 0.8, end = hatch ? s.f2 - 0.012 : lerp(s.f2, s.f3, s.quarter ? 0.62 : s.bed ? 0.1 : 0.36), up: Pt[] = [], dn: Pt[] = [];
    for (let i = 0; i <= 60; i++) { const f = lerp(s.cowl, end, i / 60), t = F.roof(f) - 0.075 - 0.03 * (f < s.f1 ? 1 : 0), d = Math.max(F.belt(f), F.edge(f) - 0.02) + 0.045; if (t - d > 0.015) { up.push([A(f), t]); dn.push([A(f), d]); } }
    const p = up.concat(dn.reverse()); if (p.length > 4) {
      const wr = s.gap ?? 0.05, TR: Ink = s.chrome ? { col: '#d3d8da', rough: 0.14, metal: 1, coat: 1 } : BLK; go(soft(p, wr), TR, s.chrome ? 0.045 : 0.035); go(soft(p, wr), { ...BLK, bump: 110 }); go(soft(p.map(([a, y]) => [a, y]), wr), GL);
      const bp = (f: number, w: number) => go(poly([[A(f) - w / 2, F.belt(f) + 0.02], [A(f) + w / 2, F.belt(f) + 0.02], [A(f) + w / 2 + 0.02, F.roof(f) - 0.06], [A(f) - w / 2 + 0.02, F.roof(f) - 0.06]]), { ...BLK, rough: 0.2, coat: 1 });
      bp(s.door[1], 0.06); if (s.doors === 4) bp(s.door[1] + 0.19 * (s.bed ? 0.75 : 1), 0.05);
      if (s.quarter && s.tr > 0.38 && !s.bed) bp(0.83, 0.06);
      go(poly([[A(s.cowl + 0.06), F.belt(s.cowl + 0.06) + 0.035], [A(end), F.belt(end) + 0.035]], false), { col: s.chrome ? '#d3d8da' : '#090a0b', rough: 0.2, metal: 1, coat: 1 }, 0.012);
    }
  }
  // (doors)
  const door = (f0: number, f1: number, cut = 0) => {
    const y0 = rk + 0.1, yt = F.belt(f1) + 0.03, r = 0.09; go(() => { CTX.moveTo(A(f0) + 0.03, F.belt(f0) + 0.02); CTX.quadraticCurveTo(A(f0) - 0.02, lerp(y0, yt, 0.6), A(f0), y0 + r); CTX.quadraticCurveTo(A(f0), y0, A(f0) + r, y0); CTX.lineTo(A(f1) - r - cut, y0); if (cut) CTX.quadraticCurveTo(A(f1) - cut * 0.4, y0 + 0.14, A(f1), y0 + 0.4); else { CTX.quadraticCurveTo(A(f1), y0, A(f1) + 0.005, y0 + r); } CTX.lineTo(A(f1) + 0.035, yt); }, GAP, 0.009);
    const hy = F.belt(f1) - 0.13, hx = A(f1) - 0.15; go(soft([[hx - 0.085, hy - 0.018], [hx + 0.085, hy - 0.018], [hx + 0.085, hy + 0.02], [hx - 0.085, hy + 0.02]], 0.015), { col: 'rgba(0,0,0,.45)', bump: 70 }); go(soft([[hx - 0.08, hy - 0.004], [hx + 0.08, hy - 0.004], [hx + 0.08, hy + 0.018], [hx - 0.08, hy + 0.018]], 0.01), { ...BODY, bump: 190 });
  };
  door(s.door[0], s.door[1]); if (s.doors === 4) door(s.door[1], s.door[1] + 0.2 * (s.bed ? 0.75 : 1), 0.22);
  if (s.bed) go(poly([[A(s.f3 + 0.012), rk + 0.1], [A(s.f3 + 0.012), s.deckY]], false), GAP, 0.01);
  { const x = arch(F.zr) + 0.12, y = F.edge(x / L) - 0.17; go(circ(x, y, 0.075), GAP, 0.006); }
  go(poly([[A(0.05), lerp(rk, s.noseY, 0.42)], [A(0.085), lerp(rk, s.noseY, 0.42)]], false), { col: '#d9791a', rough: 0.2, coat: 1, emi: [0, 0, 0.5] }, 0.03);
  go(poly([[A(0.945), lerp(rk, s.tailY, 0.52)], [A(0.975), lerp(rk, s.tailY, 0.52)]], false), { col: '#8e120c', rough: 0.2, coat: 1, emi: [0.4, 0, 0] }, 0.03);
  go(poly([[arch(F.zf) + F.Ra + 0.03, rk + 0.3], [A(s.door[0]) - 0.02, rk + 0.33], [arch(F.zr) - F.Ra - 0.02, rk + 0.38]], false), { bump: 150 }, 0.03);
  if (b.kit === 4) { go(soft([[A(s.door[0]) - 0.26, rk + 0.2], [A(s.door[0]) - 0.04, rk + 0.24], [A(s.door[0]) - 0.06, rk + 0.45], [A(s.door[0]) - 0.2, rk + 0.42]], 0.03), { ...BLK, bump: 30 }); go(poly([[A(s.door[1]) - 0.1, rk + 0.14], [arch(F.zr) - F.Ra - 0.03, rk + 0.14], [arch(F.zr) - F.Ra - 0.06, rk + 0.36]]), { ...BLK, bump: 30 }); }
  if (s.f3 > 0.84 && s.cowl < 0.27) { const x = A(s.door[1]) + 0.05, y = F.belt(s.door[1]); go(soft([[x, y - 0.04], [x + 0.42, y + 0.0], [x + 0.36, y - 0.22], [x + 0.06, y - 0.3]], 0.05), { ...BLK, bump: 20 }); } // mid-engine intake
  // ------------------------------------------------ top
  on('top');
  const band = (f0: number, f1: number, w: (f: number) => number, n = 14) => { const a: Pt[] = [], c: Pt[] = []; for (let i = 0; i <= n; i++) { const f = lerp(f0, f1, i / n); a.push([A(f), w(f)]); c.push([A(f), -w(f)]); } return a.concat(c.reverse()); };
  const gw = (f: number) => F.ghw(f) - s.tum * Math.max(0, F.roof(f) - F.belt(f)) * 0.95 - 0.1;
  const scr = band(s.cowl + 0.004, s.f1 - 0.012, gw); go(soft(scr, 0.04), BLK, 0.03); go(soft(scr, 0.04), GL);
  if (!(s.f3 > 0.94 && s.f2 > 0.9) && !s.bed) { const re = band(s.f2 + 0.016, s.f3 - (s.f3 > 0.9 ? 0.05 : 0.014), gw); go(soft(re, 0.04), BLK, 0.03); go(soft(re, 0.04), GL); for (let i = 1; i < 9 && s.H > 1.2; i++) { const f = lerp(s.f2 + 0.02, s.f3 - 0.03, i / 9); go(poly([[A(f), gw(f) - 0.05], [A(f), -gw(f) + 0.05]], false), { col: 'rgba(140,80,40,.25)' }, 0.003); } if (s.cowl < 0.27) for (let i = 0; i < 6; i++) { const f = lerp(s.f2 + 0.05, s.f3 - 0.05, i / 5); go(poly([[A(f), gw(f) * 0.85], [A(f), -gw(f) * 0.85]], false), { ...BLK, bump: 30 }, 0.03); } }
  if (s.roofCol && b.roof !== 1) { const rb = band(s.f1 - 0.004, s.f3 - 0.002, (f) => gw(f) + 0.16); const keep = poly(rb), c = s.roofCol; for (const v of g) { v.save(); v.beginPath(); CTX = v; keep(); const z = band(s.f2 + 0.016, s.f3 - (s.f3 > 0.9 ? 0.05 : 0.014), gw); soft(z, 0.04)(); v.clip('evenodd'); } go(keep, { col: c, rough: 0.8, metal: 0, coat: 0, bump: 150 }); for (const v of g) v.restore(); }
  if (b.roof === 1) go(poly(band(s.f1 + 0.006, s.f2 - 0.004, (f) => gw(f) + 0.06)), CARB);
  const hd = (f: number) => F.hw * F.plan(f) * 0.8, dark = b.hood === 3; if (dark) { go(poly(band(0.035, s.cowl - 0.012, hd)), CARB); }
  go(poly(band(0.035, s.cowl - 0.01, hd)), GAP, 0.009);
  both((k) => { go(poly([[A(0.05), k * hd(0.05) * 0.42], [A(s.cowl - 0.02), k * hd(s.cowl) * 0.62]], false), { bump: 160 }, 0.025); go(poly([[A(s.cowl - 0.004), k * 0.1], [A(s.cowl + 0.012), k * (k > 0 ? 0.62 : 0.02) * F.hw]], false), { ...BLK }, 0.018); });
  if (b.hood === 1 || dark || b.hood === 5) both((k) => { for (let i = 0; i < 4; i++) { const x = A(s.cowl * 0.45) + i * 0.085, y = k * 0.3 * F.hw; go(poly([[x, y - 0.14], [x + 0.045, y - 0.14], [x + 0.06, y + 0.14], [x + 0.015, y + 0.14]]), { ...BLK, bump: 20 }); } });
  if (s.bed) { const bw = () => F.hw * lerp(0.84, 0.9, s.box) * 0.9; go(poly(band(s.bed[0], s.bed[1], bw)), { col: '#141618', rough: 0.85, metal: 0, coat: 0 }); for (let i = -5; i <= 5; i++) go(poly([[A(s.bed[0]), i * 0.13], [A(s.bed[1]), i * 0.13]], false), { col: '#24272a' }, 0.035); }
  else if (s.f3 < 0.93) go(poly(band(s.f3 + 0.008, 0.972, (f) => F.hw * F.plan(f) * 0.78)), GAP, 0.009);
  both((k) => { go(poly([[A(s.f1 + 0.01), k * (gw(s.f1) + 0.075)], [A(s.f2), k * (gw(s.f2) + 0.075)]], false), { col: 'rgba(4,5,6,.6)', bump: 80 }, 0.012); });
  if (b.vinyl === 4) number('top');
  // ------------------------------------------------ nose and tail
  const lampBase: Ink = { col: '#0d1114', rough: 0.06, metal: 0.5, coat: 1, bump: 120 };
  const Y = (y: number, t: number) => lerp(s.gc + 0.02, t, y), X = (x: number) => x * F.hw * 0.985;
  const lamp = (p: Pt[], eyes: [number, number, number][], drl: Pt[] | null, wrapS: number, wrapT: number, amber = false) => {
    on('front'); const P = p.map(([x, y]) => [X(x), Y(y, s.noseY)] as Pt); both((k) => { const Q = P.map(([x, y]) => [x * k, y] as Pt); go(soft(Q, 0.03), { ...BLK, bump: 80 }, 0.016); go(soft(Q, 0.03), lampBase);
      for (const [x, y, r] of eyes) { const a = X(x) * k, c = Y(y, s.noseY); go(circ(a, c, r * 1.25), { col: '#c9d0d4', rough: 0.12, metal: 1, coat: 1 }); go(circ(a, c, r), { col: '#f4f8fa', rough: 0.05, metal: 0.4, coat: 1, emi: [0, 1, 0] }); go(circ(a, c, r * 0.5), { col: '#8fa0aa' }); }
      if (drl) go(poly(drl.map(([x, y]) => [X(x) * k, Y(y, s.noseY)]), false), { col: '#eef4ff', rough: 0.2, coat: 1, emi: [0, 0.75, 0.3] }, 0.02); if (amber) { const o = P.reduce((m, v) => (v[0] > m[0] ? v : m)); go(circ(o[0] * k - 0.05 * k, o[1] - 0.04, 0.035), { col: '#e88a1a', emi: [0, 0, 0.6] }); } });
    const ys = P.map((v) => v[1]), y0 = Math.min(...ys), y1 = Math.max(...ys), xs = P.map((v) => v[0]), x0 = Math.min(...xs), x1 = Math.max(...xs);
    if (wrapS) { on('side'); const Q: Pt[] = [[-0.02, lerp(y0, y1, 0.1)], [-0.02, y1 + 0.02], [wrapS, y1 + 0.015 + wrapS * 0.05], [wrapS * 0.75, lerp(y0, y1, 0.45)]]; go(soft(Q, 0.02), lampBase); go(poly([[wrapS * 0.45, lerp(y0, y1, 0.55)], [wrapS * 0.8, lerp(y0, y1, 0.75)]], false), { col: '#d9811e', emi: [0, 0.15, 0.6] }, 0.035); }
    if (wrapT) { on('top'); both((k) => { const Q: Pt[] = [[-0.02, x0 * k], [-0.02, x1 * k], [wrapT, x1 * k * 1.06], [wrapT * 0.8, lerp(x0, x1, 0.6) * k], [wrapT * 0.25, x0 * k]]; go(soft(Q, 0.02), lampBase); go(poly([[0.02, lerp(x0, x1, 0.35) * k], [wrapT * 0.8, lerp(x0, x1, 0.85) * k]], false), { col: '#e8eef2', emi: [0, 0.7, 0] }, 0.03); }); }
  };
  const mesh = (p: Pt[], bars = 0, t = s.noseY, view: Side = 'front') => { on(view); const P = p.map(([x, y]) => [X(x), Y(y, t)] as Pt); go(soft(P, 0.035), { col: '#050607', rough: 0.85, metal: 0, coat: 0, bump: 20 }); g[0].save(); g[0].beginPath(); CTX = g[0]; soft(P, 0.035)(); g[0].clip(); g[0].strokeStyle = '#1e2225'; g[0].lineWidth = 0.006; const y0 = Math.min(...P.map((v) => v[1])), y1 = Math.max(...P.map((v) => v[1])); g[0].beginPath(); if (bars) { g[0].lineWidth = 0.014; g[0].strokeStyle = '#3a3f43'; for (let i = 1; i < bars; i++) { const y = lerp(y0, y1, i / bars); g[0].moveTo(-2, y); g[0].lineTo(2, y); } } else for (let i = -50; i < 50; i++) { g[0].moveTo(i * 0.045, y0); g[0].lineTo(i * 0.045 + (y1 - y0), y1); g[0].moveTo(i * 0.045, y1); g[0].lineTo(i * 0.045 + (y1 - y0), y0); } g[0].stroke(); g[0].restore(); };
  const R = (x0: number, x1: number, y0: number, y1: number, i = 0): Pt[] => [[x0 + i, y0], [x1 - i, y0], [x1, y1], [x0, y1]];
  const C = (x: number, y0: number, y1: number, i = 0): Pt[] => [[-x + i, y0], [x - i, y0], [x, y1], [-x, y1]];
  const fog = (x: number, y: number, r: number) => { on('front'); both((k) => { go(circ(X(x) * k, Y(y, s.noseY), r * 1.3), BLK); go(circ(X(x) * k, Y(y, s.noseY), r), { col: '#e9eef0', rough: 0.1, metal: 0.4, coat: 1, emi: [0, 0.5, 0] }); }); };
  const fronts: Record<string, () => void> = {
    slim: () => { mesh(C(0.5, 0.7, 0.82)); mesh(C(0.62, 0.1, 0.4, 0.08)); fog(0.8, 0.28, 0.045); lamp([[0.5, 0.68], [0.97, 0.7], [0.97, 0.94], [0.52, 0.9]], [[0.68, 0.8, 0.055], [0.83, 0.81, 0.04]], null, 0.2, 0.1, true); },
    blade: () => { mesh(C(0.7, 0.1, 0.46, 0.12)); mesh(R(0.78, 0.95, 0.14, 0.4, 0.04)); on('front'); lamp([[0.42, 0.72], [0.97, 0.74], [0.97, 0.95], [0.46, 0.84]], [[0.62, 0.79, 0.042], [0.78, 0.83, 0.045]], null, 0.26, 0.17, true); },
    rally: () => { mesh(C(0.4, 0.62, 0.86, 0.03), 4); mesh(C(0.5, 0.06, 0.42, -0.05)); fog(0.74, 0.28, 0.085); lamp([[0.46, 0.6], [0.96, 0.64], [0.97, 0.95], [0.46, 0.88]], [[0.6, 0.76, 0.05], [0.79, 0.79, 0.06]], null, 0.24, 0.14, true); },
    popup: () => { mesh(C(0.46, 0.14, 0.5, 0.04)); mesh(R(0.6, 0.88, 0.2, 0.42, 0.05)); lamp([[0.56, 0.58], [0.95, 0.6], [0.95, 0.74], [0.54, 0.72]], [[0.68, 0.66, 0.028], [0.8, 0.67, 0.028]], null, 0.1, 0, true); on('top'); both((k) => go(soft([[0.22, k * 0.42 * F.hw], [0.2, k * 0.8 * F.hw], [0.66, k * 0.78 * F.hw], [0.62, k * 0.4 * F.hw]], 0.05), GAP, 0.009)); },
    gtr: () => { mesh(C(0.4, 0.72, 0.84)); mesh(C(0.66, 0.06, 0.5, 0.02)); mesh(R(0.76, 0.95, 0.12, 0.4)); lamp([[0.44, 0.64], [0.97, 0.66], [0.97, 0.94], [0.45, 0.9]], [[0.58, 0.77, 0.058], [0.79, 0.79, 0.05]], null, 0.22, 0.1, true); },
    bug: () => { mesh(C(0.52, 0.12, 0.52, 0.08)); mesh(R(0.66, 0.92, 0.14, 0.38, 0.05)); lamp([[0.44, 0.6], [0.7, 0.55], [0.97, 0.66], [0.97, 0.94], [0.62, 0.95], [0.44, 0.82]], [[0.57, 0.71, 0.052], [0.73, 0.77, 0.058], [0.88, 0.82, 0.042]], null, 0.2, 0.3); },
    slot: () => { mesh(C(0.95, 0.52, 0.94), 7); on('front'); both((k) => [0.6, 0.82].forEach((x) => { go(circ(X(x) * k, Y(0.73, s.noseY), 0.082), { col: '#9ba1a5', rough: 0.2, metal: 1 }); go(circ(X(x) * k, Y(0.73, s.noseY), 0.07), { col: '#dfe5e8', rough: 0.1, metal: 0.5, coat: 1, emi: [0, 1, 0] }); })); go(poly(C(0.97, 0.36, 0.47).map(([x, y]) => [X(x), Y(y, s.noseY)])), { col: '#c9ced1', rough: 0.12, metal: 1, coat: 1, bump: 190 }); go(poly([[X(-0.95), Y(0.95, s.noseY)], [X(0.95), Y(0.95, s.noseY)]], false), { col: '#c9ced1', rough: 0.12, metal: 1 }, 0.014); },
    muscle: () => { mesh(C(0.93, 0.58, 0.86, 0.02)); mesh(C(0.64, 0.08, 0.4, 0.06)); lamp([[0.54, 0.64], [0.95, 0.66], [0.96, 0.86], [0.52, 0.82]], [[0.68, 0.74, 0.048], [0.83, 0.75, 0.048]], [[0.54, 0.83], [0.94, 0.86], [0.95, 0.68]], 0.16, 0); fog(0.8, 0.26, 0.04); },
    aussie: () => { mesh(C(0.36, 0.6, 0.84, 0.05)); mesh(C(0.6, 0.08, 0.42, 0.1)); mesh(R(0.7, 0.93, 0.12, 0.42, 0.03)); fog(0.81, 0.27, 0.045); lamp([[0.46, 0.62], [0.95, 0.68], [0.98, 0.97], [0.5, 0.86]], [[0.62, 0.76, 0.05], [0.8, 0.82, 0.048]], null, 0.32, 0.2, true); },
    wedge70: () => { mesh(C(0.92, 0.56, 0.92, 0.02), 5); on('front'); go(poly([[X(-0.05), Y(0.55, s.noseY)], [X(0.05), Y(0.55, s.noseY)], [X(0.03), Y(0.93, s.noseY)], [X(-0.03), Y(0.93, s.noseY)]]), BODY); both((k) => go(circ(X(0.72) * k, Y(0.74, s.noseY), 0.095), { col: '#e6ebee', rough: 0.1, metal: 0.5, coat: 1, emi: [0, 1, 0] })); mesh(C(0.6, 0.06, 0.34, 0.08)); },
    twin: () => { mesh(R(0.05, 0.3, 0.6, 0.88, 0.03), 0); mesh(R(-0.3, -0.05, 0.6, 0.88, 0.03), 0); mesh(C(0.5, 0.08, 0.42, 0.06)); mesh(R(0.64, 0.93, 0.1, 0.4, 0.04)); lamp([[0.42, 0.66], [0.96, 0.68], [0.97, 0.94], [0.44, 0.9]], [[0.58, 0.79, 0.05], [0.77, 0.8, 0.05]], [[0.45, 0.88], [0.95, 0.92]], 0.22, 0.12); },
    frog: () => { on('front'); mesh(C(0.5, 0.06, 0.26, 0.04)); mesh(R(0.62, 0.9, 0.1, 0.32, 0.03)); both((k) => { const x = X(0.76) * k, y = Y(0.82, s.noseY); go(circ(x, y, 0.125), GAP, 0.01); go(circ(x, y, 0.115), { col: '#b9c0c4', rough: 0.15, metal: 1, coat: 1 }); go(circ(x, y, 0.1), { col: '#e7edf0', rough: 0.05, metal: 0.4, coat: 1, emi: [0, 1, 0] }); go(poly([[X(0.6) * k, Y(0.5, s.noseY)], [X(0.92) * k, Y(0.52, s.noseY)]], false), { col: '#d98a1f', emi: [0, 0.1, 0.5] }, 0.05); }); on('top'); both((k) => { go(circ(0.1, k * X(0.78), 0.15), lampBase); go(circ(0.06, k * X(0.78), 0.1), { col: '#e7edf0', emi: [0, 0.8, 0] }); }); },
    italia: () => { mesh(C(0.4, 0.1, 0.36, 0.1)); mesh(R(0.48, 0.95, 0.12, 0.5, 0.06)); lamp([[0.66, 0.62], [0.95, 0.66], [0.96, 0.98], [0.72, 0.98]], [[0.8, 0.8, 0.036]], [[0.7, 0.96], [0.69, 0.66], [0.9, 0.66]], 0.5, 0.62); },
    wedge: () => { mesh([[0.14, 0.12], [0.94, 0.14], [0.94, 0.58], [0.5, 0.5]]); mesh([[-0.14, 0.12], [-0.94, 0.14], [-0.94, 0.58], [-0.5, 0.5]]); lamp([[0.5, 0.66], [0.95, 0.72], [0.96, 0.97], [0.58, 0.9]], [[0.84, 0.82, 0.03]], [[0.52, 0.68], [0.72, 0.8], [0.94, 0.74], [0.72, 0.8], [0.66, 0.9]], 0.4, 0.42); },
    quadbox: () => { mesh(C(0.95, 0.5, 0.9, 0.01), 5); on('front'); both((k) => [0.6, 0.83].forEach((x) => { go(circ(X(x) * k, Y(0.7, s.noseY), 0.084), { col: '#c9ced1', rough: 0.14, metal: 1, coat: 1 }); go(circ(X(x) * k, Y(0.7, s.noseY), 0.07), { col: '#e8eef1', rough: 0.06, metal: 0.4, coat: 1, emi: [0, 1, 0] }); })); go(poly(C(0.98, 0.3, 0.42).map(([x, y]) => [X(x), Y(y, s.noseY)])), b.car === 'rallye' ? BLK : { col: '#c9ced1', rough: 0.14, metal: 1, coat: 1, bump: 190 }); },
    round: () => { on('front'); mesh(b.car === 'farmhand' ? C(0.5, 0.42, 0.86, 0.06) : C(0.42, 0.16, 0.46, 0.1), b.car === 'farmhand' ? 5 : 0); on('front'); both((k) => { const x = X(0.74) * k, y = Y(b.car === 'farmhand' ? 0.72 : 0.8, s.noseY), r = s.H > 1.5 ? 0.12 : 0.1; go(circ(x, y, r * 1.22), { col: '#d3d8da', rough: 0.12, metal: 1, coat: 1 }); go(circ(x, y, r), { col: '#eef3f5', rough: 0.05, metal: 0.35, coat: 1, emi: [0, 1, 0] }); go(circ(X(0.7) * k, Y(0.5, s.noseY), 0.035), { col: '#e08a20', emi: [0, 0, 0.5] }); }); go(poly(C(0.96, 0.22, 0.32).map(([x, y]) => [X(x), Y(y, s.noseY)])), { col: '#cfd4d6', rough: 0.12, metal: 1, coat: 1, bump: 190 }); if (s.noseY < 0.9) { on('top'); both((k) => { go(circ(0.07, k * X(0.76), 0.13), { col: '#d3d8da', rough: 0.14, metal: 1, coat: 1 }); go(circ(0.05, k * X(0.76), 0.095), { col: '#eef3f5', rough: 0.05, emi: [0, 0.8, 0] }); }); } },
    truck: () => { mesh(C(0.6, 0.62, 0.92), 6); on('front'); go(poly(C(0.98, 0.1, 0.46).map(([x, y]) => [X(x), Y(y, s.noseY)])), { col: '#1a1c1e', rough: 0.7, metal: 0, coat: 0, bump: 160 }); lamp([[0.64, 0.62], [0.84, 0.62], [0.84, 0.92], [0.64, 0.92]], [[0.74, 0.77, 0.075]], null, 0, 0); on('front'); both((k) => go(poly(R(0.86, 0.96, 0.62, 0.92).map(([x, y]) => [X(x) * k, Y(y, s.noseY)])), { col: '#e08a20', rough: 0.2, coat: 1, emi: [0, 0.1, 0.6] })); fog(0.72, 0.28, 0.06); },
    raptor: () => { mesh(C(0.62, 0.5, 0.94, 0.02), 3); on('front'); go(poly(C(0.98, 0.06, 0.4).map(([x, y]) => [X(x), Y(y, s.noseY)])), { col: '#1a1c1e', rough: 0.7, metal: 0, coat: 0, bump: 160 }); lamp([[0.66, 0.52], [0.97, 0.54], [0.97, 0.94], [0.66, 0.92]], [[0.81, 0.68, 0.045], [0.81, 0.82, 0.045]], [[0.94, 0.58], [0.7, 0.57], [0.7, 0.89], [0.94, 0.9]], 0.2, 0); fog(0.7, 0.22, 0.05); on('front'); both((k) => go(circ(X(0.06 + 0.1) * k, Y(0.9, s.noseY), 0.018), { col: '#f0a030', emi: [0, 0, 1] })); },
  };
  if (b.kit === 4) { mesh(C(0.8, 0.04, 0.5, 0.1)); } (fronts[s.front] ?? fronts.slim)(); if (b.kit === 2 || b.kit === 3) mesh(C(0.72, 0.05, 0.44, 0.1));
  on('front'); go(poly([[-2, 0], [2, 0], [2, s.gc + 0.05], [-2, s.gc + 0.05]]), BLK); if (b.kit < 2) { go(poly(R(-0.2, 0.2, 0.44, 0.56).map(([x, y]) => [X(x), Y(y, s.noseY)])), { col: '#e9e6d6', rough: 0.4, metal: 0, coat: 0.3, bump: 170 }); plate('front', 0.5, s.noseY); }
  // rear
  const TL: Ink = { col: '#5d0906', rough: 0.08, metal: 0.1, coat: 1, emi: [0.22, 0, 0] }, TB: Ink = { col: '#c5160d', rough: 0.1, coat: 1, emi: [1, 0, 0] }, RV: Ink = { col: '#e8ecec', rough: 0.1, coat: 1, emi: [0, 0, 0.25] };
  const tl = (p: Pt[], i: Ink = TL) => { on('rear'); both((k) => go(soft(p.map(([x, y]) => [X(x) * k, Y(y, s.tailY)]), 0.02), { ...i, bump: 150 })); }, tc = (x: number, y: number, r: number, i: Ink = TB) => { on('rear'); both((k) => { go(circ(X(x) * k, Y(y, s.tailY), r * 1.12), BLK); go(circ(X(x) * k, Y(y, s.tailY), r), i); go(circ(X(x) * k, Y(y, s.tailY), r * 0.45), i === TB ? { ...TL } : i); }); };
  const wrapR = (y0: number, y1: number, d = 0.14) => { on('side'); go(soft([[L + 0.02, Y(y0, s.tailY)], [L + 0.02, Y(y1, s.tailY)], [L - d, Y(y1, s.tailY)], [L - d * 0.8, Y(y0, s.tailY)]], 0.02), TL); };
  const masks = (y0: number, y1: number, x = 0.94) => { on('rear'); go(soft(C(x, y0, y1).map(([a, y]) => [X(a), Y(y, s.tailY)]), 0.02), { ...BLK, rough: 0.2, coat: 1, bump: 100 }); };
  const rears: Record<string, () => void> = {
    bar: () => { tl(R(0.5, 0.95, 0.66, 0.86)); tl(R(0.54, 0.92, 0.7, 0.75), TB); wrapR(0.66, 0.86); },
    hatch: () => { tl([[0.66, 0.6], [0.96, 0.58], [0.96, 0.96], [0.74, 0.94]]); tl(R(0.78, 0.93, 0.64, 0.72), TB); tl(R(0.78, 0.93, 0.76, 0.81), RV); wrapR(0.58, 0.96, 0.18); },
    split: () => { tl(R(0.46, 0.96, 0.68, 0.9, 0.02)); tl(R(0.52, 0.7, 0.72, 0.86), TB); tl(R(0.75, 0.92, 0.72, 0.86), TB); wrapR(0.68, 0.9, 0.18); },
    block: () => { tl(R(0.6, 0.96, 0.62, 0.9)); tc(0.71, 0.76, 0.06); tc(0.86, 0.76, 0.06); wrapR(0.62, 0.9, 0.2); },
    oval: () => { masks(0.6, 0.84); tc(0.52, 0.72, 0.062); tc(0.76, 0.72, 0.062); },
    quad: () => { tl(R(0.46, 0.95, 0.62, 0.88), { ...BLK, coat: 1 }); tc(0.58, 0.75, 0.078); tc(0.81, 0.75, 0.078); },
    quadbar: () => { tl([[0.44, 0.64], [0.95, 0.66], [0.96, 0.88], [0.44, 0.86]], { ...BLK, coat: 1 }); for (const x of [0.52, 0.665, 0.81]) tc(x, 0.76, 0.056); tc(0.915, 0.77, 0.03, { col: '#e8902a', emi: [0, 0, 0.6] }); wrapR(0.66, 0.88, 0.1); },
    fullbar: () => { masks(0.64, 0.86); on('rear'); go(poly(C(0.9, 0.7, 0.8).map(([x, y]) => [X(x), Y(y, s.tailY)])), TB); go(poly(C(0.97, 0.36, 0.48).map(([x, y]) => [X(x), Y(y, s.tailY)])), { col: b.car === 'nomad' ? '#141618' : '#c9ced1', rough: 0.14, metal: 1, coat: 1, bump: 190 }); },
    tribar: () => { masks(0.6, 0.84); for (const x of [0.46, 0.62, 0.78]) tl([[x, 0.63], [x + 0.1, 0.63], [x + 0.12, 0.81], [x + 0.02, 0.81]], TB); },
    ute: () => { tl(R(0.82, 0.97, 0.52, 0.94)); tl(R(0.85, 0.94, 0.6, 0.72), TB); wrapR(0.52, 0.94, 0.12); on('rear'); go(poly(C(0.76, 0.5, 0.96).map(([x, y]) => [X(x), Y(y, s.tailY)])), GAP, 0.01); },
    ell: () => { tl([[0.48, 0.74], [0.48, 0.9], [0.96, 0.9], [0.96, 0.62], [0.72, 0.62], [0.7, 0.74]]); tl(R(0.52, 0.93, 0.81, 0.86), TB); tl(R(0.76, 0.93, 0.66, 0.72), TB); wrapR(0.62, 0.9, 0.18); },
    band: () => { masks(0.56, 0.74, 0.93); on('rear'); go(poly(C(0.92, 0.58, 0.72).map(([x, y]) => [X(x), Y(y, s.tailY)])), TL); tl(R(0.6, 0.9, 0.61, 0.69), TB); wrapR(0.56, 0.74, 0.1); },
    round2: () => { mesh(C(0.9, 0.5, 0.74, 0.02), 4, s.tailY, 'rear'); tc(0.74, 0.8, 0.085); },
    ypsilon: () => { mesh(C(0.94, 0.5, 0.78, 0.02), 0, s.tailY, 'rear'); on('rear'); both((k) => [0.42, 0.62, 0.82].forEach((x) => go(poly([[X(x) * k, Y(0.8, s.tailY)], [X(x + 0.08) * k, Y(0.71, s.tailY)], [X(x) * k, Y(0.62, s.tailY)], [X(x + 0.08) * k, Y(0.71, s.tailY)], [X(x + 0.18) * k, Y(0.71, s.tailY)]], false), TB, 0.022))); },
    posts: () => { tl(R(0.86, 0.98, 0.42, 0.94)); tl(R(0.88, 0.96, 0.66, 0.88), TB); tl(R(0.88, 0.96, 0.52, 0.6), RV); wrapR(0.42, 0.94, 0.08); on('rear'); go(poly(C(0.98, 0.02, 0.2).map(([x, y]) => [X(x), Y(y, s.tailY)])), { col: '#1a1c1e', rough: 0.7, bump: 160 }); if (s.bed) go(poly(C(0.8, 0.4, 0.97).map(([x, y]) => [X(x), Y(y, s.tailY)])), GAP, 0.01); },
  };
  (rears[s.rear] ?? rears.bar)(); on('rear');
  go(poly([[-2, 0], [2, 0], [2, Y(0.13, s.tailY)], [-2, Y(0.13, s.tailY)]]), BLK); go(poly([[X(-1), Y(0.5, s.tailY)], [X(1), Y(0.5, s.tailY)]], false), GAP, 0.008); if (b.kit) mesh(C(0.62, 0.02, 0.26, 0.08), 0, s.tailY, 'rear');
  plate('rear', s.rear === 'posts' || s.rear === 'round2' || s.rear === 'ypsilon' ? 0.36 : s.rear === 'fullbar' ? 0.56 : 0.6, s.tailY);
  if (s.f3 > 0.94 && s.f2 > 0.78) { const B = F.belt(0.97) + 0.04, T = F.roof(s.f2) - 0.11, x = F.ghw(s.f2) * 0.94 - 0.1; go(soft([[-x, B], [x, B], [x * 0.9, T], [-x * 0.9, T]], 0.05), BLK, 0.03); go(soft([[-x, B], [x, B], [x * 0.9, T], [-x * 0.9, T]], 0.05), GL); go(poly([[0, B + 0.01], [0.4, B + 0.05]], false), BLK, 0.016); }
  if (s.bed) { const f = s.f3, B = F.belt(f) + 0.06, T = s.H - 0.12, x = F.ghw(s.f2) - 0.14; go(soft([[-x, B], [x, B], [x * 0.92, T], [-x * 0.92, T]], 0.04), GL); on('top'); go(poly(band(s.f2 + 0.004, s.f3, (q2) => gw(q2))), GL); }

  if (b.worn && b.worn > 1) { const wk = b.worn === 4 ? 1 : b.worn === 3 ? 0.3 : 0.16; // years in a shed: chalky paint, rust from the edges, dust over the lot
    const r = rng(b.car.length * 31 + 7); for (const c of g) { c.restore(); c.save(); c.setTransform(1, 0, 0, 1, 0, 0); }
    g[1].fillStyle = `rgba(0,225,0,${0.3 + 0.42 * wk})`; g[1].globalCompositeOperation = 'source-over'; g[1].fillRect(0, 0, size, size); const rc = ['#6b3418', '#8a4420', '#4b2714', '#a35a2a', '#5a2f1a'];
    for (let i = 0; i < 260 * wk; i++) { const x = r() * size, y = r() * size, n = 5 + r() * 16, R = (0.006 + r() * r() * 0.05) * size; g[0].globalAlpha = 0.35 + r() * 0.5; g[0].fillStyle = rc[Math.floor(r() * 5)]; g[3].fillStyle = 'rgb(105,105,105)'; for (let k = 0; k < n; k++) { const a = r() * 6.28, q = r() * R, w = R * (0.1 + r() * 0.35); for (const c of [g[0], g[3]]) { c.beginPath(); c.ellipse(x + Math.cos(a) * q * 1.6, y + Math.sin(a) * q, w, w * (0.5 + r() * 0.5), r() * 3, 0, 7); c.fill(); } } if (r() < 0.4) { g[0].globalAlpha = 0.22; g[0].fillRect(x, y, 2 + r() * 5 * q, R * 3); } }
    g[0].globalAlpha = 0.34 * wk; g[0].fillStyle = '#a3937a'; g[0].fillRect(0, 0, size, size); g[0].globalAlpha = 1; g[2].fillStyle = `rgba(0,0,0,${0.35 + 0.4 * wk})`; g[2].fillRect(0, 0, size, size);
  }

  function plate(v: Side, y: number, t: number) { on(v); const w = 0.24, h = 0.06, cy = Y(y, t); go(poly([[-w, cy - h], [w, cy - h], [w, cy + h], [-w, cy + h]]), { col: '#f3f0e2', rough: 0.45, metal: 0, coat: 0.2, emi: v === 'rear' ? [0.05, 0.03, 0] : undefined, bump: 165 }); const c = g[0]; c.save(); c.translate(0, cy); c.scale(1, -1); c.fillStyle = '#1c2a66'; c.font = '700 0.085px "Saira Variable",Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('SUN·' + b.num.padStart(3, '0'), 0, 0.005); c.restore(); }
  function number(v: 'top') { on(v); const c = g[0], cx = A(s.cowl * 0.55); go(circ(cx, 0, 0.27), { col: '#f4f3ee', rough: 0.35, metal: 0, coat: 1 }); c.save(); c.translate(cx, 0); c.rotate(-Math.PI / 2); c.fillStyle = '#111'; c.font = '800 0.36px "Saira Variable",Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(b.num, 0, 0.02); c.restore(); }
  function vinyl() {
    if (!b.vinyl) return; const V: Ink = { col: b.vinylCol, rough: b.finish === 2 ? 0.62 : 0.3, metal: 0.1, coat: fc }, r = rng(5 + b.vinyl), v = b.vinyl;
    if (v === 1) { on('top'); both((k) => go(poly([[0, k * 0.09], [L, k * 0.09], [L, k * 0.33], [0, k * 0.33]]), V)); for (const w of ['front', 'rear'] as const) { on(w); both((k) => go(poly([[k * 0.09, 0], [k * 0.33, 0], [k * 0.33, 2], [k * 0.09, 2]]), V)); } }
    if (v === 2) { on('side'); go(poly([[L * 0.12, 0.42], [L * 0.98, 0.78], [L * 0.98, 0.9], [L * 0.3, 0.52], [L * 0.1, 0.48]]), V); go(poly([[L * 0.34, 0.3], [L * 0.9, 0.55], [L * 0.9, 0.6], [L * 0.32, 0.34]]), V); }
    if (v === 3) { on('side'); const bl = (x: number, y: number, l: number, h: number) => go(() => { CTX.moveTo(x, y); CTX.quadraticCurveTo(x + l * 0.4, y + h, x + l, y + h * 0.3); CTX.quadraticCurveTo(x + l * 0.5, y + h * 0.45, x + l * 0.2, y - h * 0.35); CTX.closePath(); }, V); for (let i = 0; i < 9; i++) bl(L * (0.12 + i * 0.075), 0.3 + i * 0.03 + r() * 0.1, 0.9 + r() * 0.6, (0.28 + r() * 0.15) * (i % 2 ? -0.6 : 1)); on('top'); for (let i = 0; i < 5; i++) both((k) => go(() => { const x = 0.15 + i * 0.16, y = k * (0.15 + i * 0.12); CTX.moveTo(x, y); CTX.quadraticCurveTo(x + 0.4, y + k * 0.25, x + 1.1, y + k * 0.05); CTX.quadraticCurveTo(x + 0.5, y + k * 0.1, x, y); }, V)); }
    if (v === 5) { on('side'); go(poly([[-0.1, 0], [L + 0.1, 0], [L + 0.1, 0.56], [-0.1, 0.46]]), V); for (const w of ['front', 'rear'] as const) { on(w); go(poly([[-2, 0], [2, 0], [2, 0.5], [-2, 0.5]]), V); } }
    if (v === 6) { on('side'); for (let i = 0; i < 34; i++) { let x = L * (0.3 + r() * 0.65), y = 0.25 + r() * 0.6; const p: Pt[] = [[x, y]]; for (let k = 0; k < 4; k++) { if (k % 2) x += (r() - 0.3) * 0.5; else { y += (r() - 0.5) * 0.25; x += 0.05; } p.push([x, y]); } go(poly(p, false), V, 0.012); go(circ(x, y, 0.018), V); } }
    if (v === 7) { on('side'); for (let i = 0; i < 26; i++) { const x = L * (0.25 + 0.75 * Math.sqrt(r())), y = 0.2 + r() * 0.75, l = 0.2 + (x / L) * 0.5, h = 0.03 + r() * 0.09; go(poly([[x, y], [x + l, y + h], [x + l * 1.15, y + h * 2.2], [x + l * 0.3, y + h]]), V); } on('top'); for (let i = 0; i < 12; i++) both((k) => { const x = L * (0.5 + r() * 0.5), y = k * r() * F.hw; go(poly([[x, y], [x + 0.5, y + k * 0.05], [x + 0.55, y + k * 0.14]]), V); }); }
    if (v === 8) { on('side'); for (let i = 0; i < 4; i++) go(() => { const y = 0.3 + i * 0.1; CTX.moveTo(L * 0.16, y); for (let k = 0; k <= 60; k++) { const x = L * (0.16 + 0.8 * k / 60); CTX.lineTo(x, y + 0.1 * Math.sin(k * 0.32 + i) * (k / 60) + k * 0.003); } }, V, 0.05 - i * 0.009); for (let i = 0; i < 26; i++) go(circ(L * (0.3 + i * 0.026), 0.46 + 0.1 * Math.sin(i * 0.75) + i * 0.007, 0.045), V, 0.012); }
  }
  const tex = (c: HTMLCanvasElement, srgb = false) => { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; t.generateMipmaps = true; return t; };
  void bedIn; return { map: tex(cs[0], true), orm: tex(cs[1]), emi: tex(cs[2]), bump: tex(cs[3]) };
}
