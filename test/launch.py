from play import *
import json
# a drag car must pull away from rest in any gear it was shifted into, including after a wild tap on the lights
def f(pg,ev,shot,settle,talk):
    pg.evaluate("G.ui.act('new','','')");settle(700)
    pg.evaluate("G.save.stage=1;G.save.cur=0;G.save.seen=['roam1','firstcop'];G.frozen=false;G.ui.show('');0")
    for taps in (0,1,2,3):
        pg.evaluate("G.state='roam';G.frozen=false;G.enterEvent(G.evBy('n_ocean'));0");settle(1300);talk()
        pg.evaluate("G.race.t=-.01;fr(3);0")
        r=pg.evaluate("""(taps)=>{const V=G.view,q=V.render;V.render=()=>{};const D=G.ctl.read;let k=0,out=[],F=-1;
        for(let i=0;i<150;i++){G.ctl.read=()=>({steer:0,gas:1,brake:0,hand:false,nitro:false,up:i%5==0&&F!==i&&k<taps&&(F=i,!!++k),down:false,use:false});fr(1);const v=G.player.v;if(i%30==29)out.push([v.gear+1,Math.round(v.speed*3.6),Math.round(v.rpm)])}
        G.ctl.read=D;V.render=q;return [G.race&&G.race.phase,k,JSON.stringify(out)]}""",taps)
        print('early taps',taps,r)
        last=json.loads(r[2])[-1];assert r[1]==taps and last[0]==min(taps,4)+1 and last[1]>40,'stalled or lost a shift'
session(f,844,390,True)
