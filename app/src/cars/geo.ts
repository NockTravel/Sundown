// Small geometry toolkit: coloured hard parts merged into one mesh per object.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
export type Pal = [string | number, number, number, number?]; // colour, roughness, metalness, glow
export const M: Record<string, Pal> = {
  black: ['#0c0d0f', 0.6, 0.1], gloss: ['#0a0b0d', 0.18, 0.2], rubber: ['#131416', 0.92, 0], tread: ['#0d0e0f', 1, 0], steel: ['#9aa0a5', 0.35, 1], dark: ['#26292c', 0.5, 0.7], chrome: ['#e4e8ea', 0.1, 1],
  carbon: ['#17191c', 0.28, 0.35], disc: ['#8d9195', 0.32, 1], red: ['#c01818', 0.35, 0.2], gold: ['#c99b3f', 0.3, 1], brass: ['#b98a42', 0.35, 1], lampW: ['#fff4dc', 0.2, 0, 3], lampA: ['#ffae2b', 0.3, 0, 1.2], blue: ['#2046ff', 0.3, 0, 1], redL: ['#ff2418', 0.3, 0, 1], burnt: ['#4d4038', 0.4, 0.9], grey: ['#5a5f64', 0.6, 0.2],
};
const c = new THREE.Color();
export class Parts {
  list: THREE.BufferGeometry[] = [];
  add(g: THREE.BufferGeometry, p: Pal, m?: THREE.Matrix4) {
    let q = g.index ? g : (() => { const n = g.attributes.position.count, i = new Uint32Array(n); for (let k = 0; k < n; k++) i[k] = k; g.setIndex(new THREE.BufferAttribute(i, 1)); return g; })();
    if (m) { q = q.clone().applyMatrix4(m); if (m.determinant() < 0) { const ix = q.index!; for (let i = 0; i < ix.count; i += 3) { const a = ix.getX(i); ix.setX(i, ix.getX(i + 1)); ix.setX(i + 1, a); } } }
    const n = q.attributes.position.count, col = new Float32Array(n * 3), mr = new Float32Array(n * 3); c.set(p[0]);
    for (let i = 0; i < n; i++) { col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; mr[i * 3] = p[1]; mr[i * 3 + 1] = p[2]; mr[i * 3 + 2] = p[3] ?? 0; }
    const o = new THREE.BufferGeometry(); o.setIndex(q.index); o.setAttribute('position', q.attributes.position); o.setAttribute('normal', q.attributes.normal); o.setAttribute('color', new THREE.BufferAttribute(col, 3)); o.setAttribute('aMR', new THREE.BufferAttribute(mr, 3)); this.list.push(o); return this;
  }
  at(g: THREE.BufferGeometry, p: Pal, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) { return this.add(g, p, new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(sx, sy, sz))); }
  box(p: Pal, x: number, y: number, z: number, w: number, h: number, d: number, rx = 0, ry = 0, rz = 0) { return this.at(new THREE.BoxGeometry(w, h, d), p, x, y, z, rx, ry, rz); }
  cyl(p: Pal, x: number, y: number, z: number, r: number, h: number, axis: 'x' | 'y' | 'z' = 'y', n = 14, r2 = r, open = false) { return this.at(new THREE.CylinderGeometry(r, r2, h, n, 1, open), p, x, y, z, axis === 'z' ? Math.PI / 2 : 0, 0, axis === 'x' ? Math.PI / 2 : 0); }
  tube(p: Pal, a: number[], b: number[], r: number, n = 8) { const A = new THREE.Vector3(...a as [number, number, number]), B = new THREE.Vector3(...b as [number, number, number]), d = B.clone().sub(A), l = d.length(); return this.add(new THREE.CylinderGeometry(r, r, l, n), p, new THREE.Matrix4().compose(A.add(B).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()), new THREE.Vector3(1, 1, 1))); }
  /** Flat polygon in (a,b) extruded along the third axis. plane 'zy' extrudes along x. */
  plate(p: Pal, pts: [number, number][], t: number, plane: 'zy' | 'xy' | 'xz', off: number) {
    const s = new THREE.Shape(pts.map(([a, b]) => new THREE.Vector2(a, b))), g = new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: false }); const m = new THREE.Matrix4();
    if (plane === 'zy') m.makeBasis(new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 1, 0), new THREE.Vector3(-1, 0, 0)).setPosition(off + t / 2, 0, 0);
    else if (plane === 'xy') m.setPosition(0, 0, off - t / 2); else m.makeBasis(new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, -1, 0)).setPosition(0, off + t / 2, 0);
    return this.add(g, p, m);
  }
  mirror(f: (q: Parts, s: number) => void) { f(this, 1); f(this, -1); return this; }
  geo() { const g = this.list.length ? mergeGeometries(this.list, false)! : new THREE.BufferGeometry(); return g; }
}
export const hardU = { uGlow: { value: 1 } };
export function hardMaterial(env = 1, glow: { value: number } = { value: 1 }) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, envMapIntensity: env });
  m.onBeforeCompile = (s) => {
    s.uniforms.uGlow = glow;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aMR; varying vec3 vMR;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvMR=aMR;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vMR; uniform float uGlow;').replace('#include <roughnessmap_fragment>', 'float roughnessFactor=vMR.x;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vMR.y;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=diffuseColor.rgb*vMR.z*uGlow;');
  };
  m.customProgramCacheKey = () => 'hard'; return m;
}
