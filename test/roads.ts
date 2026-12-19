// Road audit: every place two roads meet must join, be level, and sit flush with the ground.
import { WorldMap, STEP } from '../app/src/map';
const m=new WorldMap(),R=m.roads;let bad=0;const say=(k:string,...a:any[])=>{bad++;console.log(k,...a)};
const V=process.argv.includes('-v');
// 1. geometric crossings
const seen:any[]=[];
for(const a of R)for(const b of R){if(b===a||R.indexOf(b)<R.indexOf(a))continue;const na=a.closed?a.s.length:a.s.length-1,nb=b.closed?b.s.length:b.s.length-1;
 for(let i=0;i<na;i++){const p=a.s[i],q=a.s[(i+1)%a.s.length];for(let j=0;j<nb;j++){const u=b.s[j];if(Math.abs(u.x-p.x)>20||Math.abs(u.z-p.z)>20)continue;const v=b.s[(j+1)%b.s.length];
  const d=(q.x-p.x)*(v.z-u.z)-(q.z-p.z)*(v.x-u.x);if(Math.abs(d)<1e-6)continue;const t=((u.x-p.x)*(v.z-u.z)-(u.z-p.z)*(v.x-u.x))/d,s=((u.x-p.x)*(q.z-p.z)-(u.z-p.z)*(q.x-p.x))/d;if(t<-.02||t>1.02||s<-.02||s>1.02)continue;
  const x=p.x+(q.x-p.x)*t,z=p.z+(q.z-p.z)*t,ya=p.y+(q.y-p.y)*t,yb=u.y+(v.y-u.y)*s;if(seen.some(o=>o.a===a.id&&o.b===b.id&&Math.hypot(o.x-x,o.z-z)<14))continue;
  const c=m.crossings.some(c=>Math.hypot(c.x-x,c.z-z)<27),l=m.links.some(([f,g])=>Math.hypot(f.x-x,f.z-z)<16&&new Set([R[f.r].id,R[g.r].id]).has(a.id)&&new Set([R[f.r].id,R[g.r].id]).has(b.id)),ang=Math.abs(Math.asin(Math.min(1,Math.abs(p.tx*u.tz-p.tz*u.tx))))*57.3;seen.push({a:a.id,b:b.id,x,z,dy:Math.abs(ya-yb),l,ang});
  if(!l&&Math.abs(ya-yb)<5)say('UNLINKED',a.id,b.id,x|0,z|0,'gap',Math.abs(ya-yb).toFixed(2));if(l&&Math.abs(ya-yb)>.12)say('STEP',a.id,b.id,x|0,z|0,Math.abs(ya-yb).toFixed(2));if(Math.abs(ya-yb)<5&&ang<32&&!m.roads.some((c,k)=>c!==a&&c!==b&&(c.kind==='highway'||c.elev)&&c.s.some(s=>Math.hypot(s.x-x,s.z-z)<9))&&!a.elev)say('SKEW',a.id,b.id,x|0,z|0,ang.toFixed(0)+'deg')}}}
console.log('meetings',seen.length,'linked',seen.filter(s=>s.l).length,'over/under',seen.filter(s=>s.dy>5).length);
// 2. ends that go nowhere
for(const r of R)if(!r.closed)for(const s of[r.s[0],r.s[r.s.length-1]]){const k=m.links.some(([a,b])=>a===s||b===s||(a.r===s.r&&Math.abs(a.i-s.i)<2)||(b.r===s.r&&Math.abs(b.i-s.i)<2));if(!k)say('DEAD END',r.id,s.x|0,s.z|0,s.i?'end':'start')}
// 3. roads lying on each other away from a junction
for(const r of R){let run=0,w:any=null;const fl=()=>{if(run*STEP>44)say('OVERLAP',r.id,w.o,w.x|0,w.z|0,run*STEP+'m');run=0};for(const s of r.s){let hit='';for(const q of m.near(s.x,s.z,30))if(q.r>s.r&&Math.abs(q.y-s.y)<3&&Math.hypot(q.x-s.x,q.z-s.z)<(s.w+q.w)/2-1)hit=R[q.r].id;if(hit&&(!w||w.o===hit)){run++;w={o:hit,x:s.x,z:s.z}}else{fl();w=hit?{o:hit,x:s.x,z:s.z}:null;run=hit?1:0}}fl()}
// 4. side road surface against main road surface inside the junction
const cs:any[]=[];for(const c of m.crossings){const A=R[c.a.r],B=R[c.b.r];let w=0;for(const [s,o] of[[c.a,c.b],[c.b,c.a]])if((m as any).rank(s.r)<(m as any).rank(o.r))for(const q of R[s.r].s){const d=Math.hypot(q.x-c.x,q.z-c.z);if(d>o.w/2+3)continue;const al=(q.x-o.x)*o.tx+(q.z-o.z)*o.tz,n=R[o.r].s[Math.min(R[o.r].s.length-1,o.i+1)],p=R[o.r].s[Math.max(0,o.i-1)],g=(n.y-p.y)/Math.max(1,Math.hypot(n.x-p.x,n.z-p.z));w=Math.max(w,Math.abs(o.y+g*al-q.y))}cs.push([w,A.id,B.id,c.x|0,c.z|0])}
cs.sort((a,b)=>b[0]-a[0]);for(const c of cs)if(c[0]>.3)say('UNEVEN',c[0].toFixed(2),...c.slice(1));
// 5. ground over the road, sharp kinks, and steps in what the wheels feel
for(const r of R){let up=0,at='';for(const s of r.s){if(s.bridge)continue;for(const o of[-.48,0,.48]){const h=m.terrain(s.x-s.tz*s.w*o,s.z+s.tx*s.w*o)-s.y;if(h>up){up=h;at=(s.x|0)+','+(s.z|0)}}}if(up>.02)say('GROUND ABOVE ROAD',r.id,up.toFixed(2),at);
 let kk=0,ka='';const n=r.s.length;for(let i=r.closed?0:1;i<(r.closed?n:n-1);i++){const a=r.s[(i-1+n)%n],b=r.s[i],c=r.s[(i+1)%n],k=Math.abs(Math.atan2((b.x-a.x)*(c.z-b.z)-(b.z-a.z)*(c.x-b.x),(b.x-a.x)*(c.x-b.x)+(b.z-a.z)*(c.z-b.z)));if(k>kk){kk=k;ka=(b.x|0)+','+(b.z|0)}}if(kk>.62)say('KINK',r.id,(kk*57.3).toFixed(0)+'deg',ka);
 let jy=0,ja='';for(let i=0;i<(r.closed?n:n-1);i++){const a=r.s[i],b=r.s[(i+1)%n];let y0=a.y;for(let k=1;k<=8;k++){const x=a.x+(b.x-a.x)*k/8,z=a.z+(b.z-a.z)*k/8,g=m.ground(x,z,y0+.6).y;if(Math.abs(g-y0)>jy){jy=Math.abs(g-y0);ja=(x|0)+','+(z|0)}y0=g}}if(jy>.32)say('BUMP',r.id,jy.toFixed(2),ja)}
console.log('mouths',m.mouths.length,'km',(R.reduce((a,r)=>a+r.len,0)/1000).toFixed(0));console.log('problems',bad);
