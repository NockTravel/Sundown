import { writeFileSync } from 'fs';
import { HALF, N, WorldMap } from '../app/src/map';
export function createCanvas(m: WorldMap){const S=1000,b=Buffer.alloc(S*S*3);for(let j=0;j<S;j++)for(let i=0;i<S;i++){const x=-HALF+i*6,z=-HALF+j*6,h=m.terrain(x,z),s=m.natural(x,z,h),l=Math.max(0,Math.min(1,(m.terrain(x+8,z+8)-m.terrain(x-8,z-8))/-14+.5));let c=s==='water'?[40,90,130]:s==='sand'?[220,200,150]:s==='concrete'?[150,150,155]:s==='dirt'?[180,100,60]:[90,130,70];c=c.map(v=>v*(.55+l*.8)+h*.15);const k=(j*S+i)*3;for(let q=0;q<3;q++)b[k+q]=Math.min(255,c[q]);}
const col:any={highway:[255,230,90],street:[255,255,255],lane:[230,230,230],dirt:[90,40,10],track:[255,60,60],express:[60,220,255],strip:[200,120,255],arena:[255,0,120]};
for(const r of m.roads)for(const s of r.s)for(let a=-1;a<=1;a++)for(let c=-1;c<=1;c++){const i=Math.round((s.x+HALF)/6)+a,j=Math.round((s.z+HALF)/6)+c;if(i>=0&&j>=0&&i<S&&j<S){const k=(j*S+i)*3;col[r.kind].forEach((v:number,q:number)=>b[k+q]=v)}}
writeFileSync('/tmp/map.ppm',Buffer.concat([Buffer.from(`P6 ${S} ${S} 255\n`),b]));}
