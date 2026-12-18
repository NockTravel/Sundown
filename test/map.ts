import { WorldMap, HALF, N } from '../app/src/map';
import { createCanvas } from './cv';
const t=Date.now(); const m=new WorldMap(); console.log('build ms',Date.now()-t,'samples',m.all.length,'km',(m.roads.reduce((a,r)=>a+r.len,0)/1000).toFixed(1),'links',m.links.length,'cross',m.crossings.length);
// connectivity
const seen=new Uint8Array(m.all.length);const q=[0];seen[0]=1;while(q.length){const u=q.pop()!;for(const[v]of m.adj[u])if(!seen[v]){seen[v]=1;q.push(v);}}
const bad=new Set<string>();m.all.forEach((s,i)=>{if(!seen[i])bad.add(m.roads[s.r].id)});console.log('unreachable',[...bad]);
for(const r of m.roads){let g=0;for(let i=1;i<r.s.length;i++)g=Math.max(g,Math.abs(r.s[i].y-r.s[i-1].y)/8);const ys=r.s.map(s=>s.y);if(g>.11||r.elev)console.log(r.id,'maxgrade',g.toFixed(2),'y',Math.min(...ys).toFixed(0),Math.max(...ys).toFixed(0),'br',r.s.filter(s=>s.bridge).length,'/',r.s.length)}
// terrain above road check
let poke=0,pm=0;for(const s of m.all){if(s.bridge)continue;for(const o of[-.48,0,.48]){const x=s.x-s.tz*s.w*o,z=s.z+s.tx*s.w*o,d=m.terrain(x,z)-s.y;if(d>-.02){poke++;pm=Math.max(pm,d)}}}console.log('terrain poke',poke,pm.toFixed(2));
createCanvas(m);
