from play import *
BOOT="G.save.stage=1;G.save.cars=[{...G.player.b,car:'tenshi',engine:'jz3',tune:2,boost:1,gearbox:2,tyres:1,susp:2,brakes:2,weight:1,nitro:2,kit:3,spoiler:5,paint:'#7a2bd6',finish:1,vinyl:7,vinylCol:'#19e0ff',glow:'#ff2fb3',wheels:6,rimCol:'#c99b3f',num:'27'}];G.save.cur=0;G.save.bosses=8;G.ui.show('');G.frozen=false;G.save.seen=['roam1','firstcop'];G.toRoam([1420,-1480,3.14]);G.tod=.93;"
def f(pg,ev,shot,settle,talk):
    pg.click('[data-a=new]');settle(400);pg.evaluate(BOOT)
    # a chase driver that follows the longest road loop around town
    pg.evaluate("""const r=G.map.route([[1420,-1480],[1420,-1900],[1900,-1900],[1900,-1300],[1540,-1065],[1070,-1250],[1070,-1600],[0,-1750],[-20,700],[60,1300]],false);window.mk=(rt)=>{const C=window.__Driver;const d=new C(G.player.v,rt,.6);d.f.reset(G.player.v.x,G.player.v.z);d.skill=1.15;return d;};window.FOL=mk(r);G.police.start(3)""")
    pg.evaluate("adv(7)");shot('c1',2);print(pg.evaluate('st()'));pg.evaluate("adv(12)");shot('c2',2);print(pg.evaluate('st()'));
    for k in range(5): pg.evaluate("adv(14)");print(pg.evaluate("st()+' near '+Math.round(G.police.near)+' cool '+G.police.cool.toFixed(2)+' bust '+G.police.bust.toFixed(2)+' spk '+G.player.v.spiked+' on '+G.police.on"))
    # busted path: stop
    pg.evaluate("window.FOL=null;G.police.clear();G.toRoam([0,-400,0]);G.police.start(2);const R=G.ctl.read;G.ctl.read=()=>({steer:0,gas:0,brake:1,hand:true,nitro:false});for(let i=0;i<900&&!G.frozen;i++)fr(1);G.ctl.read=R");print('bust?',pg.evaluate("G.frozen+' '+document.querySelector('#screen').className+' cash '+G.save.cash"));pg.evaluate('fr(2)')
    for mid in ['m1','m2','m3','m4']:
        pg.evaluate("(id)=>{G.police.clear();G.frozen=false;G.ui.show('');G.state='roam';window.FOL=null;G.startMission(window.__missions.find(m=>m.id===id));}",mid);settle(1100);talk()
        if mid=='m2': pg.evaluate("""const T=G.mission.tgt;const d=mk(G.mission.r);window.FOL={think(dt){const v=G.player.v,s=Math.sin(T.v.yaw),c=Math.cos(T.v.yaw),dx=v.x-T.v.x,dz=v.z-T.v.z,f=dx*s+dz*c;d.wantLane=-1.2;d.target=T.v.speed+Math.max(-8,Math.min(14,(-8-f)*.5));const o=d.think(dt,[]);o.nitro=false;return o}}""")
        elif mid=='m4': pg.evaluate("""const T=G.mission.tgt,d=mk(G.mission.r);d.skill=1.3;window.FOL={think(dt){const v=G.player.v,q=Math.hypot(v.x-T.v.x,v.z-T.v.z);const o=d.think(dt,[]);if(q<30){const e=Math.atan2(T.v.x-v.x,T.v.z-v.z)-v.yaw;o.steer=Math.max(-1,Math.min(1,Math.atan2(Math.sin(e),Math.cos(e))*2.6));o.gas=1;o.brake=0}o.nitro=q>25;return o}}""")
        else: pg.evaluate("window.FOL=mk(G.mission.r)")
        if mid=='m3': pg.evaluate("window.FOL=(()=>{const d=mk(G.mission.r);return{think(dt){const o=d.think(dt,[],Math.max(.5,Math.hypot(G.player.v.x-G.mission.gx,G.player.v.z-G.mission.gz)-4));if(G.mission.stage){window.FOL=mk(G.map.route([[G.player.v.x,G.player.v.z],[2020,-1180],[2150,-850],[2200,-300],[700,-60],[0,-400]],false));window.FOL.skill=1.3}return o}}})()")
        pg.evaluate("window.stopIf=()=>!G.mission||G.mission.over;adv(14)");shot('c_'+mid,2);pg.evaluate("adv(220)")
        print(mid,pg.evaluate("JSON.stringify({over:G.mission&&G.mission.over,done:G.save.missions,t:G.mission&&G.mission.t.toFixed(0),stage:G.mission&&G.mission.stage})"),pg.evaluate('st()'));settle(1300);talk();settle(300);print(pg.evaluate("document.querySelector('#screen h2')?.textContent+' '+(document.querySelector('#screen .dim')?.textContent)"));pg.evaluate("window.stopIf=null;G.ui.show('');if(G.mission)G.endMission(false)")
session(f);grid(['c1','c2','c_m1','c_m2','c_m3','c_m4'],'/tmp/grid.jpg',2,1900)
