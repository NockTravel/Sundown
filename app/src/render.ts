// Renderer, sky, light for any hour, wet-road mirror, bloom and the final grade.
import * as THREE from 'three';
import { clamp, lerp, smooth } from './util';
export type Quality = 0 | 1 | 2;
const C = (h: string) => new THREE.Color(h);
// sun height, then colours
const KEYS = [ // t, zenith, horizon, sun, sunI, ambient sky, ambient ground, hemiI, fog density, exposure, city glow
  { t: 0, z: C('#070a1c'), h: C('#2a1f4a'), s: C('#8fa4ff'), i: 0.34, as: C('#4a4f95'), ag: C('#2c2036'), hi: 0.85, f: 0.00055, e: 1.12, n: 1 },
  { t: 0.22, z: C('#0b1030'), h: C('#4a2a56'), s: C('#8fa4ff'), i: 0.3, as: C('#4a4f95'), ag: C('#2c2036'), hi: 0.85, f: 0.00055, e: 1.12, n: 1 },
  { t: 0.275, z: C('#3a5488'), h: C('#ff9a62'), s: C('#ff9c5a'), i: 2.2, as: C('#8a8fc0'), ag: C('#6a4a42'), hi: 0.9, f: 0.0005, e: 1.0, n: 0.45 },
  { t: 0.36, z: C('#3d7fd0'), h: C('#cfe2ee'), s: C('#fff0d6'), i: 3.6, as: C('#a8c8ee'), ag: C('#8a7a64'), hi: 1.0, f: 0.00026, e: 0.86, n: 0 },
  { t: 0.62, z: C('#2f74cc'), h: C('#c3ddee'), s: C('#fff3de'), i: 3.8, as: C('#a8c8ee'), ag: C('#8a7a64'), hi: 1.0, f: 0.00024, e: 0.86, n: 0 },
  { t: 0.73, z: C('#3c5a9a'), h: C('#ffb070'), s: C('#ffa050'), i: 3.0, as: C('#9a98c8'), ag: C('#7a5240'), hi: 0.95, f: 0.0004, e: 0.96, n: 0.3 },
  { t: 0.785, z: C('#141a44'), h: C('#8a3a66'), s: C('#ff7a60'), i: 0.7, as: C('#5c5aa0'), ag: C('#3c2840'), hi: 0.9, f: 0.0005, e: 1.08, n: 0.95 },
  { t: 0.83, z: C('#070a1c'), h: C('#2a1f4a'), s: C('#8fa4ff'), i: 0.34, as: C('#4a4f95'), ag: C('#2c2036'), hi: 0.85, f: 0.00055, e: 1.12, n: 1 },
];
const SKYF = `varying vec3 vD; uniform vec3 uZ,uH,uS,uSun; uniform float uN,uT,uCl;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*n(p);p=p*2.1+7.;a*=.5;}return s;}
void main(){vec3 d=normalize(vD);float y=max(d.y,0.);vec3 c=mix(uH,uZ,pow(y,.42));float s=max(dot(d,uSun),0.);
c+=uS*(pow(s,900.)*(uN>.6?1.2:9.)+pow(s,24.)*.28*(1.-uN*.8)+pow(s,4.)*.1*(1.-uN*.7));
if(d.y>.02){vec2 p=d.xz/(d.y+.12)*1.15+uT*.004;float k=smoothstep(.5,.86,fb(p));float l=fb(p+uSun.xz*.12);vec3 cc=mix(uH*1.05+uS*.22,uZ*1.4+.04,l);c=mix(c,cc,k*smoothstep(.02,.2,d.y)*uCl);
vec2 q=d.xz/(d.y+.3)*150.;float st=step(.9975,h(floor(q)))*uN*(1.-k);c+=st*vec3(.8,.85,1.)*h(floor(q)+3.)*1.4*smoothstep(.05,.3,d.y);}
c+=uN*vec3(.30,.10,.26)*exp(-y*9.)*.55; gl_FragColor=vec4(c,1.);}`;
const quadV = `varying vec2 vU; void main(){vU=uv;gl_Position=vec4(position.xy,0.,1.);}`;

