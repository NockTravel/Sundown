from play import *
import re,sys
src=open('p4.py').read();BOOT=re.search(r'BOOT="(.*?)"\n',src).group(1)
def f(pg,ev,shot,settle,talk):
    pg.click('[data-a=new]');settle(400);pg.evaluate(BOOT);pg.evaluate("window.mk=(rt)=>{const d=new window.__Driver(G.player.v,rt,.6);d.f.reset(G.player.v.x,G.player.v.z);d.skill=1.15;return d;};G.police.start(4);window.FOL=mk(G.map.route([[1420,-1480],[1420,-1900],[1900,-1900],[1900,-1300],[1540,-1065]],false));adv(3)");shot('c1',2)
    for mid in sys.argv[1:]:
        pg.evaluate("(id)=>{window.stopIf=null;G.police.clear();G.frozen=false;G.ui.show('');G.state='roam';window.FOL=null;G.startMission(window.__missions.find(m=>m.id===id));}",mid);settle(1100);talk()
        if mid=='m3': pg.evaluate("window.FOL=(()=>{const d=mk(G.mission.r);return{think(dt){const o=d.think(dt,[],Math.max(.5,Math.hypot(G.player.v.x-G.mission.gx,G.player.v.z-G.mission.gz)-4));if(G.mission.stage){window.FOL=mk(G.map.route([[G.player.v.x,G.player.v.z],[2020,-1180],[2150,-850],[2200,-300],[700,-60],[0,-400]],false));window.FOL.skill=1.3}return o}}})()")
        elif mid=='m4': pg.evaluate("""const T=G.mission.tgt,d=mk(G.mission.r);d.skill=1.3;window.FOL={think(dt){const v=G.player.v,q=Math.hypot(v.x-T.v.x,v.z-T.v.z);const o=d.think(dt,[]);if(q<30){const e=Math.atan2(T.v.x-v.x,T.v.z-v.z)-v.yaw;o.steer=Math.max(-1,Math.min(1,Math.atan2(Math.sin(e),Math.cos(e))*2.6));o.gas=1;o.brake=0}o.nitro=q>25;return o}}""")
        else: pg.evaluate("window.FOL=mk(G.mission.r)")
        pg.evaluate("window.stopIf=()=>!G.mission||G.mission.over;adv(12)");shot('c_'+mid,2)
        for _ in range(6):
            if pg.evaluate("!G.mission||G.mission.over"):break
            pg.evaluate("adv(25)");print(' ',pg.evaluate("st()+' tgt '+(G.mission.tgt?G.mission.tgt.v.hp+' '+Math.round(Math.hypot(G.mission.tgt.v.x-G.player.v.x,G.mission.tgt.v.z-G.player.v.z)):'')+' st '+G.mission.stage+' cool '+G.police.cool.toFixed(2)"))
        print(mid,pg.evaluate("JSON.stringify({over:G.mission&&G.mission.over,done:G.save.missions,t:G.mission&&G.mission.t.toFixed(0)})"))
session(f);grid(['c1']+['c_'+m for m in sys.argv[1:]],'/tmp/grid.jpg',2,1900)
