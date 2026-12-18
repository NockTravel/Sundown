// The world as data: terrain height, roads, surfaces, the road graph and routes. No rendering here, so it runs in tests too.
import { clamp, fbm, lerp, noise, rng, smooth } from './util';
import { JUMPS, PLACES, RAMP, type Site } from './places';

export type Surf = 'asphalt' | 'dirt' | 'grass' | 'sand' | 'concrete' | 'water';
export type District = 'europe' | 'tokyo' | 'miami' | 'australia' | 'heartland';
export const DISTRICT_NAMES: Record<District, string> = { europe: 'Valmont', tokyo: 'Shinsei', miami: 'Costa Palma', australia: 'Wattle Coast', heartland: 'The Heartland' };
export type RoadKind = 'highway' | 'street' | 'lane' | 'dirt' | 'track' | 'express' | 'strip' | 'arena';
export interface RoadDef { id: string; name: string; kind: RoadKind; w: number; pts: number[][]; closed?: boolean; snap?: boolean | 'a' | 'b'; elev?: boolean; straight?: boolean }
export interface Samp { x: number; z: number; y: number; r: number; i: number; tx: number; tz: number; s: number; w: number; fixed: boolean; bridge: boolean; rail: number }
export interface Road extends RoadDef { s: Samp[]; len: number; surf: Surf }
export const HALF = 3000, CELL = 10, N = (HALF * 2) / CELL + 1, STEP = 8;

const g2 = (x: number, z: number, cx: number, cz: number, s: number) => Math.exp(-((x - cx) ** 2 + (z - cz) ** 2) / (2 * s * s));
const box = (x: number, z: number, x0: number, z0: number, x1: number, z1: number, f: number) =>
  smooth(x0 - f, x0, x) * smooth(x1 + f, x1, x) * smooth(z0 - f, z0, z) * smooth(z1 + f, z1, z);

export function districtAt(x: number, z: number): District {
  if (x < -250 && z < -700) return 'europe';
  if (x > 950 && z < -780 || (x > 250 && z < -1850)) return 'tokyo';
  if (x > 1000 && z > 850) return 'miami';
  if (x < -950 && z > 250) return 'australia';
  return 'heartland';
}
export function baseHeight(x: number, z: number) {
  const n = fbm(x / 420 + 9, z / 420 + 3, 4);
  let h = 9 + (n - 0.42) * 46;
  h += 330 * g2(x, z, -2150, -2080, 300) * (0.75 + 0.5 * fbm(x / 160, z / 160, 3));              // Valmont massif
  h += 70 * g2(x, z, -1750, -2250, 420) + 30 * g2(x, z, -1500, -1500, 500);
  h += 165 * g2(x, z, 650, -2390, 210) * (0.8 + 0.35 * fbm(x / 120, z / 120, 3));               // Kuromori
  const out = smooth(-900, -1300, x) * smooth(200, 600, z);                                      // outback: flats and mesas
  if (out > 0) { const m = fbm(x / 260 + 40, z / 260 + 7, 3); h = lerp(h, 12 + (n - 0.4) * 22 + 62 * smooth(0.6, 0.66, m), out); }
  h = lerp(h, 6, box(x, z, 1060, -2140, 2520, -1060, 130));                                      // Shinsei
  h = lerp(h, 4, box(x, z, 1180, 1050, 2560, 2330, 130));                                        // Costa Palma
  h = lerp(h, 14, box(x, z, -1800, 1380, -1300, 1780, 120));                                     // Coolibah township
  h = lerp(h, 12, box(x, z, 330, 260, 1010, 960, 110)); h = lerp(h, 12, box(x, z, -1230, 360, -60, 560, 90));
  h = lerp(h, 13, box(x, z, -930, 1000, -140, 1780, 100));
  h = lerp(h, -5, box(x, z, 2075, 1080, 2215, 2360, 45));                                        // lagoon
  h = lerp(h, 9, smooth(330, 210, Math.hypot((x - 400) * 0.8, z + 560))); h = lerp(h, -7, smooth(190, 120, Math.hypot((x - 400) * 0.8, z + 560) + (noise(x / 50, z / 50) - 0.5) * 50)); // Mirror Lake
  const e = Math.max(Math.abs(x), Math.abs(z)) + (fbm(x / 300 + 5, z / 300, 3) - 0.5) * 260;
  const east = x > 2000 && z > 700 ? smooth(2500, 2590, x) : 0;
  const land = Math.min(smooth(2900, 2690, e), 1 - east);
  return lerp(-14, h, land);
}

const grid: RoadDef[] = [];
for (let i = 0; i < 8; i++) {
  const x = 1180 + i * 120, z = -2020 + i * 120;
  grid.push({ id: 'tx' + i, name: ['Minato', 'Asagiri', 'Hoshi', 'Kanda', 'Ryusei', 'Tsuki', 'Aoba', 'Wangan'][i] + '-dori', kind: 'street', w: 14, straight: true, pts: [[x, -2020], [x, i === 3 || i === 0 ? -1064 : -1180]], snap: i === 3 || i === 0 ? 'b' : undefined });
  grid.push({ id: 'tz' + i, name: ['Kita', 'Sakura', 'Momiji', 'Eki-mae', 'Neon', 'Shio', 'Minami', 'Kaigan'][i] + '-dori', kind: 'street', w: 14, straight: true, pts: [[i === 4 || i === 2 ? 1070 : 1180, z], [i === 1 || i === 5 ? 2210 : 2020, z]], snap: i === 4 || i === 2 ? 'a' : undefined });
}
for (let i = 0; i < 7; i++) grid.push({ id: 'mx' + i, name: `${i + 1}th Avenue`, kind: 'street', w: 14, straight: true, pts: [[1300 + i * 110, 1150], [1300 + i * 110, 2200]] });
for (let i = 0; i < 8; i++) grid.push({ id: 'mz' + i, name: ['Flamingo', 'Biscay', 'Calypso', 'Mango', 'Havana', 'Coral', 'Marlin', 'Sunset'][i] + (i === 1 || i === 5 ? ' Causeway' : ' Street'), kind: 'street', w: 14, straight: true, pts: [[i % 3 === 0 ? 1200 : 1300, 1150 + i * 150], [i === 1 || i === 5 ? 2330 : 1960, 1150 + i * 150]], snap: i % 3 === 0 ? 'a' : undefined });

