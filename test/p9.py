from play import *
import sys
def f(pg,ev,shot,settle,talk):
    pg.click('[data-a=new]');settle(400);pg.evaluate("G.save.stage=1;G.save.cars=[{...G.player.b}];G.save.cur=0;G.save.cash=400000;G.save.seen=['roam1','firstcop'];G.ui.show('');G.frozen=false;G.toRoam([0,-400,0]);G.tod=.42;G.traffic.want=0;window.go=(id,tod,d=20)=>{const q=G.map.sites.find(s=>s.id===id);G.toRoam([q.tx+Math.sin(q.rot)*d,q.tz+Math.cos(q.rot)*d,q.rot+Math.PI]);G.tod=tod;G.view.setTime(tod,true);};0")
    ids=sys.argv[1].split(',')
    for i,n in enumerate(ids): pg.evaluate("([a,t])=>go(a,t)",[n,[.42,.9][i%4==3]]);shot('s_'+n,4)
def h(pg,ev,shot,settle,talk):
    f0=lambda:0;pg.click('[data-a=new]');settle(400);pg.evaluate("G.save.stage=1;G.save.cars=[{...G.player.b}];G.save.cur=0;G.save.cash=400000;G.save.seen=['roam1','firstcop'];G.ui.show('');G.frozen=false;G.toRoam([0,-400,0]);G.tod=.42;window.go=(id,tod,d=20)=>{const q=G.map.sites.find(s=>s.id===id);G.toRoam([q.tx+Math.sin(q.rot)*d,q.tz+Math.cos(q.rot)*d,q.rot+Math.PI]);G.tod=tod;};0")
    pg.evaluate("go('dl_oz',.42,0)");pg.evaluate('fr(4)');print('near',pg.evaluate("G.explore.prompt()"));pg.evaluate("G.interact()");settle(1200);shot('h1',40);pg.evaluate("G.garage.act('dl','','1')");pg.evaluate("document.querySelector('[data-a=buycar]').click()");settle(1300);print('bought',pg.evaluate("G.state+' '+JSON.stringify(G.save.cars.map(c=>c.car))+' cash '+G.save.cash+' '+G.player.b.car"))
    pg.evaluate("go('bn7',.42,0)");shot('h2',6);pg.evaluate("G.interact()");shot('h3',2);pg.evaluate("document.querySelector('[data-a=claim]').click()");shot('h4',30);print('barn',pg.evaluate("JSON.stringify(G.save.barns)+G.player.b.car+G.player.b.worn+' kw '+G.player.v.s.kw"))
    pg.evaluate("G.toGarage()");settle(300);pg.evaluate("G.garage.all=false;G.garage.ui()");shot('h5',40);pg.evaluate("document.querySelector('[data-a=restore]').click()");shot('h6',20);print('restored',pg.evaluate("G.save.cars[G.garage.sel].worn+' '+G.save.cash"))
    pg.evaluate("G.save.cur=0;G.ui.show('');G.toRoam([0,-400,0])")
    # jumps: run every ramp at speed
    print(pg.evaluate("""(()=>{const out=[];for(const r of G.map.ramps){const a=Math.atan2(r.tx,r.tz);G.player.place3(r.x-r.tx*16,r.z-r.tz*16,a,999);const v=G.player.v;v.vx=r.tx*30;v.vz=r.tz*30;const R=G.ctl.read;G.ctl.read=()=>({steer:0,gas:1,brake:0,hand:false,nitro:false});let mx=0;for(let i=0;i<75;i++){now+=33;const V=G.view.render;G.view.render=()=>{};G.frame(now);G.view.render=V;mx=Math.max(mx,v.y-r.y)}G.ctl.read=R;out.push(r.id+':'+(G.save.stunts[r.id]||0)+'m/'+mx.toFixed(1))}return out.join(' ')})()"""))
    print(pg.evaluate("""(()=>{const out=[];for(const id of ['cross:0.2:tr1','orchard:0.36:tr5','marsh:0.6:tr9']){const[a,b,t]=id.split(':'),s=G.map.spot(a,+b);G.player.place3(s.x-s.tx*25,s.z-s.tz*25,Math.atan2(s.tx,s.tz),s.y+1);const v=G.player.v;v.vx=s.tx*50;v.vz=s.tz*50;const V=G.view.render;G.view.render=()=>{};for(let i=0;i<30;i++){now+=33;G.frame(now)}G.view.render=V;out.push(t+':'+(G.save.stunts[t]||0))}const b=G.world.layout.boards[3];G.player.place3(b.x-Math.sin(1)*12,b.z-Math.cos(1)*12,1,999);G.player.v.vx=Math.sin(1)*25;G.player.v.vz=Math.cos(1)*25;for(let i=0;i<25;i++){now+=33;G.frame(now)}out.push('boards '+JSON.stringify(G.save.boards));return out.join(' ')})()"""))
    pg.evaluate("G.ui.board='places';G.ui.mapScreen()");shot('h7',1);pg.evaluate("G.ui.closeMap()")
    pg.evaluate("window.mk=(rt)=>{const d=new window.__Driver(G.player.v,rt,.6);d.f.reset(G.player.v.x,G.player.v.z);d.skill=.95;d.useNos=false;return d;};0")
    for j in sys.argv[2].split(','):
        pg.evaluate("(j)=>{window.stopIf=null;window.FOL=null;G.police.clear();G.frozen=false;G.ui.show('');if(G.mission||G.race)G.clearEvent();G.state='roam';const q=G.map.sites.find(s=>s.id===j);const m=G.explore.job(q);if(m)G.startMission(m);}",j);settle(1200);talk();settle(300)
        pg.evaluate("if(G.mission){const m=G.mission;setTimeout(()=>0);window.FOL=mk(m.r);if(m.m.kind==='taxi'){window.FOL.skill=.35;window.FOL.target=33}window.stopIf=()=>!G.mission||G.mission.over;G.police.start=()=>{}}else{window.stopIf=()=>G.race&&G.race.phase==='over'&&G.frozen}");pg.evaluate('adv(170)')
        print(j,pg.evaluate("JSON.stringify(G.mission?{over:G.mission.over,t:Math.round(G.mission.t),calm:Math.round(G.mission.calm),left:Math.round(Math.hypot(G.player.v.x-G.mission.gx,G.player.v.z-G.mission.gz)),len:Math.round(G.mission.r.len),jobs:G.save.jobs}:{race:G.race&&G.race.result,len:G.race&&Math.round(G.race.r.len)})")[:260]);settle(1000)
import os
if sys.argv[1]!='-': session(f);ids=sys.argv[1].split(',');grid(['s_'+i for i in ids],'/tmp/grids.jpg',4,2400)
else: session(h);grid(['h%d'%i for i in range(1,8)],'/tmp/gridh.jpg',2,1900)
