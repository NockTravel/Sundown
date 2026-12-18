// Keyboard, gamepad and thumbs.
import type { Input } from './physics';
import { clamp, damp } from './util';
export class Controls {
  keys = new Set<string>(); out: Input & { use: boolean } = { steer: 0, gas: 0, brake: 0, hand: false, nitro: false, use: false }; touch = false; private t = { steer: 0, gas: 0, brake: 0, hand: false, nitro: false, up: false, down: false, use: false }; private ks = 0; private pulse: Record<string, boolean> = {}; on: (k: string) => void = () => {}; autoGas = true; pad = false; private prev: boolean[] = []; private root: HTMLElement | null = null; tilt = false; private tiltV = 0;
  constructor() {
    addEventListener('keydown', (e) => { if ((e.target as HTMLElement)?.tagName === 'INPUT') return; const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; if ([' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(k)) e.preventDefault(); if (!e.repeat) { this.pulse[k] = true; this.on(k); } this.keys.add(k); });
    addEventListener('keyup', (e) => this.keys.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key)); addEventListener('blur', () => this.keys.clear()); this.touch = matchMedia('(pointer:coarse)').matches; addEventListener('touchstart', () => { if (!this.touch) { this.touch = true; document.body.classList.add('touch'); } }, { passive: true }); if (this.touch) document.body.classList.add('touch');
    addEventListener('deviceorientation', (e) => { if (!this.tilt) return; const a = (screen.orientation?.angle ?? 0) as number, g = a === 90 ? e.beta : a === 270 || a === -90 ? -(e.beta ?? 0) : e.gamma; this.tiltV = clamp(-(g ?? 0) / 26, -1, 1); });
  }
  mount(root: HTMLElement) {
    // One stick under the left thumb: across steers, up goes, down brakes. A touch that lands on a button always belongs to the button.
    this.root = root; const pad = root.querySelector('.t-steer') as HTMLElement, knob = pad.querySelector('i') as HTMLElement, R = 54; let id = -1, x0 = 0, y0 = 0;
    const btns = [...root.querySelectorAll<HTMLElement>('[data-t]')], fingers = new Map<number, [number, number]>();
    const hits = (b: HTMLElement, x: number, y: number, k = 1.2) => { const r = b.getBoundingClientRect(); return r.width > 0 && Math.hypot(x - r.left - r.width / 2, y - r.top - r.height / 2) < (r.width / 2) * k; };
    const press = () => { for (const b of btns) { const k = b.dataset.t as keyof Controls['t']; let on = false; for (const [x, y] of fingers.values()) if (hits(b, x, y)) on = true; if (on !== !!this.t[k]) { (this.t as any)[k] = on; b.classList.toggle('on', on); if (on) { if (k === 'up' || k === 'down' || k === 'use') this.pulse['t' + k] = true; navigator.vibrate?.(8); } } } };
    const look = () => { pad.classList.toggle('go', this.t.gas > 0); pad.classList.toggle('stop', this.t.brake > 0); };
    const stick = (x: number, y: number) => {
      let dx = (x - x0) / R, dy = (y - y0) / R; if (Math.abs(dx) > 1) { x0 = x - Math.sign(dx) * R; dx = Math.sign(dx); } if (Math.abs(dy) > 1) { y0 = y - Math.sign(dy) * R; dy = Math.sign(dy); } pad.style.left = `${x0}px`; pad.style.top = `${y0}px`;
      const dz = Math.max(0, Math.abs(dx) - 0.06) / 0.94; this.t.steer = -Math.sign(dx) * Math.pow(dz, 1.25);
      // Once going, the throttle stays on until the thumb comes back to the middle, so sweeping across to steer never cuts it.
      const up = -dy; if (up > 0.14) this.going = true; else if (up < 0.02) this.going = false; this.t.gas = this.going ? Math.max(0.55, Math.min(1, 0.4 + up * 1.5)) : 0; this.t.brake = dy > 0.24 ? Math.min(1, 0.35 + (dy - 0.24) * 1.6) : 0;
      knob.style.transform = `translate(${dx * R}px,${dy * R}px)`; look();
    };
    const let0 = () => { id = -1; this.held = this.going = false; this.t.steer = this.t.gas = this.t.brake = 0; knob.style.transform = ''; pad.classList.remove('live'); pad.style.left = pad.style.top = ''; look(); };
    const grab = (e: PointerEvent) => { id = e.pointerId; x0 = e.clientX; y0 = e.clientY; const r = pad.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2; if (Math.hypot(x0 - cx, y0 - cy) < r.width * 0.56) { x0 = cx; y0 = cy; } this.held = true; // on the pad: use it where it is. Anywhere else: bring it to the thumb.
      pad.classList.add('live'); stick(e.clientX, e.clientY); };
    const down = (e: PointerEvent) => { e.preventDefault(); if (btns.some((b) => hits(b, e.clientX, e.clientY)) || e.clientX > innerWidth * 0.56) { fingers.set(e.pointerId, [e.clientX, e.clientY]); press(); } else if (id < 0) grab(e); };
    const zone = root.querySelector('.t-zone') as HTMLElement; zone.addEventListener('pointerdown', down);
    zone.addEventListener('pointermove', (e) => { if (e.pointerType === 'touch' && e.pointerId !== id && !fingers.has(e.pointerId)) down(e); }); // a finger that was already down when the screen changed
    addEventListener('pointermove', (e) => { if (e.pointerId === id) stick(e.clientX, e.clientY); else if (fingers.has(e.pointerId)) { fingers.set(e.pointerId, [e.clientX, e.clientY]); press(); } }); const drop = (e: PointerEvent) => { if (e.pointerId === id) let0(); if (fingers.delete(e.pointerId)) press(); }; addEventListener('pointerup', drop); addEventListener('pointercancel', drop);
    this.release = () => { fingers.clear(); press(); let0(); }; addEventListener('blur', () => this.release()); for (const t of ['touchstart', 'touchmove']) root.addEventListener(t, (e) => { if (e.cancelable && !(e.target as HTMLElement).closest('[data-a]')) e.preventDefault(); }, { passive: false }); document.addEventListener('contextmenu', (e) => { if (this.touch) e.preventDefault(); });
  }
  private going = false;
  private held = false; release: () => void = () => {};
  private take(k: string) { const v = !!this.pulse[k]; this.pulse[k] = false; return v; }
  read(dt: number, speed: number): Input & { use: boolean } {
    const K = this.keys, o = this.out; let st = (K.has('ArrowLeft') || K.has('a') ? 1 : 0) - (K.has('ArrowRight') || K.has('d') ? 1 : 0); this.ks = Math.abs(st) < 0.1 ? damp(this.ks, 0, 13, dt) : damp(this.ks, st, Math.sign(st) !== Math.sign(this.ks) ? 14 : 7.5 - Math.min(3, speed * 0.04), dt); o.steer = this.ks; o.gas = K.has('ArrowUp') || K.has('w') ? 1 : 0; o.brake = K.has('ArrowDown') || K.has('s') ? 1 : 0; o.hand = K.has(' '); o.nitro = K.has('Shift') || K.has('n'); o.up = this.take('e') || this.take('tup'); o.down = this.take('q') || this.take('tdown'); o.use = this.take('f') || this.take('tuse');
    if (this.touch && this.root) { const t = this.t; if (this.held) o.steer = t.steer; else if (this.tilt) o.steer = this.tiltV; o.gas = Math.max(o.gas, t.gas); if (t.brake) { o.brake = Math.max(o.brake, t.brake); } else if (this.autoGas) o.gas = 1; if (t.hand) o.hand = true; if (t.nitro) o.nitro = true; }
    const p = navigator.getGamepads?.()[0]; this.pad = !!p; if (p) { const ax = p.axes[0] ?? 0, dz = Math.abs(ax) < 0.1 ? 0 : ax; if (dz) o.steer = -Math.sign(dz) * Math.pow((Math.abs(dz) - 0.1) / 0.9, 1.5); o.gas = Math.max(o.gas, p.buttons[7]?.value ?? 0); o.brake = Math.max(o.brake, p.buttons[6]?.value ?? 0); o.hand ||= !!p.buttons[0]?.pressed; o.nitro ||= !!p.buttons[1]?.pressed; const e = (i: number) => !!p.buttons[i]?.pressed && !this.prev[i]; o.up ||= e(5); o.down ||= e(4); o.use ||= e(2); if (e(9)) this.on('Escape'); if (e(3)) this.on('c'); if (e(8)) this.on('m'); this.prev = p.buttons.map((b) => b.pressed); } return o;
  }
  flush() { this.pulse = {}; this.release(); }
}