const loopRect = (x0: number, z0: number, x1: number, z1: number, r: number, y: number) => {
  const p: number[][] = [], c = (cx: number, cz: number, a0: number) => { for (let k = 0; k <= 4; k++) { const a = a0 + (k / 4) * Math.PI / 2; p.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r, y]); } };
  const e = (xa: number, za: number, xb: number, zb: number) => { for (let k = 1; k < 8; k++) p.push([lerp(xa, xb, k / 8), lerp(za, zb, k / 8), y + 2 * Math.sin(k / 8 * Math.PI)]); };
  c(x1 - r, z1 - r, 0); e(x1 - r, z1, x0 + r, z1); c(x0 + r, z1 - r, Math.PI / 2); e(x0, z1 - r, x0, z0 + r); c(x0 + r, z0 + r, Math.PI); e(x0 + r, z0, x1 - r, z0); c(x1 - r, z0 + r, Math.PI * 1.5); e(x1, z0 + r, x1, z1 - r);
  return p;
};
export const ROADS: RoadDef[] = [
  { id: 'ring', name: 'Meridian Highway', kind: 'highway', w: 19, closed: true, pts: [[0, -1750], [560, -1880], [980, -1830], [1070, -1600], [1080, -1250], [1260, -1080], [1800, -1060], [2150, -850], [2220, -300], [2060, 300], [1900, 760], [1640, 1030], [1290, 1050], [1195, 1250], [1190, 1650], [1110, 2130], [620, 2290], [0, 2150], [-600, 2250], [-1080, 2060], [-1250, 1700], [-1190, 1250], [-1400, 700], [-1900, 350], [-2170, -150], [-2060, -700], [-1650, -1000], [-1180, -1130], [-880, -1420], [-500, -1700]] },
  { id: 'spine', name: 'Spine Road', kind: 'highway', w: 16, snap: true, pts: [[0, -1750], [-130, -1300], [-110, -800], [110, -250], [10, 250], [-20, 700], [60, 1300], [10, 1800], [0, 2150]] },
  { id: 'cross', name: 'Crossway', kind: 'highway', w: 16, snap: true, pts: [[-2170, -150], [-1600, -330], [-1050, -250], [-450, -30], [110, -160], [700, -60], [1200, -250], [1700, -230], [2220, -300]] },
  ...grid,
  { id: 'wangan', name: 'Wangan Loop', kind: 'express', w: 13, closed: true, elev: true, pts: loopRect(1300, -1900, 1900, -1300, 70, 19) },
  { id: 'ramp1', name: 'Loop on-ramp', kind: 'express', w: 9, elev: true, snap: 'a', pts: [[1066, -1640, -1], [1110, -1600, 7], [1175, -1560, 10.5], [1250, -1500, 16], [1292, -1440, 19.6], [1300, -1385, 19.2]] },
  { id: 'ramp2', name: 'Loop off-ramp', kind: 'express', w: 9, elev: true, snap: 'a', pts: [[1580, -1066, -1], [1610, -1115, 7.5], [1650, -1180, 11.5], [1705, -1255, 17], [1760, -1294, 20], [1815, -1300, 19.2]] },
  { id: 'docks', name: 'Pier 9', kind: 'lane', w: 15, closed: true, pts: [[2200, -2000], [2330, -2030], [2440, -1960], [2430, -1850], [2330, -1800], [2350, -1700], [2450, -1620], [2420, -1500], [2300, -1440], [2200, -1500], [2215, -1620], [2230, -1760], [2190, -1880]] },
  { id: 'yard', name: 'Container Yard', kind: 'lane', w: 12, closed: true, pts: [[2180, -1330], [2260, -1370], [2330, -1330], [2400, -1370], [2460, -1310], [2420, -1240], [2350, -1250], [2300, -1200], [2350, -1140], [2300, -1100], [2210, -1130], [2230, -1210], [2160, -1250]] },
  { id: 'yardlink', name: 'Yard Gate', kind: 'lane', w: 10, snap: true, pts: [[2300, -1440], [2270, -1400], [2260, -1370]] },
  { id: 'yardlink2', name: 'Yard South Gate', kind: 'lane', w: 10, snap: true, pts: [[2210, -1130], [2160, -1030], [2120, -880]] },
  { id: 'touge', name: 'Kuromori Touge', kind: 'lane', w: 11, snap: true, pts: [[520, -1880], [470, -2010], [560, -2110], [740, -2070], [850, -2110], [830, -2210], [660, -2220], [500, -2200], [420, -2290], [520, -2370], [700, -2330], [830, -2370], [810, -2480], [640, -2490], [560, -2570], [700, -2630], [920, -2560], [1030, -2380], [1080, -2180], [1180, -2020]] },
  { id: 'vmain', name: 'Rue du Marché', kind: 'lane', w: 11, snap: 'a', pts: [[-1180, -1130], [-1290, -1290], [-1400, -1400], [-1500, -1500], [-1620, -1600]] },
  { id: 'vring', name: 'Rue des Remparts', kind: 'lane', w: 10, closed: true, pts: [[-1350, -1500], [-1394, -1394], [-1500, -1350], [-1610, -1390], [-1655, -1500], [-1610, -1612], [-1500, -1655], [-1390, -1610]] },
  { id: 'vside', name: 'Rue de la Gare', kind: 'lane', w: 10, snap: true, pts: [[-1350, -1500], [-1200, -1560], [-1050, -1640], [-850, -1600], [-700, -1560]] },
  { id: 'pass', name: 'Col de Valmont', kind: 'lane', w: 11.5, snap: 'b', pts: [[-1620, -1600], [-1790, -1560], [-1980, -1570], [-2070, -1650], [-1990, -1740], [-1840, -1760], [-1760, -1840], [-1840, -1920], [-2010, -1900], [-2180, -1900], [-2260, -1990], [-2170, -2070], [-2010, -2080], [-1930, -2160], [-2010, -2250], [-2180, -2240], [-2320, -2310], [-2270, -2430], [-2080, -2460], [-1850, -2500], [-1550, -2490], [-1250, -2540], [-900, -2480], [-600, -2500], [-330, -2350], [-120, -2080], [-30, -1752]] },
  { id: 'fir', name: 'Black Fir Stage', kind: 'dirt', w: 10, closed: true, pts: [[-900, -930], [-640, -860], [-380, -960], [-280, -1180], [-360, -1420], [-540, -1480], [-640, -1330], [-560, -1180], [-690, -1080], [-820, -1200], [-960, -1130]] },
  { id: 'firlink', name: 'Logging Track', kind: 'dirt', w: 9, snap: true, pts: [[-280, -1180], [-200, -1160], [-128, -1180]] },
  { id: 'firlink2', name: 'Mill Track', kind: 'dirt', w: 9, snap: true, pts: [[-960, -1130], [-1020, -1170], [-1080, -1210]] },
  { id: 'main', name: 'Coolibah Main Street', kind: 'street', w: 14, snap: true, pts: [[-1245, 1560], [-1500, 1550], [-1800, 1520], [-2100, 1640], [-2440, 1500], [-2590, 1050], [-2460, 560], [-2200, 220], [-2030, 190]] },
  { id: 'cool1', name: 'Wattle Street', kind: 'street', w: 12, straight: true, pts: [[-1500, 1410], [-1500, 1740]] },
  { id: 'cool2', name: 'Banksia Street', kind: 'street', w: 12, straight: true, pts: [[-1660, 1410], [-1660, 1740]] },
  { id: 'cool3', name: 'Ironbark Street', kind: 'street', w: 12, straight: true, pts: [[-1660, 1740], [-1500, 1740], [-1236, 1740]], snap: 'b' },
  { id: 'cool4', name: 'Station Street', kind: 'street', w: 12, straight: true, pts: [[-1660, 1410], [-1500, 1410], [-1212, 1410]], snap: 'b' },
  { id: 'coast', name: 'Shipwreck Coast Road', kind: 'lane', w: 12, snap: true, pts: [[-1080, 2060], [-1190, 2240], [-1330, 2400], [-1560, 2420], [-1760, 2500], [-1960, 2430], [-2150, 2480], [-2360, 2380], [-2470, 2200], [-2430, 2020], [-2540, 1850], [-2500, 1660], [-2440, 1500]] },
  { id: 'redback', name: 'Redback Run', kind: 'dirt', w: 11, closed: true, pts: [[-1620, 800], [-1900, 610], [-2180, 650], [-2370, 880], [-2260, 1060], [-2050, 980], [-1890, 1020], [-1930, 1200], [-2080, 1310], [-1900, 1400], [-1680, 1260], [-1490, 1180], [-1470, 960]] },
  { id: 'redlink', name: 'Station Track', kind: 'dirt', w: 9, snap: true, pts: [[-1470, 960], [-1380, 930], [-1290, 960]] },
  { id: 'redlink2', name: 'Bore Track', kind: 'dirt', w: 9, snap: true, pts: [[-2370, 880], [-2470, 860], [-2560, 850]] },
  { id: 'raceway', name: 'Meridian Raceway', kind: 'track', w: 15, closed: true, pts: [[420, 860], [420, 620], [430, 380], [510, 300], [610, 350], [640, 460], [730, 490], [810, 420], [900, 400], [960, 490], [910, 590], [790, 620], [730, 700], [800, 770], [920, 790], [950, 880], [860, 930], [680, 900], [540, 930]] },
  { id: 'pitroad', name: 'Raceway Drive', kind: 'lane', w: 10, snap: true, pts: [[-20, 700], [200, 720], [420, 740]] },
  { id: 'strip', name: 'Airfield 27', kind: 'strip', w: 26, straight: true, pts: [[-1180, 450], [-120, 450]] },
  { id: 'striplink', name: 'Hangar Road', kind: 'lane', w: 10, snap: true, pts: [[-120, 450], [-60, 455], [-5, 460]] },
  { id: 'iron', name: 'The Ironyard', kind: 'arena', w: 20, closed: true, pts: [[-760, 1180], [-560, 1080], [-320, 1120], [-220, 1300], [-330, 1440], [-490, 1400], [-600, 1480], [-480, 1620], [-560, 1730], [-760, 1700], [-870, 1500], [-850, 1300]] },
  { id: 'ironlink', name: 'Ironyard Gate', kind: 'lane', w: 10, snap: true, pts: [[-220, 1300], [-90, 1310], [55, 1290]] },
  { id: 'ocean', name: 'Ocean Drive', kind: 'street', w: 15, pts: [[2330, 1090], [2330, 1300], [2330, 1600], [2330, 1900], [2330, 2330]], straight: true },
  { id: 'collins', name: 'Pelican Avenue', kind: 'street', w: 12, pts: [[2330, 1090], [2430, 1090], [2430, 2330], [2330, 2330]], straight: true },
  // ---- back roads through the middle
  { id: 'lake', name: 'Lakeside Road', kind: 'lane', w: 11, snap: true, pts: [[-110, -800], [80, -850], [330, -830], [560, -800], [700, -930], [640, -1120], [790, -1270], [960, -1180], [1080, -1250]] },
  { id: 'orchard', name: 'Orchard Lane', kind: 'lane', w: 10.5, snap: true, pts: [[700, -60], [760, -220], [900, -420], [880, -640], [760, -780], [690, -890]] },
  { id: 'wind', name: 'Windrow Track', kind: 'dirt', w: 10, snap: true, pts: [[890, -520], [1100, -600], [1350, -560], [1600, -680], [1880, -640], [2150, -850]] },
  { id: 'mill', name: 'Sawmill Road', kind: 'lane', w: 10.5, snap: true, pts: [[-1050, -250], [-960, -420], [-1060, -580], [-1270, -640], [-1400, -800], [-1650, -1000]] },
  { id: 'solar', name: 'Array Track', kind: 'dirt', w: 10, snap: true, pts: [[-980, -480], [-780, -560], [-540, -520], [-320, -580], [-115, -620]] },
  { id: 'obs', name: 'Highmoor Road', kind: 'lane', w: 10.5, snap: true, pts: [[-2170, -150], [-2360, -260], [-2500, -440], [-2420, -640], [-2540, -840], [-2440, -1060], [-2240, -1120], [-2060, -1240], [-1860, -1200], [-1650, -1000]] },
  { id: 'vine', name: 'Vineyard Road', kind: 'lane', w: 10.5, snap: true, pts: [[1200, -250], [1180, -60], [1290, 100], [1200, 300], [1090, 440], [1200, 620], [1400, 680], [1480, 850], [1640, 1030]] },
  { id: 'canyon', name: 'Wreck Track', kind: 'dirt', w: 10, snap: true, pts: [[1270, 150], [1460, 60], [1660, 120], [1850, 60], [2060, 300]] },
  { id: 'marsh', name: 'Marsh Road', kind: 'lane', w: 10.5, snap: true, pts: [[60, 1300], [250, 1380], [450, 1320], [640, 1180], [840, 1240], [960, 1420], [1190, 1500]] },
  { id: 'swamp', name: 'Billabong Track', kind: 'dirt', w: 10, snap: true, pts: [[400, 1345], [440, 1560], [620, 1700], [580, 1920], [700, 2090], [620, 2290]] },
  { id: 'scrub', name: 'Scrub Track', kind: 'dirt', w: 10, snap: true, pts: [[-1200, 1200], [-1040, 980], [-860, 820], [-620, 780], [-380, 840], [-180, 760], [-20, 700]] },
  { id: 'south', name: 'Roadhouse Road', kind: 'lane', w: 10.5, snap: true, pts: [[-600, 2250], [-560, 2060], [-380, 1940], [-200, 2000], [10, 1800]] },
  { id: 'east', name: 'Cape Contrary Road', kind: 'lane', w: 10.5, snap: true, pts: [[2220, -300], [2400, -330], [2540, -180], [2500, 60], [2560, 280], [2420, 440], [2240, 400], [2060, 300]] },
  { id: 'north', name: 'North Coast Road', kind: 'lane', w: 10.5, snap: true, pts: [[-330, -2350], [-200, -2500], [20, -2560], [230, -2640], [420, -2680], [560, -2570]] },
];

