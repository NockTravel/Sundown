from play import *
# street-level look at the new places: road, position along it, time of day, direction
V=[('port',.02,.5,1),('port',.17,.5,1),('port',.72,.46,1),('port',.06,.9,1),('rive',.3,.5,1),('pass',.27,.5,1),('ring',.049,.5,1),('ring',.06,.5,1),('tx4',.35,.9,1),('tz3',.4,.5,1),('mz3',.5,.9,1),('kita',.4,.5,1),('cross',.215,.5,1),('wreckers',.45,.5,1),('touge',.3,.5,1),('corniche',.1,.78,-1)]
def f(pg,ev,shot,settle,talk):
    pg.evaluate("G.ui.act('new','','')");settle(700)
    pg.evaluate("G.save.stage=1;G.save.seen=['roam1','firstcop','patrol'];G.save.cars=[{...G.player.b}];G.save.cur=0;G.todRate=0;G.toRoam();0");settle(700);talk()
    pg.evaluate("document.getElementById('radio').style.display='none';0")
    m=[]
    for i,(r,a,t,d) in enumerate(V):
        pg.evaluate("([r,a,t,d])=>{const s=G.map.spot(r,a);G.tod=t;G.view.setTime(t,true);G.frozen=false;G.player.place3(s.x-s.tz*2.5*d,s.z+s.tx*2.5*d,Math.atan2(s.tx*d,s.tz*d),s.y+1);G.traffic.clear();G.snapCam();fr(14)}",[r,a,t,d]);settle(200,1);shot(f'vw{i}',2);m.append(pg.evaluate("[G.view.r.info.render.calls,Math.round(G.view.r.info.render.triangles/1000)]"))
    print('draws, k tris',m)
session(f,960,540);grid([f'vw{i}' for i in range(len(V))],'/tmp/vw.jpg',4,1920)
