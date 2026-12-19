import { WorldMap, HALF } from '../app/src/map'; import { EVENTS } from '../app/src/events'; import { writeFileSync } from 'fs';
const m=new WorldMap(),S=375,h:number[]=[];for(let j=0;j<S;j++)for(let i=0;i<S;i++)h.push(+m.terrain(-HALF+i*16,-HALF+j*16).toFixed(1));
writeFileSync('/tmp/map.json',JSON.stringify({S,h,roads:m.roads.map(r=>({id:r.id,k:r.kind,c:!!r.closed,p:r.s.map(s=>[s.x,s.z,s.y,s.bridge?1:0])})),sites:m.sites.map(s=>[s.id,s.x,s.z,s.k])}));