const crPoint = (p: number[][], i: number, t: number, closed: boolean, k: number) => {
  const n = p.length, a = (j: number) => (closed ? p[(j + n) % n] : p[clamp(j, 0, n - 1)])[k] as number;
  const p0 = a(i - 1), p1 = a(i), p2 = a(i + 1), p3 = a(i + 2);
  return 0.5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t * t * t);
};
export interface Route { pts: { x: number; y: number; z: number; w: number; tx: number; tz: number; s: number; k: number; kind: RoadKind }[]; len: number; closed: boolean }
export interface Ground { y: number; surf: Surf; road: Samp | null; lat: number; edge: boolean }

export class WorldMap {
  roads: Road[] = []; h = new Float32Array(N * N); all: Samp[] = []; idx = new Map<Samp, number>(); adj: [number, number][][] = [];
  private cells = new Map<number, Samp[]>(); crossings: { x: number; z: number; y: number; a: Samp; b: Samp }[] = [];
  sites: Site[] = []; ramps: { id: string; x: number; z: number; y: number; tx: number; tz: number }[] = [];
  constructor() { this.makeRoads(); this.makeSites(); this.makeHeights(); this.makeGraph(); }
  private makeRoads() {
    for (const d of ROADS) {
      const P = d.pts.map((p) => [...p]);
      const snap = (p: number[]) => { let b: Samp | null = null, bd = 1e9; for (const r of this.roads) for (const s of r.s) { if (r.elev && !d.elev) continue; const q = (s.x - p[0]) ** 2 + (s.z - p[1]) ** 2; if (q < bd) { bd = q; b = s; } } if (b) { p[0] = b.x; p[1] = b.z; } };
      if (d.snap === true || d.snap === 'a') snap(P[0]);
      if (d.snap === true || d.snap === 'b') snap(P[P.length - 1]);
      const raw: number[][] = [], n = d.closed ? P.length : P.length - 1;
      for (let i = 0; i < n; i++) for (let k = 0; k < 40; k++) {
        const t = k / 40, q = P[(i + 1) % P.length];
        raw.push([0, 1, 2].map((c) => P[i].length <= c ? NaN : d.straight ? lerp(P[i][c], q[c], t) : crPoint(P, i, t, !!d.closed, c)));
      }
      raw.push(d.closed ? raw[0] : P[P.length - 1]);
      let len = 0; const cum = [0]; for (let i = 1; i < raw.length; i++) cum.push(len += Math.hypot(raw[i][0] - raw[i - 1][0], raw[i][1] - raw[i - 1][1]));
      const m = Math.max(2, Math.round(len / STEP)), s: Samp[] = []; let j = 0; const r = this.roads.length;
      for (let i = 0; i < (d.closed ? m : m + 1); i++) {
        const t = (i / m) * len; while (j < cum.length - 2 && cum[j + 1] < t) j++;
        const f = (t - cum[j]) / (cum[j + 1] - cum[j] || 1), a = raw[j], b = raw[j + 1], x = lerp(a[0], b[0], f), z = lerp(a[1], b[1], f), y = d.elev ? lerp(a[2], b[2], f) : NaN;
        s.push({ x, z, y, r, i, tx: 0, tz: 0, s: t, w: d.w, fixed: !!d.elev, bridge: !!d.elev, rail: 0 });
      }
      s.forEach((p, i) => { const a = s[d.closed ? (i - 1 + s.length) % s.length : Math.max(0, i - 1)], b = s[d.closed ? (i + 1) % s.length : Math.min(s.length - 1, i + 1)], l = Math.hypot(b.x - a.x, b.z - a.z) || 1; p.tx = (b.x - a.x) / l; p.tz = (b.z - a.z) / l; });
      const surf: Surf = d.kind === 'dirt' ? 'dirt' : d.kind === 'strip' || d.kind === 'arena' ? 'concrete' : 'asphalt';
      this.roads.push({ ...d, s, len, surf });
    }
    for (const r of this.roads) for (const s of r.s) { const k = this.key(s.x, s.z); let c = this.cells.get(k); if (!c) this.cells.set(k, c = []); c.push(s); }
    // crossings, then relax heights so every road is smooth and every junction is level
    const links: [Samp, Samp][] = [];
    for (const r of this.roads) for (const a of r.s) for (const b of this.near(a.x, a.z, 8)) if (b.r > a.r) {
      const A = this.roads[a.r], B = this.roads[b.r], ea = A.elev && a.y > 7.4, eb = B.elev && b.y > 7.4;
      if (!!ea !== !!eb) continue;
      if (Math.hypot(a.x - b.x, a.z - b.z) < 6.6) links.push([a, b]);
    }
    const base = new Map<Samp, number>();
    for (const r of this.roads) for (const s of r.s) { base.set(s, Math.max(3.4, baseHeight(s.x, s.z))); if (!(s.y > 7)) { s.y = base.get(s)!; s.fixed = false; } }
    for (const r of this.roads) if (!r.elev) { const n = r.s.length, src = r.s.map((s) => s.y); r.s.forEach((s, i) => { let a = 0, c = 0; for (let k = -16; k <= 16; k++) { const j = r.closed ? (i + k + n) % n : clamp(i + k, 0, n - 1); a += src[j]; c++; } s.y = a / c; }); }
    for (let it = 0; it < 520; it++) {
      for (const r of this.roads) { const n = r.s.length; for (let i = 0; i < n; i++) { const s = r.s[i]; if (s.fixed) continue;
        const a = r.closed ? r.s[(i - 1 + n) % n] : r.s[Math.max(0, i - 1)], b = r.closed ? r.s[(i + 1) % n] : r.s[Math.min(n - 1, i + 1)];
        s.y = lerp((a.y + b.y + s.y) / 3, base.get(s)!, 0.0011); } }
      if (it > 300) for (const r of this.roads) { const g = STEP * (r.id === 'pass' || r.id === 'touge' ? 0.11 : 0.085); for (let i = 1; i < r.s.length; i++) { const a = r.s[i - 1], b = r.s[i], d = b.y - a.y, o = Math.abs(d) - g; if (o > 0) { const q = Math.sign(d) * o * 0.5; if (!a.fixed) a.y += q; if (!b.fixed) b.y -= q; } } }
      for (const [a, b] of links) { const y = a.fixed ? a.y : b.fixed ? b.y : (a.y + b.y) / 2; if (!a.fixed) a.y = y; if (!b.fixed) b.y = y; }
    }
    for (const r of this.roads) for (const s of r.s) s.bridge = r.elev ? s.y > 8 : s.y - baseHeight(s.x, s.z) > 3.2 && baseHeight(s.x, s.z) < 1;
    this.links = links;
    const RAIL: Record<string, number> = { pass: 1.2, touge: 1.1, iron: 1.4, coast: 1.4, raceway: 7, wangan: -0.6, ramp1: -0.6, ramp2: -0.6 };
    for (const r of this.roads) for (const s of r.s) {
      const rl = r.elev ? (s.bridge ? -0.6 : 0) : s.bridge ? -0.6 : RAIL[r.id] ?? 0; if (!rl) continue;
      const clash = this.near(s.x, s.z, 30).some((q) => { const R = this.roads[q.r]; if (q.r === s.r || Math.abs(q.y - s.y) > 3.4) return false; if (rl > 5 && R.kind !== 'lane') return false; return Math.hypot(q.x - s.x, q.z - s.z) < s.w / 2 + q.w / 2 + 5; });
      if (!clash) s.rail = s.w / 2 + rl;
    }
  }
  links: [Samp, Samp][] = [];
  private key(x: number, z: number) { return Math.floor((x + 4000) / 32) * 512 + Math.floor((z + 4000) / 32); }
  near(x: number, z: number, rad: number): Samp[] {
    const o: Samp[] = [], a = Math.floor((x - rad + 4000) / 32), b = Math.floor((x + rad + 4000) / 32), c = Math.floor((z - rad + 4000) / 32), d = Math.floor((z + rad + 4000) / 32);
    for (let i = a; i <= b; i++) for (let j = c; j <= d; j++) { const l = this.cells.get(i * 512 + j); if (l) for (const s of l) o.push(s); }
    return o;
  }
  spot(road: string, f: number) { const r = this.roads.find((q) => q.id === road)!; return r.s[clamp(Math.round(f * (r.s.length - 1)), 0, r.s.length - 1)]; }
  private makeSites() {
    for (const p of PLACES) {
      const s = this.spot(p.road, p.f), nx = -s.tz * p.side, nz = s.tx * p.side, R = p.k === 'barn' ? 15 : p.k === 'fuel' ? 19 : 25, o = s.w / 2 + (p.out ?? R + 5), x = s.x + nx * o, z = s.z + nz * o;
      this.sites.push({ ...p, x, z, y: p.k === 'barn' ? Math.max(3.6, baseHeight(x, z)) : s.y - 0.2, tx: p.k === 'barn' ? x - nx * 12 : s.x + nx * (s.w / 2 + 7), tz: p.k === 'barn' ? z - nz * 12 : s.z + nz * (s.w / 2 + 7), rot: Math.atan2(-nx, -nz), R });
    }
    for (const j of JUMPS) { const s = this.spot(j.road, j.f); this.ramps.push({ id: j.id, x: s.x, z: s.z, y: s.y, tx: s.tx * j.dir, tz: s.tz * j.dir }); }
  }
  private makeHeights() {
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const x = -HALF + i * CELL, z = -HALF + j * CELL; let h = baseHeight(x, z); for (const q of this.sites) { const d = Math.hypot(x - q.x, z - q.z); if (d < q.R + 46) h = lerp(h, q.y, 1 - smooth(q.R + 4, q.R + 46, d)); } let sw = 0, sy = 0, mw = 0, lo = 1e9;
      for (const s of this.near(x, z, 52)) {
        if (s.bridge) continue;
        const dx = x - s.x, dz = z - s.z, al = dx * s.tx + dz * s.tz; if (Math.abs(al) > STEP * 1.6) continue;
        const d = Math.hypot(dx, dz), e = s.w / 2; const w = 1 - smooth(e + 5, e + 40, d); if (w <= 0) continue;
        const w3 = w * w * w * w, nx = this.roads[s.r].s[s.i + 1], gr = nx ? (nx.y - s.y) / STEP : 0, yy = s.y + gr * al; sw += w3; sy += w3 * yy; mw = Math.max(mw, w); if (d < e + 11) lo = Math.min(lo, yy);
      }
      if (mw > 0) { h = lerp(h, sy / sw - 0.3, mw); if (lo < 1e8) h = Math.min(h, lo - 0.3); }
      this.h[j * N + i] = h;
    }
  }
  terrain(x: number, z: number) {
    const u = clamp((x + HALF) / CELL, 0, N - 1.001), v = clamp((z + HALF) / CELL, 0, N - 1.001), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, k = j * N + i, h = this.h;
    return a + b < 1 ? h[k] + (h[k + 1] - h[k]) * a + (h[k + N] - h[k]) * b : h[k + N + 1] + (h[k + N] - h[k + N + 1]) * (1 - a) + (h[k + 1] - h[k + N + 1]) * (1 - b);
  }
  /** Raised footpath blocks in the two big cities. */
  pad(x: number, z: number) {
    if (x > 1187 && x < 2020 && z > -2013 && z < -1180) return (x - 1187.6) % 120 < 104.8 && (z + 2012.4) % 120 < 104.8 && x > 1187.6 && z > -2012.4;
    if (x > 1307 && x < 1960 && z > 1157 && z < 2200) return (x - 1307.6) % 110 < 94.8 && (z - 1157.6) % 150 < 134.8 && x > 1307.6 && z > 1157.6;
    return x > 2338.5 && x < 2423 && z > 1097 && z < 2323;
  }
  private tmp: Ground = { y: 0, surf: 'grass', road: null, lat: 0, edge: false };
  /** Surface under a point. `y` picks between stacked roads (expressway over street). */
  ground(x: number, z: number, y: number, out: Ground = this.tmp): Ground {
    this.flat(x, z, y, out); for (const r of this.ramps) { const dx = x - r.x, dz = z - r.z; if (dx > 9 || dx < -9 || dz > 9 || dz < -9) continue; const al = dx * r.tx + dz * r.tz + RAMP.len / 2, la = dz * r.tx - dx * r.tz; if (al < 0 || al > RAMP.len || Math.abs(la) > RAMP.w / 2) continue; const yy = out.y + (RAMP.h * al) / RAMP.len; if (yy < y + 0.35) out.y = yy; }
    return out;
  }
  private flat(x: number, z: number, y: number, out: Ground): Ground {
    const th = this.terrain(x, z) + (this.pad(x, z) ? 0.42 : 0); let best = -1e9, bs: Samp | null = null, bl = 0, blend = 1;
    const ci = Math.floor((x + 4000) / 32), cj = Math.floor((z + 4000) / 32);
    for (let i = ci - 1; i <= ci + 1; i++) for (let j = cj - 1; j <= cj + 1; j++) {
      const l = this.cells.get(i * 512 + j); if (!l) continue;
      for (const s of l) {
        const dx = x - s.x, dz = z - s.z, al = dx * s.tx + dz * s.tz; if (al < -5.4 || al > 5.4) continue;
        const lat = dz * s.tx - dx * s.tz, e = s.w / 2, d = Math.abs(lat); if (d > e + 2.5) continue;
        const R = this.roads[s.r], n = R.s.length, q = al > 0 ? R.s[R.closed ? (s.i + 1) % n : Math.min(n - 1, s.i + 1)] : R.s[R.closed ? (s.i - 1 + n) % n : Math.max(0, s.i - 1)];
        const yy = lerp(s.y, q.y, Math.min(1, Math.abs(al) / STEP)); if (yy > y + 2.2) continue;
        const bl2 = s.bridge ? (d > e ? 0 : 1) : 1 - clamp((d - e) / 2.5); if (bl2 <= 0) continue;
        const sc = yy + (bl2 < 1 ? -0.4 : 0); if (sc > best + 0.02 || (sc > best - 0.35 && d < Math.abs(bl) && bl2 >= blend)) { best = Math.max(sc, best - 0.35); bs = s; bl = lat; blend = bl2; out.y = yy; }
      }
    }
    if (bs && (out.y > th - 1.5)) { out.road = bs; out.lat = bl; out.y = bs.bridge ? out.y : lerp(Math.min(th, out.y + 0.6), out.y, blend); out.surf = blend > 0.5 ? this.roads[bs.r].surf : this.natural(x, z, th); out.edge = bs.bridge && Math.abs(bl) > bs.w / 2 - 1.1; return out; }
    out.y = th; out.road = null; out.lat = 0; out.edge = false; out.surf = this.natural(x, z, th); return out;
  }
  natural(x: number, z: number, h: number): Surf {
    if (h < -0.3) return 'water';
    if (x > 1060 && x < 2060 && z < -1060 && z > -2140) return 'concrete'; if (x > 2060 && x < 2520 && z < -1060 && z > -2100) return 'concrete';
    if (x > 1250 && x < 2070 && z > 1100 && z < 2260) return 'concrete'; if (x > 2321 && x < 2440 && z > 1060 && z < 2360) return 'concrete';
    if (h < 2.6 || (x > 2200 && z > 1000 && z < 2420)) return 'sand'; const nn = (noise(x / 70, z / 70) - 0.5) * 190; if (x + nn < -960 && z + nn > 260) return 'dirt'; return 'grass';
  }
  private makeGraph() {
    for (const r of this.roads) for (const s of r.s) { this.idx.set(s, this.all.length); this.all.push(s); this.adj.push([]); }
    const add = (a: Samp, b: Samp, extra = 1) => { const i = this.idx.get(a)!, j = this.idx.get(b)!, d = Math.max(0.5, Math.hypot(a.x - b.x, a.z - b.z)) * extra; this.adj[i].push([j, d]); this.adj[j].push([i, d]); };
    for (const r of this.roads) { const c = r.kind === 'highway' || r.kind === 'express' ? 0.85 : r.kind === 'dirt' ? 1.6 : r.kind === 'track' || r.kind === 'arena' ? 2 : 1; for (let i = 1; i < r.s.length; i++) add(r.s[i - 1], r.s[i], c); if (r.closed) add(r.s[r.s.length - 1], r.s[0], c); }
    for (const [a, b] of this.links) { add(a, b, 1.2); }
    const seen: { x: number; z: number; a: number; b: number }[] = [];
    for (const [a, b] of [...this.links].sort((p, q) => Math.hypot(p[0].x - p[1].x, p[0].z - p[1].z) - Math.hypot(q[0].x - q[1].x, q[0].z - q[1].z))) {
      if (seen.some((q) => Math.hypot(q.x - a.x, q.z - a.z) < 26)) continue; seen.push({ x: a.x, z: a.z, a: a.r, b: b.r }); this.crossings.push({ x: (a.x + b.x) / 2, z: (a.z + b.z) / 2, y: Math.max(a.y, b.y), a, b });
    }
  }
  nearest(x: number, z: number, y = NaN, allow?: (r: Road) => boolean): Samp {
    for (const R of [30, 90, 300, 900, 9000]) { let b: Samp | null = null, bd = 1e12; for (const s of R > 1000 ? this.all : this.near(x, z, R)) { if (allow && !allow(this.roads[s.r])) continue; const d = (s.x - x) ** 2 + (s.z - z) ** 2 + (y === y ? ((s.y - y) * 6) ** 2 : s.bridge ? 900 : 0); if (d < bd) { bd = d; b = s; } } if (b && bd < R * R) return b; }
    return this.all[0];
  }
  path(a: Samp, b: Samp, allow?: (r: Road) => boolean): Samp[] {
    const n = this.all.length, D = new Float64Array(n).fill(Infinity), P = new Int32Array(n).fill(-1), st = this.idx.get(a)!, en = this.idx.get(b)!, heap: [number, number][] = [[0, st]]; D[st] = 0;
    while (heap.length) {
      const top = heap[0], last = heap.pop()!; if (heap.length) { heap[0] = last; let i = 0; for (;;) { let m = i; const l = 2 * i + 1, r = l + 1; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === i) break; [heap[i], heap[m]] = [heap[m], heap[i]]; i = m; } }
      const [d, u] = top; if (d > D[u]) continue; if (u === en) break;
      for (const [v, w] of this.adj[u]) { if (allow && !allow(this.roads[this.all[v].r])) continue; const q = d + w; if (q < D[v]) { D[v] = q; P[v] = u; heap.push([q, v]); let i = heap.length - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[i], heap[p]] = [heap[p], heap[i]]; i = p; } } }
    }
    const o: Samp[] = []; for (let u = en; u !== -1; u = P[u]) o.push(this.all[u]); return o.reverse();
  }
  /** Turn waypoints into a smooth drivable line along real roads. */
  route(way: [number, number][], closed: boolean, only?: string[], dirt = false): Route {
    const allow = only ? (r: Road) => only.includes(r.id) : (r: Road) => (dirt || r.kind !== 'dirt') && r.kind !== 'arena' && r.kind !== 'track';
    const el = !!only?.includes('wangan');
    const w = way.map(([x, z]) => this.nearest(x, z, el ? 19 : NaN, allow)); let p: Samp[] = [];
    for (let i = 0; i < w.length - (closed ? 0 : 1); i++) { const seg = this.path(w[i], w[(i + 1) % w.length], allow); p = p.concat(p.length ? seg.slice(1) : seg); }
    if (closed) p.pop(); for (let i = 1; i < p.length - 1; ) { if (p[i - 1] === p[i + 1]) { p.splice(i, 2); i = Math.max(1, i - 1); } else i++; } return this.lineOf(p, closed);
  }
  loop(id: string, start = 0, rev = false): Route { const r = this.roads.find((q) => q.id === id)!; let s = r.s.slice(); if (rev) s.reverse(); const n = s.length, o = Math.floor(start * n); if (r.closed) s = s.slice(o).concat(s.slice(0, o)); return this.lineOf(s, !!r.closed); }
  lineOf(p: Samp[], closed: boolean): Route {
    let q = p.map((s) => [s.x, s.y, s.z, s.w]); const n0 = q.length, kinds = p.map((s) => this.roads[s.r].kind);
    for (let it = 0; it < 3; it++) q = q.map((a, i) => { if (!closed && (i === 0 || i === n0 - 1)) return a; const b = q[(i - 1 + n0) % n0], c = q[(i + 1) % n0]; return a.map((v, k) => (k === 3 ? Math.min(a[3], b[3], c[3]) : (v * 2 + b[k] + c[k]) / 4)); });
    const cum = [0]; const nn = closed ? n0 : n0 - 1; for (let i = 0; i < nn; i++) cum.push(cum[i] + Math.hypot(q[(i + 1) % n0][0] - q[i][0], q[(i + 1) % n0][2] - q[i][2]));
    const len = cum[nn], m = Math.max(4, Math.round(len / 5)); const pts: Route['pts'] = []; let j = 0;
    for (let i = 0; i < (closed ? m : m + 1); i++) { const t = (i / m) * len; while (j < nn - 1 && cum[j + 1] < t) j++; const f = (t - cum[j]) / (cum[j + 1] - cum[j] || 1), a = q[j], b = q[(j + 1) % n0]; pts.push({ x: lerp(a[0], b[0], f), y: lerp(a[1], b[1], f), z: lerp(a[2], b[2], f), w: Math.min(a[3], b[3]), tx: 0, tz: 0, s: t, k: 0, kind: kinds[j] }); }
    const M = pts.length, at = (i: number) => pts[closed ? (i + M * 4) % M : clamp(i, 0, M - 1)];
    for (let i = 0; i < M; i++) { const a = at(i - 1), b = at(i + 1), l = Math.hypot(b.x - a.x, b.z - a.z) || 1; pts[i].tx = (b.x - a.x) / l; pts[i].tz = (b.z - a.z) / l; }
    for (let i = 0; i < M; i++) { const a = at(i - 2), b = at(i + 2); pts[i].k = Math.asin(clamp(a.tx * b.tz - a.tz * b.tx, -1, 1)) / 20; }
    return { pts, len, closed };
  }
}

