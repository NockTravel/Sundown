from play import *
import sys,time
# the autopilot drives every event; each must finish. allraces.py [part of]
def f(pg,ev,shot,settle,talk):
    pg.evaluate("G.ui.act('new','','')");settle(700)
    pg.evaluate("G.save.stage=1;G.save.seen=['roam1','firstcop','patrol'];G.save.bosses=8;G.save.grade=5;G.save.cars=[{...G.player.b,tune:2,tyres:1,brakes:2,susp:2},{...G.player.b,car:'trophy',engine:'ls3',drv:undefined,kit:0,tune:1,tyres:3,susp:3,glow:''}];G.save.cur=0;G.toRoam();0");settle(700);talk()
    ids=pg.evaluate("G.list().map(q=>q.ev.id)");ids=list(dict.fromkeys(ids));n=int(sys.argv[2]) if len(sys.argv)>2 else 1;k=int(sys.argv[1]) if len(sys.argv)>1 else 0;bad=[]
    for id in ids[k::n]:
        t=time.time();only=pg.evaluate("id=>{const e=G.list().find(q=>q.ev.id===id).ev;G.police.clear();G.frozen=false;G.save.cur=e.only?1:0;G.toRoam();G.player.b.car;window.stopIf=()=>G.race&&G.race.result;window.__e=e;return !!e.only}",id);settle(500,2)
        ok=pg.evaluate("G.enterEvent(window.__e)");settle(900);talk();pg.evaluate("G.frozen=false;0")
        for _ in range(12):
            r=pg.evaluate("(()=>{adv(40);return [!!(G.race&&G.race.result),G.race?Math.round(G.race.t):-1,G.player.place,G.race&&G.race.result?G.race.result.rows.map(x=>x.v).slice(0,3):0,Math.round(G.player.v.hp),G.race.rivals.filter(r=>r.out||r.done).length+'/'+G.race.rivals.length]})()")
            if r[0]: break
        print(id,r,f'{time.time()-t:.0f}s',flush=True)
        if not r[0]: bad.append(id)
    print('NOT FINISHED',bad)
session(f,640,360)
