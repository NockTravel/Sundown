# Drives real roads through the real touch path with a human-like thumb: 180 ms late, jittery, aiming at a point down the road.
from play import *
import sys
def f(pg,ev,shot,settle,talk):
    pg.evaluate("G.ui.act('new','','')");settle(700);pg.evaluate("G.save.stage=1;G.save.seen=['roam1','firstcop'];G.save.cars=[{...G.player.b}];G.save.cur=0;G.save.won={n_pier:2};G.tod=.5;G.toRoam();0");settle(700);talk()
    for help in [0,1,2]:
        for ev_ in (['d_port']*3 if len(sys.argv)>1 else ['d_club','n_neon','d_port']):
            pg.evaluate("([id,h])=>{G.ctl.touch=true;G.ctl.help=h;G.ui.show('');G.frozen=false;G.state='roam';G.enterEvent(G.evBy(id))}",[ev_,help]);settle(1300);talk()
            print('help',help,ev_,pg.evaluate('''()=>{const C=G.ctl,t=C.t,R=G.race;R.t=-.01;R.rivals.length=0;const V=G.view,r=V.render;V.render=()=>{};const q=[];let off=0,n=0,hits=0,w2=0,rev=0,ls=0,sum=0,T=0;const p=G.player,v=p.v;
              let seed=Math.floor(Math.random()*9e6)+1;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647-.5;
              for(let i=0;i<1500&&R.phase!=='done';i++){const F=p.f,P=R.r.pts;let want=0,br=false;if(F&&R.phase==='go'){const look=8+v.speed*.75,k=(R.r.closed?(q=>q):(q=>Math.min(P.length-1,q)))(F.i+Math.round(look/Math.max(1,Math.hypot(P[1].x-P[0].x,P[1].z-P[0].z)))),a=P[k%P.length];let e=Math.atan2(a.x-v.x,a.z-v.z)-v.yaw;e=Math.atan2(Math.sin(e),Math.cos(e));want=Math.max(-1,Math.min(1,e*3.2));const k2=Math.min(P.length-1,F.i+Math.round((20+v.speed*1.9)/Math.max(1,Math.hypot(P[1].x-P[0].x,P[1].z-P[0].z)))),b=P[k2];let e2=Math.atan2(b.tx,b.tz)-v.yaw;e2=Math.abs(Math.atan2(Math.sin(e2),Math.cos(e2)));br=e2>.5&&v.speed>17;T+=.0333;sum+=v.speed;n++;const al=Math.abs((v.z-P[F.i].z)*P[F.i].tx-(v.x-P[F.i].x)*P[F.i].tz);if(al>P[F.i].w/2)off++;const s=Math.sign(v.w);if(s!==ls&&Math.abs(v.w)>.06){rev++;ls=s}}
               q.push([want+rnd()*.14,br]);const d=q.length>6?q[q.length-6]:[0,false];C.held=true;t.steer=d[0];C.pedal=!d[1];C.stop=d[1];const h=v.hit;now+=33.34;G.frame(now);if(v.hit>4&&h<v.hit)hits++}
              V.render=r;C.held=C.pedal=C.stop=false;t.steer=0;R.noEnd=true;return `avg ${(sum/n*3.6).toFixed(0)} km/h, dist ${Math.round(p.f.dist)} of ${Math.round(R.r.len*(R.ev.laps||1))}, off road ${(off/n*100).toFixed(1)}%, knocks ${hits}, weave ${(rev/T).toFixed(2)}/s`}'''),flush=True)
session(f,844,390,True)