// ------------------------------------------------------------------ solid things cars can hit
export interface Box { x: number; z: number; hx: number; hz: number; c: number; s: number; y0: number; y1: number }
export interface Post { x: number; z: number; r: number; y: number; soft?: boolean; down?: number; id?: number; kind?: number }
export class Solids {
  boxes: Box[] = []; cells = new Map<number, { b: Box[]; p: Post[] }>();
  private cell(i: number, j: number) { const k = i * 1024 + j; let c = this.cells.get(k); if (!c) this.cells.set(k, c = { b: [], p: [] }); return c; }
  addBox(x: number, z: number, hx: number, hz: number, rot: number, y0: number, y1: number) {
    const b: Box = { x, z, hx, hz, c: Math.cos(rot), s: Math.sin(rot), y0, y1 }, R = Math.hypot(hx, hz); this.boxes.push(b);
    for (let i = Math.floor((x - R + 4000) / 24); i <= Math.floor((x + R + 4000) / 24); i++) for (let j = Math.floor((z - R + 4000) / 24); j <= Math.floor((z + R + 4000) / 24); j++) this.cell(i, j).b.push(b);
  }
  addPost(p: Post) { this.cell(Math.floor((p.x + 4000) / 24), Math.floor((p.z + 4000) / 24)).p.push(p); }
  at(x: number, z: number) { return this.cells.get(Math.floor((x + 4000) / 24) * 1024 + Math.floor((z + 4000) / 24)); }
  /** Deepest push-out for a circle. */
  hit(x: number, z: number, r: number, y: number, out: { nx: number; nz: number; d: number; post: Post | null }) {
    out.d = 0; out.post = null;
    const ci = Math.floor((x + 4000) / 24), cj = Math.floor((z + 4000) / 24);
    for (let i = ci - 1; i <= ci + 1; i++) for (let j = cj - 1; j <= cj + 1; j++) {
      const c = this.cells.get(i * 1024 + j); if (!c) continue;
      for (const b of c.b) {
        if (y > b.y1 || y + 1 < b.y0) continue; const dx = x - b.x, dz = z - b.z, u = dx * b.c + dz * b.s, v = -dx * b.s + dz * b.c, cu = clamp(u, -b.hx, b.hx), cv = clamp(v, -b.hz, b.hz); let nu = u - cu, nv = v - cv, d = Math.hypot(nu, nv);
        if (d >= r) continue; let pen: number; if (d > 1e-4) { nu /= d; nv /= d; pen = r - d; } else { const pu = b.hx - Math.abs(u), pv = b.hz - Math.abs(v); if (pu < pv) { nu = Math.sign(u) || 1; nv = 0; pen = pu + r; } else { nu = 0; nv = Math.sign(v) || 1; pen = pv + r; } }
        if (pen > out.d) { out.d = pen; out.nx = nu * b.c - nv * b.s; out.nz = nu * b.s + nv * b.c; out.post = null; }
      }
      for (const p of c.p) { if (p.down || Math.abs(y - p.y) > 5) continue; const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz); if (d < r + p.r && r + p.r - d > out.d) { out.d = r + p.r - d; out.nx = dx / (d || 1); out.nz = dz / (d || 1); out.post = p; } }
    }
    return out.d > 0;
  }
}
export { rng, noise };
