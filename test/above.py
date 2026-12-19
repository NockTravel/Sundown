# overhead pictures of road junctions: above.py out.jpg x,z[,height] ...
import sys
from play import *
def f(pg,ev,shot,settle,talk):
    pg.evaluate("G.ui.act('new','','')");settle(700)
    pg.evaluate("G.save.stage=1;G.save.seen=['roam1','firstcop'];G.save.cars=[{...G.player.b}];G.save.cur=0;G.toRoam();0");settle(700);talk()
    pg.evaluate("document.getElementById('hud').style.opacity=0;document.getElementById('talk').style.display='none';for(const m of G.marks)m.m.visible=false;G.todRate=0;G.tod=.5;0")
    ns=[]
    for i,a in enumerate(sys.argv[2:]):
        q=[float(v) for v in a.split(',')];x,z=q[0],q[1];h=q[2] if len(q)>2 else 60
        pg.evaluate("([x,z,h])=>{const s=G.map.nearest(x,z);G.player.place3(s.x+70,s.z+70,0);G.traffic.clear();G.traffic.want=0;fr(2);const V=G.view,r=V.render,c=V.cam;V.render=function(...a){c.position.set(x,s.y+h,z+h*.45);c.lookAt(x,s.y,z);c.updateMatrixWorld();return r.apply(this,a)};fr(3);V.render=r}",[x,z,h])
        pg.screenshot(path=f'/tmp/ab{i}.jpg',type='jpeg',quality=85);ns.append(f'ab{i}')
    grid(ns,sys.argv[1],4,1900)
session(f,640,480)
