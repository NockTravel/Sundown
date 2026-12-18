// A driver that follows a route: looks ahead, brakes for corners, picks a lane, avoids cars.
import type { Route } from './map';
import { G, type Input, type Vehicle } from './physics';
import { clamp, wrap } from './util';
export class Follower { // keeps track of where a car is along a route
  i = 0; s = 0; lap = 0; lat = 0; dist = 0; wrong = 0; constructor(public r: Route) {}
  reset(x: number, z: number) { let b = 1e12; this.r.pts.forEach((p, i) => { const d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < b) { b = d; this.i = i; } }); this.s = this.r.pts[this.i].s; this.lap = 0; }
  update(x: number, z: number) { const P = this.r.pts, n = P.length; let b = 1e12, bi = this.i; for (let k = -6; k <= 14; k++) { let j = this.i + k; if (this.r.closed) j = (j + n) % n; else if (j < 0 || j >= n) continue; const d = (P[j].x - x) ** 2 + (P[j].z - z) ** 2; if (d < b) { b = d; bi = j; } } if (this.r.closed) { if (bi < this.i - n / 2) this.lap++; else if (bi > this.i + n / 2) this.lap--; } this.i = bi; const p = P[bi], dx = x - p.x, dz = z - p.z; this.lat = dz * p.tx - dx * p.tz; this.s = p.s + dx * p.tx + dz * p.tz; this.dist = this.lap * this.r.len + this.s; return Math.sqrt(b); }
  ahead(d: number) { const P = this.r.pts, n = P.length, k = Math.round(d / 5); return P[this.r.closed ? (this.i + k + n) % n : clamp(this.i + k, 0, n - 1)]; }
}
export class Driver {
  f: Follower; lane = 0; skill = 1; aggr = 0.5; inp: Input = { steer: 0, gas: 0, brake: 0, hand: false, nitro: false }; stuck = 0; rev = 0; lt = 0; target = 999; useNos = true; wantLane: number | null = null;
  constructor(public v: Vehicle, r: Route, public seed = Math.random()) { this.f = new Follower(r); }
  think(dt: number, cars: Vehicle[], stop = Infinity): Input {
    const v = this.v, f = this.f, i = this.inp, off = f.update(v.x, v.z), sp = Math.max(0, v.vf); const surf = v.surf === 'asphalt' || v.surf === 'concrete' ? v.s.grip : v.s.dirt, mu = 1.14 * surf * v.grip * (0.8 + 0.16 * this.skill);
    const la = 7 + sp * 0.42, p = f.ahead(la), k = f.ahead(la * 1.5).k; const hw = Math.max(1, p.w / 2 - 2.2); this.lt -= dt; if (this.lt <= 0) { this.lt = 1.2 + this.seed * 2; const want = clamp(k * 900, -1, 1) * 0.55 * hw; this.lane = clamp(want + (this.seed - 0.5) * hw * 0.9, -hw, hw); for (const c of cars) { if (c === v) continue; const dx = c.x - v.x, dz = c.z - v.z, fw = dx * Math.sin(v.yaw) + dz * Math.cos(v.yaw), sd = dx * p.tz * -1 + dz * p.tx; if (fw > 2 && fw < 12 + sp * 0.7 && Math.abs(sd) < 2.6 && c.vf < sp + 2) { const cl = f.lat + sd; this.lane = clamp(cl > 0 ? cl - 3.4 : cl + 3.4, -hw, hw); this.lt = 0.9; } } } const ln = this.wantLane ?? this.lane;
    const tx = p.x - p.tz * ln, tz = p.z + p.tx * ln, err = wrap(Math.atan2(tx - v.x, tz - v.z) - v.yaw); i.steer = clamp(err * 2.6 - v.w * 0.10 + clamp(v.beta, -0.4, 0.4) * 0.5, -1, 1);
    // speed for the corners ahead
    let vm = this.target; const bk = 0.78 * mu * G * Math.min(1.2, v.s.brake); for (let d = 0; d < 16 + sp * sp / (1.5 * bk); d += 10) { const q = f.ahead(d), c = Math.max(Math.abs(q.k), 1e-4) , dfm = 1 + (v.s.df * 1.56 * sp * sp) / (v.s.mass * G), vc = Math.sqrt((mu * G * dfm * 0.97) / c), al = Math.sqrt(vc * vc + 2 * bk * 0.8 * d); if (al < vm) vm = al; } if (stop < Infinity) vm = Math.min(vm, Math.sqrt(Math.max(0, 2 * 6 * stop)));
    if (off > hwOff(p.w)) vm = Math.min(vm, 24); const e = vm - sp; i.gas = clamp(e > 0.4 ? 0.35 + e * 0.35 : 0); i.brake = e < -1.2 ? clamp(-e * 0.3) : 0; if (Math.abs(v.beta) > 0.3) i.gas *= 0.65; i.hand = false; i.nitro = this.useNos && Math.abs(k) < 0.0035 && e > 14 && v.nos > 0.25 && this.seed * 0.5 + this.aggr > 0.5;
    if (sp < 2 && this.target > 3 && stop > 6) this.stuck += dt; else this.stuck = Math.max(0, this.stuck - dt * 2); if (this.stuck > 1.6) { this.rev = 1.1; this.stuck = 0; } if (this.rev > 0) { this.rev -= dt; i.gas = 0; i.brake = 1; i.steer = -i.steer; } return i;
  }
}
const hwOff = (w: number) => w / 2 + 3;