export class View {
  r: THREE.WebGLRenderer; scene = new THREE.Scene(); cam = new THREE.PerspectiveCamera(62, 1, 0.35, 7000); sun = new THREE.DirectionalLight(); hemi = new THREE.HemisphereLight();
  sky: THREE.Mesh; skyU: Record<string, { value: any }>; night = { value: 0 }; wet = { value: 0 }; time = { value: 0 }; q: Quality; tod = 0.5; private envTod = -1; private pm: THREE.PMREMGenerator; private envRT: THREE.WebGLRenderTarget | null = null;
  private rt!: THREE.WebGLRenderTarget; private mips: THREE.WebGLRenderTarget[] = []; private qs = new THREE.Scene(); private qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); private qm: THREE.Mesh; private mBright: THREE.ShaderMaterial; private mDown: THREE.ShaderMaterial; private mUp: THREE.ShaderMaterial; private mFinal: THREE.ShaderMaterial;
  mirror!: THREE.WebGLRenderTarget; mirrorM = { value: new THREE.Matrix4() }; mirrorT = { value: null as THREE.Texture | null }; mirrorOn = { value: 0 }; mirrorY = 0; private vc = new THREE.PerspectiveCamera(); fx = { speed: 0, nitro: 0, flash: 0, fade: 0, sat: 1 }; scale = 1; w = 1; h = 1; garage = false;
  constructor(canvas: HTMLCanvasElement, q: Quality) {
    this.q = q; this.r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false }); this.r.shadowMap.enabled = true; this.r.shadowMap.type = THREE.PCFShadowMap; this.r.info.autoReset = false;
    this.pm = new THREE.PMREMGenerator(this.r); this.skyU = { uZ: { value: C('#000') }, uH: { value: C('#000') }, uS: { value: C('#000') }, uSun: { value: new THREE.Vector3() }, uN: this.night, uT: this.time, uCl: { value: 0.8 } };
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), new THREE.ShaderMaterial({ uniforms: this.skyU, vertexShader: 'varying vec3 vD; void main(){vD=position; vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.); gl_Position=p.xyww;}', fragmentShader: SKYF, side: THREE.BackSide, depthWrite: false })); this.sky.frustumCulled = false; this.sky.renderOrder = -10; this.scene.add(this.sky);
    this.scene.fog = new THREE.FogExp2(0xffffff, 0.0003); this.sun.castShadow = true; const s = this.sun.shadow; s.mapSize.setScalar(q ? 2048 : 1024); const e = q ? 62 : 42; Object.assign(s.camera, { left: -e, right: e, top: e, bottom: -e, near: 1, far: 420 }); s.bias = -0.0004; s.normalBias = 0.05; this.scene.add(this.sun, this.sun.target, this.hemi); this.cam.layers.enable(1);
    const M = (f: string, u: Record<string, any>, blend = false) => new THREE.ShaderMaterial({ vertexShader: quadV, fragmentShader: 'varying vec2 vU;' + f, uniforms: u, depthTest: false, depthWrite: false, blending: blend ? THREE.AdditiveBlending : THREE.NoBlending, transparent: blend });
    this.mBright = M('uniform sampler2D t; uniform vec2 px; uniform float th; void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(i%2==0?-1.:1.,i<2?-1.:1.);vec3 s=min(texture2D(t,vU+o*px).rgb,vec3(14.));c+=s/(1.+dot(s,vec3(.3)));}c*=.25;c=c/(1.-min(dot(c,vec3(.3)),.95));float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(th,th+1.2,l),1.);}', { t: { value: null }, px: { value: new THREE.Vector2() }, th: { value: 0.9 } });
    this.mDown = M('uniform sampler2D t; uniform vec2 px; void main(){vec3 c=texture2D(t,vU).rgb*4.;c+=texture2D(t,vU+px).rgb+texture2D(t,vU-px).rgb+texture2D(t,vU+vec2(px.x,-px.y)).rgb+texture2D(t,vU+vec2(-px.x,px.y)).rgb;gl_FragColor=vec4(c/8.,1.);}', { t: { value: null }, px: { value: new THREE.Vector2() } });
    this.mUp = M('uniform sampler2D t; uniform vec2 px; uniform float k; void main(){vec3 c=vec3(0.);for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++){float w=(x==0?2.:1.)*(y==0?2.:1.);c+=w*texture2D(t,vU+vec2(x,y)*px).rgb;}gl_FragColor=vec4(c/16.*k,1.);}', { t: { value: null }, px: { value: new THREE.Vector2() }, k: { value: 0.9 } }, true);
    this.mFinal = M(`uniform sampler2D t,b; uniform float ex,sp,ni,fl,fa,N,tm,bl,sa,asp;
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){vec2 c=vU-vec2(.5,.46);float r=length(c*vec2(1.,.8));vec3 col;float am=(sp*.022+ni*.035)*smoothstep(.16,.75,r);
if(am>.0005){col=vec3(0.);for(int i=0;i<8;i++){float f=float(i)/7.;vec2 u=vU-c*am*f*2.;vec3 s=texture2D(t,u).rgb;col+=s;}col/=8.;}else col=texture2D(t,vU).rgb;
if(ni>.01){vec2 o=c*ni*.012;col.r=mix(col.r,texture2D(t,vU+o).r,.8);col.b=mix(col.b,texture2D(t,vU-o).b,.8);}
col+=texture2D(b,vU).rgb*bl;col*=ex;col=aces(col);float l=dot(col,vec3(.3,.59,.11));col=mix(vec3(l),col,(1.+.12*N)*sa);
vec3 sh=mix(vec3(1.0,.985,.95),vec3(.86,.94,1.14),N);col=mix(col*sh,col,smoothstep(0.,.6,l));col=mix(col,smoothstep(0.,1.,col),.28);
col*=1.-smoothstep(.45,1.05,r)*(.42+.18*N);col+=fl*vec3(1.);col*=1.-fa;col=pow(max(col,0.),vec3(1./2.2));
col+=(fract(sin(dot(gl_FragCoord.xy+tm,vec2(12.9,78.2)))*43758.5)-.5)*.018;gl_FragColor=vec4(col,1.);}`, { t: { value: null }, b: { value: null }, ex: { value: 1 }, sp: { value: 0 }, ni: { value: 0 }, fl: { value: 0 }, fa: { value: 0 }, N: this.night, tm: { value: 0 }, bl: { value: 0.1 }, sa: { value: 1 }, asp: { value: 1 } });
    this.qm = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mFinal); this.qm.frustumCulled = false; this.qs.add(this.qm); this.resize();
  }
  setQuality(q: Quality) { this.q = q; this.resize(); }
  resize() {
    const W = innerWidth, H = innerHeight, pr = Math.min(devicePixelRatio || 1, [1, 1.25, 1.75][this.q]) * this.scale; this.r.setPixelRatio(pr); this.r.setSize(W, H, false); this.w = Math.max(2, Math.floor(W * pr)); this.h = Math.max(2, Math.floor(H * pr)); this.cam.aspect = W / H; this.cam.updateProjectionMatrix();
    this.rt?.dispose(); this.mips.forEach((m) => m.dispose()); this.mirror?.dispose(); const o = { type: THREE.HalfFloatType, depthBuffer: false } as const; this.rt = new THREE.WebGLRenderTarget(this.w, this.h, { type: THREE.HalfFloatType, samples: this.q ? 4 : 0 }); this.mips = []; let a = this.w, b = this.h; for (let i = 0; i < 6; i++) { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); this.mips.push(new THREE.WebGLRenderTarget(a, b, o)); }
    const k = this.q === 2 ? 0.5 : 0.34; this.mirror = new THREE.WebGLRenderTarget(Math.floor(this.w * k), Math.floor(this.h * k), { type: THREE.HalfFloatType }); this.mirrorT.value = this.mirror.texture;
  }
  /** tod: 0 midnight, 0.5 noon. */
  setTime(tod: number, force = false) {
    this.tod = tod = ((tod % 1) + 1) % 1; let i = KEYS.length - 1; for (let k = 0; k < KEYS.length - 1; k++) if (tod >= KEYS[k].t && tod < KEYS[k + 1].t) i = k; const a = KEYS[i], b = KEYS[(i + 1) % KEYS.length], span = i === KEYS.length - 1 ? 1 - a.t : b.t - a.t, f = clamp((tod - a.t) / span), mix = (p: 'z' | 'h' | 's' | 'as' | 'ag') => a[p].clone().lerp(b[p], f), num = (p: 'i' | 'hi' | 'f' | 'e' | 'n') => lerp(a[p], b[p], f);
    const n = num('n'); this.night.value = n; const z = mix('z'), h = mix('h'), s = mix('s'); this.skyU.uZ.value.copy(z); this.skyU.uH.value.copy(h); this.skyU.uS.value.copy(s);
    const day = tod > 0.24 && tod < 0.79, ang = day ? ((tod - 0.24) / 0.55) * Math.PI : 1.1, el = day ? Math.max(0.09, Math.sin(ang) * 0.85) : 0.8, az = day ? lerp(-1.1, 1.9, (tod - 0.24) / 0.55) : 2.2; this.sunDir.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)).normalize(); this.skyU.uSun.value.copy(this.sunDir);
    this.sun.color.copy(s); this.sun.intensity = num('i') * (day ? smooth(0.24, 0.3, tod) * smooth(0.79, 0.76, tod) * 0.95 + 0.05 : 1); this.hemi.color.copy(mix('as')); this.hemi.groundColor.copy(mix('ag')); this.hemi.intensity = num('hi') * lerp(0.75, 0.95, n); const fg = this.scene.fog as THREE.FogExp2; fg.color.copy(h).lerp(z, 0.12).multiplyScalar(lerp(1, 0.75, n)); fg.density = num('f'); this.mFinal.uniforms.ex.value = num('e');
    if (force || Math.abs(this.envTod - tod) > 0.012) { this.envTod = tod; this.makeEnv(n, z, h, s); }
  }
  sunDir = new THREE.Vector3();
  private makeEnv(n: number, z: THREE.Color, h: THREE.Color, s: THREE.Color) {
    const sc = new THREE.Scene(), u = { ...this.skyU, uZ: { value: z }, uH: { value: h }, uS: { value: s.clone().multiplyScalar(0.5) }, uSun: { value: this.sunDir } }; sc.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 20), new THREE.ShaderMaterial({ uniforms: u, vertexShader: 'varying vec3 vD; void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: SKYF, side: THREE.BackSide })));
    const gr = new THREE.Mesh(new THREE.CircleGeometry(48, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: h.clone().multiplyScalar(0.35).lerp(new THREE.Color(0.12, 0.11, 0.1), 0.6) })); gr.position.y = -2; sc.add(gr);
    if (n > 0.3) { const cs = ['#ff3a8c', '#22d8ff', '#ffb04a', '#8a5cff', '#ffd9a0', '#ff5a3a']; for (let i = 0; i < 26; i++) { const a = (i / 26) * 6.283, w = 1.5 + (i * 7 % 5), m = new THREE.Mesh(new THREE.PlaneGeometry(w, 1 + (i * 3 % 4) * 1.2), new THREE.MeshBasicMaterial({ color: new THREE.Color(cs[i % 6]).multiplyScalar(n * (2.2 + (i % 3))), side: THREE.DoubleSide })); m.position.set(Math.sin(a) * 20, 1.5 + (i * 5 % 7), Math.cos(a) * 20); m.lookAt(0, 2, 0); sc.add(m); } for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 9), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffd6a0').multiplyScalar(5 * n), side: THREE.DoubleSide })); m.position.set((i - 1.5) * 9, 14, 0); m.rotation.x = Math.PI / 2; sc.add(m); } }
    const old = this.envRT; this.envRT = this.pm.fromScene(sc, 0.01, 0.1, 100); if (!this.garage) this.scene.environment = this.envRT.texture; old?.dispose(); sc.traverse((o) => { const m = o as THREE.Mesh; m.geometry?.dispose(); (m.material as THREE.Material)?.dispose?.(); });
  }
  get env() { return this.envRT!.texture; }
  envFrom(sc: THREE.Scene) { return this.pm.fromScene(sc, 0.015, 0.1, 100).texture; }
  private renderMirror() {
    const c = this.cam, y = this.mirrorY, v = this.vc, p = new THREE.Vector3().setFromMatrixPosition(c.matrixWorld); if (p.y < y + 0.1) { this.mirrorOn.value = 0; return; }
    const t = new THREE.Vector3(0, 0, -1).applyQuaternion(c.quaternion).add(p), up = new THREE.Vector3(0, 1, 0).applyQuaternion(c.quaternion); v.position.set(p.x, 2 * y - p.y, p.z); v.up.set(up.x, -up.y, up.z); v.lookAt(t.x, 2 * y - t.y, t.z); v.far = 900; v.near = c.near; v.updateMatrixWorld(); v.projectionMatrix.copy(c.projectionMatrix);
    this.mirrorM.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(v.projectionMatrix).multiply(v.matrixWorldInverse);
    const pl = new THREE.Plane(new THREE.Vector3(0, 1, 0), -(y - 0.15)).applyMatrix4(v.matrixWorldInverse), cp = new THREE.Vector4(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant), e = v.projectionMatrix.elements, q = new THREE.Vector4((Math.sign(cp.x) + e[8]) / e[0], (Math.sign(cp.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); cp.multiplyScalar(2 / cp.dot(q)); e[2] = cp.x; e[6] = cp.y; e[10] = cp.z + 1; e[14] = cp.w;
    v.projectionMatrixInverse.copy(v.projectionMatrix).invert(); this.mirrorT.value = null; this.mirrorOn.value = 0; this.r.setRenderTarget(this.mirror); this.r.clear(); this.r.render(this.scene, v); this.r.shadowMap.autoUpdate = false; this.mirrorT.value = this.mirror.texture; this.mirrorOn.value = 1;
  }
  private pass(m: THREE.ShaderMaterial, to: THREE.WebGLRenderTarget | null) { this.qm.material = m; this.r.setRenderTarget(to); this.r.render(this.qs, this.qc); }
  render(focus?: THREE.Vector3) {
    this.r.info.reset(); if (focus) { const g = this.sun.shadow.camera.right / (this.sun.shadow.mapSize.x / 2), x = Math.round(focus.x / g) * g, z = Math.round(focus.z / g) * g; this.sun.target.position.set(x, focus.y, z); this.sun.position.copy(this.sunDir).multiplyScalar(200).add(this.sun.target.position); this.sun.target.updateMatrixWorld(); }
    this.cam.updateMatrixWorld(); const wantMirror = this.q > 0 && this.wet.value > 0.05; this.r.autoClear = true; if (wantMirror) this.renderMirror(); else this.mirrorOn.value = 0;
    this.r.setRenderTarget(this.rt); this.r.clear(); this.r.render(this.scene, this.cam); this.r.shadowMap.autoUpdate = true; const n = this.mips.length - (this.q ? 0 : 1); this.r.autoClear = false;
    this.mBright.uniforms.t.value = this.rt.texture; this.mBright.uniforms.px.value.set(0.6 / this.w, 0.6 / this.h); this.mBright.uniforms.th.value = lerp(1.5, 0.8, this.night.value); this.pass(this.mBright, this.mips[0]);
    for (let i = 1; i < n; i++) { const s = this.mips[i - 1]; this.mDown.uniforms.t.value = s.texture; this.mDown.uniforms.px.value.set(1 / s.width, 1 / s.height); this.pass(this.mDown, this.mips[i]); }
    for (let i = n - 1; i > 0; i--) { const s = this.mips[i]; this.mUp.uniforms.t.value = s.texture; this.mUp.uniforms.px.value.set(1 / s.width, 1 / s.height); this.pass(this.mUp, this.mips[i - 1]); }
    const u = this.mFinal.uniforms; u.t.value = this.rt.texture; u.b.value = this.mips[0].texture; u.bl.value = lerp(0.12, 0.24, this.night.value); u.sp.value = this.fx.speed; u.ni.value = this.fx.nitro; u.fl.value = this.fx.flash; u.fa.value = this.fx.fade; u.sa.value = this.fx.sat; u.tm.value = (performance.now() % 1000); this.r.setRenderTarget(null); this.pass(this.mFinal, null); this.r.autoClear = true;
  }
}
