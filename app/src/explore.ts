// What the open road is for: dealers, barn finds, jobs, fuel, jumps, speed cameras, drift zones and billboards.
import * as THREE from 'three';
import { buildCar, type CarModel } from './cars/model';
import { carById, stock, type Build } from './cars/specs';
import type { Game } from './game';
import { buildSites, type SiteMeshes } from './sites';
import { BOARDS, JUMPS, PLACES, RAMP, TRAPS, ZONES, type Site } from './places';
import type { Mission } from './story';
import { clamp, money } from './util';
export const BARNS = PLACES.filter((p) => p.k === 'barn').length, STARS = (TRAPS.length + JUMPS.length + ZONES.length) * 3;
const star = (v: number, st: [number, number, number]) => (v >= st[2] ? 3 : v >= st[1] ? 2 : v >= st[0] ? 1 : 0);
export class Explore {
  mesh: SiteMeshes; near: Site | null = null; private zone = ''; private zs = 0; private zBest = 0; private zt = 0; private air: { id: string; x: number; z: number } | null = null; private last = new Map<string, number>(); private car: { id: string; m: CarModel } | null = null; private fuelT = 0; private t = 0; private px = 0; private pz = 0; zoneUi: { n: string; s: number; st: [number, number, number] } | null = null;
  constructor(private g: Game) { this.mesh = buildSites(g.world, g.save.boards); for (const i of g.save.boards) this.hideBoard(i); }
  private hideBoard(i: number) { const b = this.g.world.layout.boards[i]; if (!b) return; const c = this.g.world.layout.solids.at(b.x, b.z); for (const p of c?.p ?? []) if (p.kind === 2 && p.id === i) p.down = 1; }
  get sites() { return this.g.map.sites; } known(s: Site) { return s.k === 'dealer' || s.k === 'fuel' || this.g.save.seenPl.includes(s.id); }
  stars() { const s = this.g.save.stunts; let n = 0; for (const a of [...TRAPS, ...JUMPS, ...ZONES]) n += star(s[a.id] ?? 0, a.st); return n; }
  /** Barns whose rumour has reached you. One to start, then one more every couple of Ledger names or twelve stars. */
  rumours() { const s = this.g.save, n = 2 + Math.floor(s.bosses / 2) + Math.floor(this.stars() / 12) + Math.floor(s.boards.length / 10); return this.sites.filter((q) => q.k === 'barn').filter((q, i) => i < n || s.barns.includes(q.car!)); }
  barnBuild(id: string): Build { return { ...stock(id), worn: 1, finish: 2, wheels: carById(id).cls === 'muscle' ? 1 : 0, tint: 0 }; }
  private best(id: string, n: string, v: number, st: [number, number, number], txt: string) { const s = this.g.save, a = star(s.stunts[id] ?? 0, st), b = star(v, st), top = v > (s.stunts[id] ?? 0); if (top) s.stunts[id] = Math.round(v); let cash = 0; for (let i = a + 1; i <= b; i++) cash += [0, 600, 1400, 3000][i]; s.cash += cash; s.rep += Math.max(0, b - a) * 8; if (cash) this.g.audio.cash(); this.g.ui.toast(`${n}: ${txt}`, b ? `${'★'.repeat(b)}${'☆'.repeat(3 - b)}${cash ? `  ${money(cash)}` : top ? '  New best' : ''}` : `${'☆☆☆'}  First star at ${st[0].toLocaleString('en-AU')}`, b ? 'good' : ''); this.g.persist(); }
  board(i: number, yaw: number) { const s = this.g.save; this.mesh.knock(i, yaw); if (s.boards.includes(i)) return; s.boards.push(i); s.cash += 400; s.rep += 5; const n = s.boards.length; this.g.ui.toast(`VANE BILLBOARD ${n} of ${BOARDS}`, n === BOARDS ? 'All of them. $40,000 from a grateful city.' : '$400', 'good'); if (n === BOARDS) { s.cash += 40000; this.g.audio.cash(); } if (n === 1) this.g.say('ines', 'Was that one of Vane’s billboards? Do it again.'); this.g.persist(); }
  update(dt: number) {
    const g = this.g, v = g.player.v, s = g.save; this.t += dt; this.near = null; const roam = g.state === 'roam';
    for (const q of this.sites) { const d = Math.hypot(q.tx - v.x, q.tz - v.z); if (q.k === 'barn') { const here = Math.hypot(q.x - v.x, q.z - v.z), gone = s.barns.includes(q.car!); if (here < 240 && !gone && this.car?.id !== q.car) { this.drop(); const m = buildCar(this.barnBuild(q.car!), { hi: g.view.q > 0, tex: 1024 }); m.group.position.set(q.x, g.map.terrain(q.x, q.z) + 0.08, q.z); m.group.rotation.y = q.rot; m.u.uTail.value = 0; m.hardGlow.value = 0; g.view.scene.add(m.group); this.car = { id: q.car!, m }; } if (this.car?.id === q.car && (here > 300 || gone)) this.drop(); if (d < 12 && !gone) this.near = q; }
      else if (d < 12.5 && q.k !== 'fuel') this.near = q; if (d < 130 && !s.seenPl.includes(q.id) && (q.k !== 'barn' || d < 40)) { s.seenPl.push(q.id); if (roam && q.k !== 'barn' && !g.police.on) { s.rep += 2; g.ui.toast(q.n, 'New place on your map', ''); } }
      if (q.k === 'fuel') { const a = v.x - q.x, b = v.z - q.z, c = Math.cos(q.rot), n = Math.sin(q.rot), lx = a * c - b * n, lz = a * n + b * c; if (Math.abs(lx) < 12 && Math.abs(lz - 2) < 8 && v.speed < 16 && this.fuelT <= 0 && (v.nos < 0.9 || v.hp < v.maxHp || v.spiked)) { this.fuelT = 20; v.nos = 1; v.hp = v.maxHp; v.spiked = 0; s.fuels++; g.audio.ratchet(); g.ui.toast('PIT STOP', 'Repaired, fresh tyres, full bottle', 'good'); } } }
    this.fuelT -= dt;
    if (!roam) { this.zoneUi = null; this.zone = ''; this.px = v.x; this.pz = v.z; return; }
    // speed cameras
    for (const t of TRAPS) { const q = g.map.spot(t.road, t.f), a = (v.x - q.x) * q.tx + (v.z - q.z) * q.tz, b = (this.px - q.x) * q.tx + (this.pz - q.z) * q.tz, lat = Math.abs((v.z - q.z) * q.tx - (v.x - q.x) * q.tz); if (a * b <= 0 && Math.abs(a) < 12 && lat < q.w / 2 + 1 && Math.abs(v.y - q.y) < 4 && v.speed > 12 && this.t - (this.last.get(t.id) ?? -9) > 4) { this.last.set(t.id, this.t); g.view.fx.flash = 0.55; const k = v.speed * 3.6; this.best(t.id, t.n, k, t.st, `${Math.round(k)} km/h`); } }
    // jumps
    if (v.grounded) for (const r of g.map.ramps) { const al = (v.x - r.x) * r.tx + (v.z - r.z) * r.tz, la = (v.z - r.z) * r.tx - (v.x - r.x) * r.tz; if (al > 0 && al < RAMP.len && Math.abs(la) < RAMP.w && v.speed > 9 && v.vx * r.tx + v.vz * r.tz > 6 && v.y > r.y + 0.5) this.air = { id: r.id, x: r.x + r.tx * 5, z: r.z + r.tz * 5 }; }
    if (this.air) { const d = Math.hypot(v.x - this.air.x, v.z - this.air.z); if (v.grounded && d > 9 && v.air === 0) { const j = JUMPS.find((q) => q.id === this.air!.id)!; this.air = null; this.best(j.id, j.n, d, j.st, `${Math.round(d)} m`); } else if (d > 160) this.air = null; }
    // drift zones
    const rd = v.g.road, z = rd ? ZONES.find((q) => g.map.roads[rd.r].id === q.road && rd.i / g.map.roads[rd.r].s.length > q.a && rd.i / g.map.roads[rd.r].s.length < q.b) : undefined; if (z && !g.police.on) { if (this.zone !== z.id) { this.zone = z.id; this.zs = 0; } this.zt = 1.4; const b = Math.abs(v.beta); if (b > 0.17 && b < 1.5 && v.speed > 8 && v.grounded) this.zs += b * 57 * v.speed * dt * 0.5; this.zoneUi = { n: z.n, s: this.zs, st: z.st }; } else if (this.zone) { this.zt -= dt; if (this.zt <= 0 || g.police.on) { const q = ZONES.find((a) => a.id === this.zone)!; if (this.zs > 300) this.best(q.id, q.n, this.zs, q.st, Math.round(this.zs).toLocaleString('en-AU')); this.zone = ''; this.zoneUi = null; } }
    this.px = v.x; this.pz = v.z; void clamp; void this.zBest; void THREE;
  }
  drop() { if (this.car) { this.g.view.scene.remove(this.car.m.group); this.car.m.dispose(); this.car = null; } }
  prompt() { const q = this.near; if (!q) return ''; return q.k === 'dealer' ? `Browse ${q.n}` : q.k === 'barn' ? 'Look in the barn' : q.n; }
  open() { const q = this.near; if (!q) return false; const g = this.g; if (q.k === 'dealer') { g.visitDealer(q); return true; } g.ui.placeCard(q); return true; }
  /** Drive the wreck out of the barn. */
  claim(q: Site) { const g = this.g, s = g.save; if (s.cars.length >= 7) return false; const b = this.barnBuild(q.car!); s.barns.push(q.car!); s.cars.push(b); s.cur = s.cars.length - 1; s.rep += 60; this.drop(); g.setCar({ ...b }); g.player.place3(q.tx, q.tz, q.rot, 999); g.snapCam(); g.audio.cash(); g.persist(); const c = carById(b.car); g.ui.toast(`BARN FIND ${s.barns.length} of ${BARNS}`, `${c.year ? '’' + c.year + ' ' : ''}${c.make} ${c.model}`, 'good'); g.ui.radioSeq([['dell', s.barns.length === BARNS ? 'That’s all seven. I need to sit down.' : ['Is that what I think it is? Bring it home. Slowly.', 'You found WHAT? Don’t let it rain on it.', 'I can smell the mice from here. Bring it in, I’ll fix it.'][s.barns.length % 3]]]); return true; }
  restoreCost(b: Build) { return Math.round((4000 + carById(b.car).price * 0.11) / 100) * 100; }
  job(q: Site): Mission | null { const j = q.job!, to = this.sites.find((a) => a.id === j.to)!; if (j.kind === 'duel') { this.duel(q, to); return null; } return { id: 'job_' + q.id, n: j.n, after: '', kind: j.kind, d: { courier: `Take it to ${to.n}. Knocks cost you time.`, taxi: `Drive to ${to.n}. Keep it smooth: hits, jumps and hard slides upset your passenger.`, hot: `Lose the police, then get to ${to.n}.` }[j.kind], cash: j.pay, time: j.time, talk: j.say, win: [[j.say[0][0], j.done]], way: [[q.tx, q.tz], [to.tx, to.tz]], job: true }; }
  private duel(q: Site, to: Site) { const g = this.g, j = q.job!, t = Math.max(1, Math.min(5, 1 + Math.floor(Math.max(g.save.bosses, g.save.grade * 1.5) * 0.6))); g.enterEvent({ id: 'duel_' + q.id, n: j.n, mode: 'sprint', night: g.night, d: 'heartland', laps: 1, field: 2, cash: j.pay, rep: 45, tier: t, traffic: 4, blurb: '', route: (m) => m.route([[q.tx, q.tz], [to.tx, to.tz]], false, undefined, true), duel: { who: j.say[0][0], say: j.say, done: j.done } }); }
}
