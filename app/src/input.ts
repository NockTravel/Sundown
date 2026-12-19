// Keyboard, gamepad and thumbs. On a phone the left thumb only steers and the right thumb has the pedals; one-stick driving is still there in Settings.
import type { Input } from './physics';
import { clamp, damp } from './util';
export class Controls {
  keys = new Set<string>(); out: Input & { use: boolean } = { steer: 0, gas: 0, brake: 0, hand: false, nitro: false, use: false }; touch = false; private t = { steer: 0, gas: 0, brake: 0, hand: false, nitro: false, up: false, down: false, use: false }; private ks = 0; private pulse: Record<string, boolean> = {}; on: (k: string) => void = () => {}; pad = false; private prev: boolean[] = []; private root: HTMLElement | null = null; tilt = false; private tiltV = 0;
  constructor() {
    addEventListener('keydown', (e) => { if ((e.target as HTMLElement)?.tagName === 'INPUT') return; const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; if ([' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(k)) e.preventDefault(); if (!e.repeat) { this.pulse[k] = true; this.on(k); } this.keys.add(k); });
    addEventListener('keyup', (e) => this.keys.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key)); addEventListener('blur', () => this.keys.clear()); this.touch = matchMedia('(pointer:coarse)').matches; addEventListener('touchstart', () => { if (!this.touch) { this.touch = true; document.body.classList.add('touch'); } }, { passive: true }); if (this.touch) document.body.classList.add('touch');
    addEventListener('deviceorientation', (e) => { if (!this.tilt) return; const a = (screen.orientation?.angle ?? 0) as number, g = a === 90 ? e.beta : a === 270 || a === -90 ? -(e.beta ?? 0) : e.gamma; this.tiltV = clamp(-(g ?? 0) / 26, -1, 1); });
  }
  /** 0: steer left, pedals right. 1: the same with the throttle held for you. 2: everything on one stick. */
  mode = 0; help = 1; guide: () => number = () => 0;
  setMode(m: number) { this.mode = m; document.body.classList.remove('c0', 'c1', 'c2'); document.body.classList.add('c' + m); this.release(); }
  mount(root: HTMLElement) {
    this.root = root; const pad = root.querySelector('.t-steer') as HTMLElement, knob = pad.querySelector('i') as HTMLElement; let id = -1, x0 = 0, y0 = 0;
    const btns = [...root.querySelectorAll<HTMLElement>('[data-t]')], T = this.t as any;
    // Each finger owns the button it is on and keeps it while it wanders, until it reaches another one. Nobody looks at their thumbs.
    interface Finger { k: string; go: boolean } const fingers = new Map<number, Finger>(); let lifted = -1e9;
    const near = (x: number, y: number, k: number) => { let b = '', d = k; for (const q of btns) { const r = q.getBoundingClientRect(); if (!r.width) continue; const e = Math.hypot(x - r.left - r.width / 2, y - r.top - r.height / 2) / (r.width / 2); if (e < d) { d = e; b = q.dataset.t!; } } return b; };
    const press = () => { const on = new Set<string>(); for (const f of fingers.values()) { on.add(f.k); if (f.go) on.add('gas'); } if (on.has('brake')) on.delete('gas'); for (const b of btns) { const k = b.dataset.t!, v = on.has(k); if (v !== b.classList.contains('on')) { b.classList.toggle('on', v); if (v) { if (k === 'up' || k === 'down' || k === 'use') this.pulse['t' + k] = true; if (k !== 'gas') navigator.vibrate?.(8); } } if (k === 'gas') this.pedal = v; else if (k === 'brake') this.stop = v; else T[k] = v; } };
    // Rolling the thumb from Gas to Drift, NOS, Shift or Fire keeps the throttle down. Going there from the brake, or from nothing, does not.
    const onto = (f: Finger, k: string) => { if (!k || k === f.k) return; f.go = k !== 'gas' && k !== 'brake' && (f.go || f.k === 'gas' || (!f.k && performance.now() - lifted < 450)); f.k = k; };
    const look = () => { pad.classList.toggle('go', this.t.gas > 0); pad.classList.toggle('stop', this.t.brake > 0); };
    const stick = (x: number, y: number) => {
      const one = this.mode === 2, R = one ? 54 : 62; let dx = (x - x0) / R, dy = one ? (y - y0) / R : 0; if (Math.abs(dx) > 1) { x0 = x - Math.sign(dx) * R; dx = Math.sign(dx); } if (Math.abs(dy) > 1) { y0 = y - Math.sign(dy) * R; dy = Math.sign(dy); } pad.style.left = `${x0}px`; pad.style.top = `${y0}px`;
      const dz = Math.max(0, Math.abs(dx) - 0.05) / 0.95; this.t.steer = -Math.sign(dx) * Math.pow(dz, 1.35);
      if (one) { const up = -dy; if (up > 0.14) this.going = true; else if (up < 0.02) this.going = false; this.t.gas = this.going ? Math.max(0.55, Math.min(1, 0.4 + up * 1.5)) : 0; this.t.brake = dy > 0.24 ? Math.min(1, 0.35 + (dy - 0.24) * 1.6) : 0; }
      knob.style.transform = `translate(${dx * R}px,${dy * R}px)`; look();
    };
    const let0 = () => { id = -1; this.held = this.going = false; this.t.steer = this.t.gas = this.t.brake = 0; knob.style.transform = ''; pad.classList.remove('live'); pad.style.left = pad.style.top = ''; look(); };
    // Wherever the thumb lands is straight ahead, so touching the screen never jerks the wheel.
    const grab = (e: PointerEvent) => { id = e.pointerId; x0 = e.clientX; y0 = e.clientY; if (this.mode === 2) { const r = pad.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2; if (Math.hypot(x0 - cx, y0 - cy) < r.width * 0.56) { x0 = cx; y0 = cy; } } this.held = true; pad.classList.add('live'); stick(e.clientX, e.clientY); };
    const down = (e: PointerEvent) => { e.preventDefault(); const x = e.clientX, y = e.clientY, hit = near(x, y, 1.15); if (hit || x > innerWidth * (this.mode === 2 ? 0.56 : 0.5)) { const f: Finger = { k: '', go: false }; fingers.set(e.pointerId, f); onto(f, hit || near(x, y, 1.9)); press(); } else if (id < 0) grab(e); };
    const zone = root.querySelector('.t-zone') as HTMLElement; zone.addEventListener('pointerdown', down);
    zone.addEventListener('pointermove', (e) => { if (e.pointerType === 'touch' && e.pointerId !== id && !fingers.has(e.pointerId)) down(e); }); // a finger that was already down when the screen changed
    addEventListener('pointermove', (e) => { if (e.pointerId === id) stick(e.clientX, e.clientY); else { const f = fingers.get(e.pointerId); if (f) { onto(f, near(e.clientX, e.clientY, 1.12)); press(); } } });
    const drop = (e: PointerEvent) => { if (e.pointerId === id) let0(); const f = fingers.get(e.pointerId); if (f) { if (f.k === 'gas' || f.go) lifted = performance.now(); fingers.delete(e.pointerId); press(); } }; addEventListener('pointerup', drop); addEventListener('pointercancel', drop);
    this.release = () => { fingers.clear(); lifted = -1e9; press(); let0(); this.ts = this.tg = 0; }; addEventListener('blur', () => this.release()); for (const t of ['touchstart', 'touchmove']) root.addEventListener(t, (e) => { if (e.cancelable && !(e.target as HTMLElement).closest('[data-a]')) e.preventDefault(); }, { passive: false }); document.addEventListener('contextmenu', (e) => { if (this.touch) e.preventDefault(); });
  }
  private going = false; private pedal = false; private stop = false; private ts = 0; private tg = 0;
  private held = false; release: () => void = () => {};
  private take(k: string) { const v = !!this.pulse[k]; this.pulse[k] = false; return v; }
  read(dt: number, speed: number): Input & { use: boolean } {
    const K = this.keys, o = this.out; let st = (K.has('ArrowLeft') || K.has('a') ? 1 : 0) - (K.has('ArrowRight') || K.has('d') ? 1 : 0); this.ks = Math.abs(st) < 0.1 ? damp(this.ks, 0, 13, dt) : damp(this.ks, st, Math.sign(st) !== Math.sign(this.ks) ? 14 : 7.5 - Math.min(3, speed * 0.04), dt); o.steer = this.ks; o.gas = K.has('ArrowUp') || K.has('w') ? 1 : 0; o.brake = K.has('ArrowDown') || K.has('s') ? 1 : 0; o.hand = K.has(' '); o.nitro = K.has('Shift') || K.has('n'); o.up = this.take('e') || this.take('tup'); o.down = this.take('q') || this.take('tdown'); o.use = this.take('f') || this.take('tuse');
    if (this.touch && this.root) {
      const t = this.t, want = this.held ? t.steer : this.tilt ? this.tiltV : 0, fast = clamp((speed - 15) / 45);
      // The wheel follows the thumb a touch slower the faster you go, and always comes back quicker than it went out.
      this.ts = damp(this.ts, want, Math.abs(want) < Math.abs(this.ts) || want * this.ts < 0 ? 20 : 17 - 7 * fast, dt);
      const tin = this.held || this.tilt || Math.abs(this.ts) > 0.01; if (tin) o.steer = this.ts * (1 - 0.12 * fast);
      const brake = this.mode === 2 ? t.brake : this.stop ? 1 - 0.35 * Math.abs(this.ts) : 0, gas = this.mode === 1 ? +!brake : this.mode === 2 ? t.gas : +this.pedal;
      this.tg = gas > this.tg ? damp(this.tg, gas, 14, dt) : gas; if (gas) o.gas = Math.max(o.gas, this.tg > 0.97 ? 1 : this.tg); if (brake) { o.brake = Math.max(o.brake, brake); o.gas = 0; }
      if (t.hand) o.hand = true; if (t.nitro) o.nitro = true;
      if (this.help && !o.hand && Math.abs(o.steer) < 0.3) o.steer = clamp(o.steer + clamp(this.guide(), -1, 1) * [0, 0.16, 0.34][this.help] * (1 - Math.abs(o.steer) / 0.3), -1, 1); // settles the car along the road while the thumb is near the middle
    }
    const p = navigator.getGamepads?.()[0]; this.pad = !!p; if (p) { const ax = p.axes[0] ?? 0, dz = Math.abs(ax) < 0.1 ? 0 : ax; if (dz) o.steer = -Math.sign(dz) * Math.pow((Math.abs(dz) - 0.1) / 0.9, 1.5); o.gas = Math.max(o.gas, p.buttons[7]?.value ?? 0); o.brake = Math.max(o.brake, p.buttons[6]?.value ?? 0); o.hand ||= !!p.buttons[0]?.pressed; o.nitro ||= !!p.buttons[1]?.pressed; const e = (i: number) => !!p.buttons[i]?.pressed && !this.prev[i]; o.up ||= e(5); o.down ||= e(4); o.use ||= e(2); if (e(9)) this.on('Escape'); if (e(3)) this.on('c'); if (e(8)) this.on('m'); this.prev = p.buttons.map((b) => b.pressed); } return o;
  }
  flush() { this.pulse = {}; this.release(); }
}
