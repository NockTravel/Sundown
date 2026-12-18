import { WorldMap } from '../app/src/map'; import { makeLayout } from '../app/src/layout';
const m=new WorldMap();let t=Date.now();const L=makeLayout(m);console.log('ms',Date.now()-t,'b',L.blds.length,'t',L.trees.length,'l',L.lamps.length,'s',L.signs.length,'c',L.crates.length);
let bad=0;const o:any={};for(const s of m.all){const c=L.solids.at(s.x,s.z);if(L.solids.hit(s.x,s.z,s.w/2-1,s.y+.5,o)){bad++;if(bad<6)console.log('blocked',m.roads[s.r].id,s.x|0,s.z|0,o.post?'post':'box')}}console.log('road samples blocked',bad);
const byr:any={};for(const s of m.all)if(s.rail)byr[m.roads[s.r].id]=(byr[m.roads[s.r].id]||0)+1;console.log('rails',byr);
