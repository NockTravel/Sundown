import './fonts.css';
import { Driver } from './ai';
import { Game } from './game';
import { BOSSES, CUP, MISSIONS } from './story';
const boot = document.getElementById('boot')!;
const raf = () => new Promise((r) => requestAnimationFrame(r));
(async () => {
  await raf(); await raf(); try { await Promise.race([document.fonts.load('800 40px "Saira Variable"'), new Promise((r) => setTimeout(r, 2500))]); } catch { /* fall back to system fonts */ }
  try { const g = new Game(document.getElementById('c') as HTMLCanvasElement); Object.assign(window, { __sd: g, __bosses: BOSSES, __cup: CUP, __missions: MISSIONS, __Driver: Driver }); g.menu(); await raf(); boot.className = 'off'; setTimeout(() => boot.remove(), 900); const loop = (t: number) => { if (!(window as any).__still) g.frame(t); requestAnimationFrame(loop); }; requestAnimationFrame(loop); }
  catch (e) { console.error(e); boot.innerHTML = '<p>Sundown needs WebGL 2. Try a current version of Chrome, Safari, Edge or Firefox.</p>'; }
})();
