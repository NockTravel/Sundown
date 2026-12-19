// What the open road is for: dealers, barn finds, jobs, fuel, jumps, speed cameras, drift zones and billboards.
import * as THREE from 'three';
import { buildCar, type CarModel } from './cars/model';
import { carById, stock, type Build } from './cars/specs';
import type { Game } from './game';
import { buildSites, type SiteMeshes } from './sites';
import { BOARDS, JUMPS, PLACES, RAMP, TRAPS, ZONES, type Site } from './places';
import { BOSSES, type Mission } from './story';
import { EVENTS, type Ev } from './events';
import { clamp, money } from './util';
export const BARNS = PLACES.filter((p) => p.k === 'barn').length, STARS = (TRAPS.length + JUMPS.length + ZONES.length) * 3;
/** Restoration, one job at a time. `worn` counts down from 4; the car looks and drives better after each. */
export const JOBS: [string, string, number][] = [['Strip and derust', 'Out with the mice. Every panel off, every bolt in a labelled jar.', 0.15], ['Rebuild the engine', 'Bores honed, seals replaced, first start in decades.', 0.4], ['Straighten the body', 'Panels beaten straight and laid down in primer.', 0.25], ['Paint and trim', 'Factory colour, new glass, badges back on.', 0.2]];
const star = (v: number, st: [number, number, number]) => (v >= st[2] ? 3 : v >= st[1] ? 2 : v >= st[0] ? 1 : 0);
export class Explore {
  private warm = new Set<string>(); mesh: SiteMeshes; near: Site | null = null; private zone = ''; private zs = 0; private zBest = 0; private zt = 0; private air: { id: string; x: number; z: number } | null = null; private last = new Map<string, number>(); private car: { id: string; m: CarModel } | null = null; private fuelT = 0; private t = 0; private px = 0; private pz = 0; zoneUi: { n: string; s: number; st: [number, number, number] } | null = null;
  constructor(private g: Game) { this.mesh = buildSites(g.world, g.save.boards); for (const i of g.save.boards) this.hideBoard(i); }
  private hideBoard(i: number) { const b = this.g.world.layout.boards[i]; if (!b) return; const c = this.g.world.layout.solids.at(b.x, b.z); for (const p of c?.p ?? []) if (p.kind === 2 && p.id === i) p.down = 1; }
  get sites() { return this.g.map.sites; } known(s: Site) { return s.k === 'dealer' || s.k === 'shop' || s.k === 'fuel' || this.g.save.seenPl.includes(s.id); }
  stars() { const s = this.g.save.stunts; let n = 0; for (const a of [...TRAPS, ...JUMPS, ...ZONES]) n += star(s[a.id] ?? 0, a.st); return n; }
  /** Wins that count toward hearing about a lost car. */
  wins(q: Site) { const s = this.g.save, l = q.legend!, ok = (e: Ev) => l.modes.includes(e.mode) || !!l.evs?.includes(e.id); let n = 0; for (const e of EVENTS) if (ok(e)) n += s.won[e.id] ?? 0; BOSSES.forEach((b, i) => { if (i < s.bosses && ok(b.ev)) n++; }); if (l.evs?.includes('d_cup')) n += s.won.d_cup ?? 0; return n; }
  found(q: Site) { return this.g.save.barns.includes(q.car!); }
  open4(q: Site) { return this.found(q) || this.wins(q) >= q.legend!.need; }
  lost() { return this.sites.filter((q) => q.k === 'barn'); }
  rumours() { return this.lost().filter((q) => this.open4(q) && !this.found(q)); }
  /** Where to start looking: a wide circle that holds the place but is not centred on it. */
  hunt(q: Site) { const a = q.id.length * 2.4 + q.x * 0.01; return { x: q.x + Math.cos(a) * 130, z: q.z + Math.sin(a) * 130, r: 230 }; }
  /** The restored lost car that calls this kind of race home. */
  home(e: Ev, b: Build) { return !b.worn && !!b.legend && this.lost().some((q) => q.car === b.car && (q.legend!.modes.includes(e.mode) || !!q.legend!.evs?.includes(e.id))); }
  /** The race that was just won may have shaken something loose. */
  heard(e: Ev) { for (const q of this.lost()) if (!this.found(q) && (q.legend!.modes.includes(e.mode) || q.legend!.evs?.includes(e.id)) && this.wins(q) === q.legend!.need) { this.g.ui.toast('LOST CAR RUMOUR', 'Search area marked on your map', 'good'); this.g.ui.radioSeq([['ines', `Someone at that race got talking. ${q.hint}`]]); } }
  barnBuild(id: string): Build { return { ...stock(id), worn: 4, finish: 2, tint: 0 }; }
  private at(q: Site) { const [a, b, c] = q.legend!.pose, k = Math.cos(q.rot), n = Math.sin(q.rot); return { x: q.x + k * a + n * c, y: (q.look === 'parking' ? q.y : this.g.map.terrain(q.x, q.z)) + b, z: q.z - n * a + k * c }; }
  private best(id: string, n: string, v: number, st: [number, number, number], txt: string) { const s = this.g.save, a = star(s.stunts[id] ?? 0, st), b = star(v, st), top = v > (s.stunts[id] ?? 0); if (top) s.stunts[id] = Math.round(v); let cash = 0; for (let i = a + 1; i <= b; i++) cash += [0, 600, 1400, 3000][i]; s.cash += cash; s.rep += Math.max(0, b - a) * 8; if (cash) this.g.audio.cash(); this.g.ui.toast(`${n}: ${txt}`, b ? `${'★'.repeat(b)}${'☆'.repeat(3 - b)}${cash ? `  ${money(cash)}` : top ? '  New best' : ''}` : `${'☆☆☆'}  First star at ${st[0].toLocaleString('en-AU')}`, b ? 'good' : ''); this.g.persist(); }
  board(i: number, yaw: number) { const s = this.g.save; this.mesh.knock(i, yaw); if (s.boards.includes(i)) return; s.boards.push(i); s.cash += 400; s.rep += 5; const n = s.boards.length; this.g.ui.toast(`VANE BILLBOARD ${n} of ${BOARDS}`, n === BOARDS ? 'All of them. $40,000 from a grateful city.' : '$400', 'good'); if (n === BOARDS) { s.cash += 40000; this.g.audio.cash(); } if (n === 1) this.g.say('ines', 'Was that one of Vane’s billboards? Do it again.'); this.g.persist(); }
  update(dt: number) {
    const g = this.g, v = g.player.v, s = g.save; this.t += dt; this.near = null; const roam = g.state === 'roam';
    for (const q of this.sites) { const d = Math.hypot(q.tx - v.x, q.tz - v.z); if (q.k === 'barn') { const at = this.at(q), here = Math.hypot(at.x - v.x, at.z - v.z), gone = this.found(q); if (here < 260 && !gone && this.car?.id !== q.car) { this.drop(); const m = buildCar(this.barnBuild(q.car!), { hi: g.view.q > 0, tex: 1024 }), p = q.legend!.pose; m.group.position.set(at.x, at.y, at.z); m.group.rotation.set(p[4], q.rot + p[3], p[5], 'YXZ'); m.u.uTail.value = 0; m.u.uHead.value = 0; m.hardGlow.value = 0; m.blob.visible = p[4] === 0; g.view.scene.add(m.group); this.car = { id: q.car!, m }; } if (this.car?.id === q.car && (here > 320 || gone)) this.drop(); if (here < 12.5 && Math.abs(v.y - at.y) < (q.look === 'parking' ? 3 : 10) && !gone) this.near = q; if (roam && here < 170 && !gone && this.open4(q) && !this.warm.has(q.id) && !g.police.on) { this.warm.add(q.id); g.ui.toast('YOU’RE CLOSE', 'Slow down and look around', 'good'); } }
      else if (d < 12.5 && q.k !== 'fuel') this.near = q; if (d < 130 && !s.seenPl.includes(q.id) && q.k !== 'barn') { s.seenPl.push(q.id); if (roam && !g.police.on) { s.rep += 2; g.ui.toast(q.n, 'New place on your map', ''); } }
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
  prompt() { const q = this.near; if (!q) return ''; return q.k === 'dealer' ? `Browse ${q.n}` : q.k === 'shop' ? `Pull into ${q.n}` : q.k === 'barn' ? 'Take a look' : q.n; }
  open() { const q = this.near; if (!q) return false; const g = this.g; if (q.k === 'dealer') { g.visitDealer(q); return true; } if (q.k === 'shop') { g.visitShop(q); return true; } g.ui.placeCard(q); return true; }
  /** Dell sends the truck: it goes home on a hook and waits in a bay. */
  claim(q: Site) { const g = this.g, s = g.save; if (s.cars.length >= 7 || !this.open4(q)) return false; s.barns.push(q.car!); s.cars.push(this.barnBuild(q.car!)); s.rep += 60; this.drop(); g.audio.cash(); g.persist(); const c = carById(q.car!); g.ui.toast(`LOST CAR ${s.barns.length} of ${BARNS}`, `’${c.year} ${c.make} ${c.model}. On its way to your garage`, 'good'); g.ui.radioSeq([['dell', s.barns.length === BARNS ? 'That’s all seven. I need to sit down.' : ['Is that what I think it is? I’m sending the truck. Touch nothing.', 'You found WHAT? Don’t let it rain on it. Truck’s leaving now.', 'I can smell the mice from here. Bay’s clear. We’ll do it properly.'][s.barns.length % 3]]]); return true; }
  restoreCost(b: Build) { return Math.round((4000 + carById(b.car).price * 0.11) / 100) * 100; }
  stepCost(b: Build) { return Math.round((this.restoreCost(b) * JOBS[4 - (b.worn ?? 0)][2]) / 50) * 50; }
  job(q: Site): Mission | null { const j = q.job!, to = this.sites.find((a) => a.id === j.to)!; if (j.kind === 'duel') { this.duel(q, to); return null; } return { id: 'job_' + q.id, n: j.n, after: '', kind: j.kind, d: { courier: `Take it to ${to.n}. Knocks cost you time.`, taxi: `Drive to ${to.n}. Keep it smooth: hits, jumps and hard slides upset your passenger.`, hot: `Lose the police, then get to ${to.n}.` }[j.kind], cash: j.pay, time: j.time, talk: j.say, win: [[j.say[0][0], j.done]], way: [[q.tx, q.tz], [to.tx, to.tz]], job: true }; }
  private duel(q: Site, to: Site) { const g = this.g, j = q.job!, t = Math.max(1, Math.min(5, 1 + Math.floor(Math.max(g.save.bosses, g.save.grade * 1.5) * 0.6))); g.enterEvent({ id: 'duel_' + q.id, n: j.n, mode: 'sprint', night: g.night, d: 'heartland', laps: 1, field: 2, cash: j.pay, rep: 45, tier: t, traffic: 4, blurb: '', route: (m) => m.route([[q.tx, q.tz], [to.tx, to.tz]], false, undefined, true), duel: { who: j.say[0][0], say: j.say, done: j.done } }); }
}
