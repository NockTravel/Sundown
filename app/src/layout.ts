// Decides what stands where: buildings, trees, lamps, docks, signs. Pure data plus the collision set.
import { Solids, type WorldMap, districtAt, type Samp } from './map';
import { clamp, fbm, rng } from './util';
export type Style = 'glass' | 'grid' | 'deco' | 'shop' | 'euro' | 'tin' | 'shed' | 'slab';
export interface Bld { x: number; z: number; w: number; d: number; h: number; rot: number; y: number; st: Style; seed: number; col: number; roof: 'flat' | 'gable' | 'none'; shop: boolean; set?: number }
export interface Tree { x: number; y: number; z: number; s: number; r: number; k: number }
export const TREE = { palm: 0, gum: 1, pine: 2, broad: 3, cypress: 4, sakura: 5, bush: 6, spinifex: 7, deadgum: 8 } as const;
export interface Lamp { x: number; y: number; z: number; rot: number; k: 'high' | 'street' | 'old'; px: number; pz: number; post?: number }
export interface Sign { x: number; y: number; z: number; w: number; h: number; rot: number; id: number; k: 'neon' | 'board' }
export interface Crate { x: number; y: number; z: number; rot: number; col: number }
export interface Layout { blds: Bld[]; trees: Tree[]; lamps: Lamp[]; signs: Sign[]; crates: Crate[]; solids: Solids; pads: { x0: number; z0: number; x1: number; z1: number; y: number; k: 'walk' | 'dock' }[] }
const TOKYO = [0x6f7780, 0x8b8f94, 0x9c948a, 0x525a63, 0xa8a5a0, 0x77706c, 0x4b5560], MIAMI = [0xf5c9b8, 0xf7e3b5, 0xbfe3da, 0xf2b8c6, 0xfaf3e6, 0xc9dcef, 0xffd9a0, 0xe9c7e8], EURO = [0xe9d3a8, 0xe2b48a, 0xd9c7a6, 0xf0e6d0, 0xd79f7c, 0xcbb79a, 0xe8c9b0], OZ = [0xe6e0cf, 0xcfd8d0, 0xd9c8a4, 0xb9c6cf, 0xe3cdb4, 0xc4a585];

