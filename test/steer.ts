// How the car answers the steering: grip used at each amount of stick, time to turn in, and how it settles on letting go.
import { WorldMap } from '../app/src/map'; import { makeLayout } from '../app/src/layout'; import { Vehicle } from '../app/src/physics'; import { statsOf, stock } from '../app/src/cars/specs';
const m=new WorldMap(),L=makeLayout(m),dt=1/120;
const mk=(c:string,kmh:number)=>{const v=new Vehicle(statsOf(stock(c)),m,L.solids);v.place(-1100,450,Math.PI/2);v.vx=kmh/3.6;v.lite=false;return v};
const hold=(v:Vehicle,sp:number,st:number,hand=false)=>{v.x=-1100;v.z=450;v.step({steer:st,gas:v.speed<sp/3.6?1:.25,brake:0,hand,nitro:false},dt)};
for(const c of ['kaze','kitsune','hoshi','raiden'].concat(process.argv.slice(2))){for(const sp of [50,100,160,220]){let o=`${c.padEnd(8)} ${sp} `;
 for(const st of [.15,.3,.5,.75,1]){const v=mk(c,sp);for(let k=0;k<60;k++)hold(v,sp,0);let g=0;for(let k=0;k<300;k++){hold(v,sp,st);if(k>200)g+=v.w*v.speed/9.81/99}o+=`${g.toFixed(2)}g `}
 // turn in to 90%, then let go: time to run straight, overshoot
 const v=mk(c,sp);for(let k=0;k<60;k++)hold(v,sp,0);let t90=0;for(let k=0;k<120;k++){hold(v,sp,.6);if(!t90&&v.w*v.speed/9.81>.6)t90=k*dt}const w0=v.w;let un=0,os=0;for(let k=0;k<180;k++){hold(v,sp,0);os=Math.min(os,v.w);if(Math.abs(v.w)>w0*.1)un=k*dt}
 o+=`| in ${t90.toFixed(2)}s out ${un.toFixed(2)}s over ${(-os/w0*100).toFixed(0)}% slide ${(v.beta*57).toFixed(1)}`;
 // quick left-right-left flick
 const f=mk(c,sp);for(let k=0;k<60;k++)hold(f,sp,0);let mb=0;for(let k=0;k<240;k++){hold(f,sp,k<40?1:k<80?-1:k<120?1:0);mb=Math.max(mb,Math.abs(f.beta)*57)}o+=` | flick slide ${mb.toFixed(0)}deg after ${(f.beta*57).toFixed(0)}`;console.log(o)}}