export function makeLayout(m: WorldMap): Layout {
  const r = rng(77), solids = new Solids(), L: Layout = { blds: [], trees: [], lamps: [], signs: [], crates: [], solids, pads: [] }, pick = <T,>(a: T[]) => a[Math.floor(r() * a.length)];
  const clear = (x: number, z: number, R: number) => { for (const s of m.near(x, z, R + 16)) if (Math.hypot(s.x - x, s.z - z) - s.w / 2 < R) return false; return true; };
  const boxClear = (x: number, z: number, w: number, d: number, rot: number, gap: number) => { const c = Math.cos(rot), s = Math.sin(rot); for (const q of m.near(x, z, Math.hypot(w, d) / 2 + 16)) { const dx = q.x - x, dz = q.z - z, u = Math.max(0, Math.abs(dx * c + dz * s) - w / 2), v = Math.max(0, Math.abs(-dx * s + dz * c) - d / 2); if (Math.hypot(u, v) < q.w / 2 + gap) return false; } return true; };
  const occ: Bld[] = [], free = (x: number, z: number, R: number) => { for (const b of occ) if (Math.abs(b.x - x) < 60 && Math.abs(b.z - z) < 60 && Math.hypot(b.x - x, b.z - z) < R + Math.hypot(b.w, b.d) / 2 - 1) return false; return true; };
  const put = (b: Omit<Bld, 'y' | 'seed'>, gap = 4.2, check = true) => { if (!boxClear(b.x, b.z, b.w, b.d, b.rot, gap)) return false; if (check && !free(b.x, b.z, Math.min(b.w, b.d) / 2)) return false; const c = Math.cos(b.rot), s = Math.sin(b.rot); let y = 1e9; for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, 0]]) y = Math.min(y, m.terrain(b.x + (u * b.w * c - v * b.d * s) / 2, b.z + (u * b.w * s + v * b.d * c) / 2)); if (y < 0.4) return false; const q = { ...b, y, seed: r() }; L.blds.push(q); occ.push(q); solids.addBox(b.x, b.z, b.w / 2, b.d / 2, b.rot, y - 2, y + b.h); return true; };
  // ---- Shinsei
  for (let i = 0; i < 7; i++) for (let j = 0; j < 7; j++) {
    const x0 = 1187 + i * 120, z0 = -2013 + j * 120, cx = x0 + 53, cz = z0 + 53, c = clamp(1 - Math.hypot(cx - 1600, cz + 1600) / 520);
    L.pads.push({ x0: x0 + 0.6, z0: z0 + 0.6, x1: x0 + 105.4, z1: z0 + 105.4, y: m.terrain(cx, cz), k: 'walk' });
    if (i === 3 && j === 3) { for (let k = 0; k < 26; k++) L.trees.push({ x: x0 + 8 + r() * 90, z: z0 + 8 + r() * 90, y: m.terrain(cx, cz), s: 0.8 + r() * 0.6, r: r() * 6, k: TREE.sakura }); continue; }
    const n = r() < 0.35 + c * 0.3 ? 2 : 3, lot = 97 / n;
    for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) { if (n === 3 && a === 1 && b === 1) continue; const h = (n === 2 ? 34 : 14) + r() * 26 + c * c * (n === 2 ? 150 : 70) * (0.4 + r() * 0.6); put({ x: x0 + 4.5 + lot * (a + 0.5), z: z0 + 4.5 + lot * (b + 0.5), w: lot - 2 - r() * 3, d: lot - 2 - r() * 3, h, rot: 0, st: h > 60 ? (r() < 0.65 ? 'glass' : 'slab') : r() < 0.6 ? 'grid' : 'slab', col: pick(TOKYO), roof: 'flat', shop: true, set: h > 70 && r() < 0.6 ? 0.3 : 0 }, 4); }
    for (const [x, z, rt] of [[x0 - 0.2, 0, 0], [x0 + 106.2, 0, 0], [0, z0 - 0.2, 1], [0, z0 + 106.2, 1]] as number[][]) for (let k = 0; k < 4; k++) if (r() < 0.45) { const t = 12 + k * 26 + r() * 8; L.trees.push({ x: rt ? x0 + t : x + (x < cx ? 2 : -2), z: rt ? z + (z < cz ? 2 : -2) : z0 + t, y: m.terrain(cx, cz) + 0.15, s: 0.55 + r() * 0.2, r: r() * 6, k: r() < 0.6 ? TREE.sakura : TREE.broad }); }
  }
  // ---- Costa Palma
  for (let i = 0; i < 6; i++) for (let j = 0; j < 7; j++) {
    const x0 = 1307 + i * 110, z0 = 1157 + j * 150, cx = x0 + 48, cz = z0 + 68, c = clamp(1 - Math.hypot(cx - 1690, cz - 1640) / 330);
    L.pads.push({ x0: x0 + 0.6, z0: z0 + 0.6, x1: x0 + 95.4, z1: z0 + 135.4, y: m.terrain(cx, cz), k: 'walk' });
    if (i === 1 && j === 4) { for (let k = 0; k < 30; k++) L.trees.push({ x: x0 + 8 + r() * 80, z: z0 + 8 + r() * 120, y: m.terrain(cx, cz), s: 0.8 + r() * 0.5, r: r() * 6, k: TREE.palm }); continue; }
    for (let a = 0; a < 2; a++) for (let b = 0; b < 3; b++) { const h = 8 + r() * 14 + c * 95 * r(); put({ x: x0 + 6 + 42 * (a + 0.5), z: z0 + 6 + 41.5 * (b + 0.5), w: 34 + r() * 5, d: 32 + r() * 6, h, rot: 0, st: h > 45 ? (r() < 0.6 ? 'glass' : 'deco') : 'deco', col: pick(MIAMI), roof: 'flat', shop: r() < 0.75, set: h > 50 ? 0.25 : 0 }, 4); }
  }
  for (let j = 0; j < 22; j++) { const z = 1112 + j * 55; L.pads.push(); put({ x: 2380, z: z + 10, w: 62, d: 38, h: 12 + r() * 20, rot: 0, st: 'deco', col: pick(MIAMI), roof: 'flat', shop: true }, 5); }
  L.pads.push({ x0: 2338.5, z0: 1097, x1: 2423, z1: 2323, y: m.terrain(2380, 1700), k: 'walk' });
  for (let z = 1100; z < 2330; z += 17) { for (const x of [2319.5, 2340.5, 2438]) if (clear(x, z, 1.2)) L.trees.push({ x, z, y: m.terrain(x, z), s: 0.9 + r() * 0.35, r: r() * 6, k: TREE.palm }); }
  // ---- along-road towns
  const along = (id: string, step: number, off: number, f: (x: number, z: number, rot: number, s: Samp, side: number) => void, p = 1) => { const rd = m.roads.find((q) => q.id === id)!; for (let i = 1; i < rd.s.length - 1; i += step) for (const sd of [1, -1]) { if (r() > p) continue; const s = rd.s[i], o = s.w / 2 + off; f(s.x - s.tz * o * sd, s.z + s.tx * o * sd, Math.atan2(s.tz, s.tx), s, sd); } };
  for (const [id, p] of [['vmain', 0.95], ['vring', 0.95], ['vside', 0.5]] as [string, number][]) along(id, 2, 10.2, (x, z, rot) => { const h = 8 + r() * 7; put({ x, z, w: 12.5 + r() * 3, d: 10 + r() * 2, h, rot, st: 'euro', col: pick(EURO), roof: 'gable', shop: r() < 0.35 }, 3.2); }, p);
  for (let k = 0; k < 160; k++) { const a = r() * 6.28, q = Math.sqrt(r()) * 215; put({ x: -1500 + Math.cos(a) * q, z: -1500 + Math.sin(a) * q, w: 11 + r() * 5, d: 9 + r() * 3, h: 7 + r() * 8, rot: a + 1.57, st: 'euro', col: pick(EURO), roof: 'gable', shop: false }, 3.2); }
  for (const id of ['cool1', 'cool2', 'cool3', 'cool4']) along(id, 3, 13, (x, z, rot) => put({ x, z, w: 15 + r() * 4, d: 11, h: 4.2, rot, st: 'tin', col: pick(OZ), roof: 'gable', shop: false }, 5), 0.85);
  { const rd = m.roads.find((q) => q.id === 'main')!; for (let i = 2; i < 74; i += 3) for (const sd of [1, -1]) { const s = rd.s[i], o = s.w / 2 + 11; put({ x: s.x - s.tz * o * sd, z: s.z + s.tx * o * sd, w: 19, d: 13, h: 5 + r() * 3.5, rot: Math.atan2(s.tz, s.tx), st: 'shop', col: pick(OZ), roof: r() < 0.5 ? 'gable' : 'flat', shop: true }, 4.2); } }
  for (const id of ['ring', 'spine', 'cross']) along(id, 17, 26, (x, z, rot) => { const d = districtAt(x, z); if (d === 'tokyo' || d === 'miami') return; if (r() < 0.6) put({ x, z, w: 14 + r() * 6, d: 10 + r() * 3, h: 5 + r() * 4, rot: rot + (r() - 0.5) * 0.5, st: d === 'europe' ? 'euro' : d === 'australia' ? 'tin' : r() < 0.5 ? 'shed' : 'tin', col: d === 'europe' ? pick(EURO) : pick(OZ), roof: 'gable', shop: false }, 12); }, 0.42);
  along('coast', 9, 16, (x, z, rot) => put({ x, z, w: 16, d: 10, h: 5 + r() * 3, rot, st: 'tin', col: pick(MIAMI), roof: r() < 0.5 ? 'flat' : 'gable', shop: false }, 7), 0.35);
  // ---- airfield, raceway, docks
  for (let i = 0; i < 6; i++) put({ x: -1080 + i * 150, z: 412, w: 60, d: 34, h: 12, rot: 0, st: 'shed', col: 0x9aa4a8, roof: 'gable', shop: false }, 5);
  put({ x: 388, z: 640, w: 14, d: 190, h: 9, rot: 0, st: 'shop', col: 0xe9ebee, roof: 'flat', shop: true }, 8);
  for (const [x, z, w, d] of [[2112, -1940, 60, 90], [2112, -1800, 60, 100], [2112, -1640, 60, 110], [2305, -1905, 70, 60], [2310, -1580, 50, 50], [2120, -1470, 70, 60]]) put({ x, z, w, d, h: 13 + r() * 5, rot: 0, st: 'shed', col: pick([0x7c8a94, 0x9b4d3a, 0x5d7a78, 0xa8a08a]), roof: 'flat', shop: false }, 4);
  L.pads.push({ x0: 2070, z0: -2095, x1: 2510, z1: -1068, y: 6, k: 'dock' });
  const crate = (x: number, z: number, rot: number, n: number) => { const c = Math.cos(rot), s = Math.sin(rot); if (!boxClear(x, z, 12.4, 2.6, rot, 3.2) || !free(x, z, 4)) return; const y = m.terrain(x, z); for (let k = 0; k < n; k++) L.crates.push({ x, z, y: y + k * 2.6, rot, col: pick([0xb5402a, 0x2c6ea3, 0x3f7d4e, 0xd69a2d, 0x7d8790, 0x8c3f6e, 0xe3e0d6]) }); solids.addBox(x, z, 6.15, 1.25, rot, y - 1, y + n * 2.6); void c; void s; };
  for (let x = 2140; x < 2500; x += 14.5) for (let z = -1395; z < -1085; z += 3.1) if (fbm(x / 40, z / 40, 2) > 0.42 && r() < 0.8) crate(x, z, 0, 1 + Math.floor(r() * 4));
  for (let x = 2080; x < 2500; x += 14.5) for (let z = -2085; z < -1430; z += 3.1) if (fbm(x / 50 + 9, z / 50, 2) > 0.58 && r() < 0.7) crate(x, z, 0, 1 + Math.floor(r() * 3));
  // ---- lamps and signs
  for (const rd of m.roads) {
    const k = rd.kind; if (k === 'dirt' || rd.id === 'pass' || rd.id === 'coast' || rd.id.startsWith('ramp')) continue; const step = k === 'highway' ? 7 : k === 'express' || k === 'arena' || k === 'track' || k === 'strip' ? 5 : rd.id === 'touge' ? 9 : 4;
    for (let i = 2; i < rd.s.length - 1; i += step) { const s = rd.s[i], sd = Math.floor(i / step) % 2 ? 1 : -1; const o = s.w / 2 + (k === 'express' || s.bridge ? -0.2 : k === 'track' ? 8 : k === 'arena' ? 2.2 : 1.4), x = s.x - s.tz * o * sd, z = s.z + s.tx * o * sd; if (!s.bridge && m.near(x, z, 14).some((q) => q.r !== s.r && !(q.bridge && !s.bridge) && Math.hypot(q.x - x, q.z - z) < q.w / 2 + 1.5)) continue; if (rd.id.startsWith('mz') && x > 2070 && x < 2230 && false) continue;
      const y = s.bridge ? s.y : m.terrain(x, z), kind = k === 'highway' || k === 'express' || k === 'track' || k === 'arena' || k === 'strip' ? 'high' : districtAt(x, z) === 'europe' ? 'old' : 'street'; const ln = kind === 'high' ? 3.4 : kind === 'old' ? 0.2 : 2.2;
      L.lamps.push({ x, y, z, rot: Math.atan2(s.tz * sd, -s.tx * sd) * -1, k: kind, px: x + s.tz * ln * sd, pz: z - s.tx * ln * sd }); if (!s.bridge) solids.addPost({ x, z, r: 0.22, y, soft: true, id: L.lamps.length - 1, kind: 0 }); } }
  for (const b of L.blds) { if (districtAt(b.x, b.z) === 'tokyo' && b.shop && b.x < 2060) { for (let k = 0; k < 6; k++) { const sd = Math.floor(r() * 4), h = 7 + r() * 10, v = r() < 0.62; if (5 + h > b.h) continue; const ox = sd === 0 ? b.w / 2 : sd === 1 ? -b.w / 2 : (r() - 0.5) * b.w * 0.8, oz = sd === 2 ? b.d / 2 : sd === 3 ? -b.d / 2 : (r() - 0.5) * b.d * 0.8, nx = sd === 0 ? 1 : sd === 1 ? -1 : 0, nz = sd === 2 ? 1 : sd === 3 ? -1 : 0; if (v) L.signs.push({ x: b.x + ox + nx * 1.1, z: b.z + oz + nz * 1.1, y: b.y + 5 + h / 2, w: 1.7, h, rot: nx ? 0 : Math.PI / 2, id: Math.floor(r() * 12), k: 'neon' }); else L.signs.push({ x: b.x + ox + nx * 0.25, z: b.z + oz + nz * 0.25, y: b.y + 7 + r() * Math.min(20, b.h - 10), w: 9, h: 3.4, rot: Math.atan2(nx, nz), id: 12 + Math.floor(r() * 8), k: 'neon' }); } }
    else if (b.st === 'deco' && b.shop && r() < 0.7) { const e = b.x > 2300; L.signs.push({ x: b.x + (e ? -b.w / 2 - 0.3 : 0), z: b.z + (e ? 0 : b.d / 2 + 0.3), y: b.y + Math.min(b.h - 2.4, 7 + r() * 6), w: 10, h: 3.8, rot: e ? -Math.PI / 2 : 0, id: 20 + Math.floor(r() * 8), k: 'neon' }); }
    else if (b.st === 'shop' && b.shop && r() < 0.8 && b.d < 100) { const c = Math.cos(b.rot), s = Math.sin(b.rot); for (const q of [1, -1]) { const x = b.x - s * (b.d / 2 + 0.25) * q, z = b.z + c * (b.d / 2 + 0.25) * q; if (m.near(x, z, 14).some((v) => Math.hypot(v.x - x, v.z - z) < 13)) { L.signs.push({ x, z, y: b.y + 4.4, w: 8, h: 1.9, rot: -b.rot + (q > 0 ? 0 : Math.PI), id: 28 + Math.floor(r() * 4), k: 'neon' }); break; } } } }
  for (const id of ['ring', 'spine', 'cross']) along(id, 41, 11, (x, z, _rot, s, sd) => { if (!clear(x, z, 6) || !free(x, z, 8)) return; L.signs.push({ x, z, y: m.terrain(x, z) + 8.5, w: 13, h: 5.2, rot: Math.atan2(-s.tx * sd, -s.tz * sd), id: Math.floor(r() * 8), k: 'board' }); solids.addPost({ x, z, r: 0.4, y: m.terrain(x, z) }); }, 0.75);
  // ---- trees
  const tree = (x: number, z: number, k: number, s: number, post = true) => { const y = m.terrain(x, z); if (y < 1.2) return; L.trees.push({ x, z, y, s, r: r() * 6.28, k }); if (post && k < 6) solids.addPost({ x, z, r: 0.32 * s, y }); };
  for (let n = 0; n < 26000; n++) {
    const x = (r() - 0.5) * 5700, z = (r() - 0.5) * 5700, d = districtAt(x, z), su = m.natural(x, z, m.terrain(x, z)); if (su === 'concrete' || su === 'water') continue; const den = fbm(x / 190 + 3, z / 190 + 8, 3), h = m.terrain(x, z);
    const R = su === 'dirt' ? 5.5 : 4; if (d === 'australia' || su === 'dirt') { if (su !== 'dirt') { if (den > 0.52 && clear(x, z, R)) tree(x, z, TREE.gum, 0.8 + r() * 0.7); continue; } const q = r(); if (!clear(x, z, R) || !free(x, z, 3)) continue; if (q < 0.55) tree(x, z, TREE.spinifex, 0.7 + r() * 0.9); else if (q < 0.72) tree(x, z, TREE.gum, 0.6 + r() * 0.7); else if (q < 0.78) tree(x, z, TREE.deadgum, 0.7 + r() * 0.6); continue; }
    if (su === 'sand') { if (d === 'miami' && r() < 0.5 && clear(x, z, 4)) tree(x, z, TREE.palm, 0.8 + r() * 0.5); continue; }
    if (x > 330 && x < 1010 && z > 260 && z < 960 && r() < 0.85) continue; if (x > -930 && x < -140 && z > 1000 && z < 1780 && r() < 0.8) continue; if (z > 380 && z < 530 && x > -1230 && x < -60) continue;
    const thick = d === 'europe' ? 0.42 : d === 'tokyo' ? 0.38 : 0.54; if (den < thick - (h > 60 ? 0.12 : 0) && r() > 0.12) continue; if (h > 260 + r() * 60 || !clear(x, z, R) || !free(x, z, 4)) continue;
    if (d === 'europe') tree(x, z, h > 55 ? TREE.pine : r() < 0.3 ? TREE.pine : r() < 0.35 ? TREE.cypress : TREE.broad, 0.8 + r() * 0.7); else if (d === 'tokyo') tree(x, z, r() < 0.25 ? TREE.sakura : r() < 0.6 ? TREE.pine : TREE.broad, 0.8 + r() * 0.5); else if (d === 'miami') tree(x, z, TREE.palm, 0.8 + r() * 0.5); else tree(x, z, r() < 0.25 ? TREE.bush : r() < 0.3 ? TREE.gum : TREE.broad, 0.7 + r() * 0.7);
  }
  along('fir', 1, 5.5, (x, z) => { const q = 5 + r() * 14; void q; if (clear(x, z, 3.4)) tree(x + (r() - 0.5) * 3, z + (r() - 0.5) * 3, TREE.pine, 0.8 + r() * 0.8); }, 0.55); for (const p of [1, 2]) along('fir', 1, 9 + p * 5, (x, z) => { if (clear(x, z, 6)) tree(x + (r() - 0.5) * 4, z + (r() - 0.5) * 4, TREE.pine, 0.9 + r() * 0.8); }, 0.6);
  return L;
}
