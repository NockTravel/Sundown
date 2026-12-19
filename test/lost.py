from play import *
import json
# the seven lost cars: locked until the right wins, findable by driving, restored in four jobs, then worth more at home
def f(pg,ev,shot,settle,talk):
    pg.evaluate("G.ui.act('new','','')");settle(700)
    pg.evaluate("G.save.stage=1;G.save.seen=['roam1','firstcop','patrol'];G.save.cash=900000;G.save.cars=[{...G.player.b}];G.save.cur=0;G.todRate=0;G.tod=.5;G.toRoam();0");settle(700);talk()
    pg.evaluate("""window.goL=(id,d,h,side=0)=>{const E=G.explore,q=E.sites.find(s=>s.id===id),a=E.at(q),c=Math.cos(q.rot),n=Math.sin(q.rot);G.frozen=false;G.player.place3(a.x+n*d+c*side,a.z+c*d-n*side,q.rot+Math.PI,a.y+1.2);G.traffic.clear();G.traffic.want=0;G.snapCam();fr(6);return [G.explore.near&&G.explore.near.id,+(G.player.v.y-a.y).toFixed(2)]};0""")
    W={'lg_road':('n_neon',3),'lg_track':('d_gt',2),'lg_drift':('n_pier',2),'lg_drag':('n_ocean',2),'lg_street':('n_yard',2),'lg_dirt':('d_fir',2),'lg_death':('n_iron',1)}
    ns=[]
    for i,(id,(e,n)) in enumerate(W.items()):
        r=pg.evaluate("id=>goL(id,8,1)",id);assert r[0]==id,(id,r)
        pg.evaluate("G.interact();0");t=pg.evaluate("document.querySelector('#screen').innerText");assert 'Call Dell' not in t and 'Win' in t,(id,t);pg.evaluate("G.ui.act('closecard','','')")
        pg.evaluate("([e,n])=>{G.save.won[e]=n}",[e,n]);pg.evaluate("id=>goL(id,9,1,2)",id);settle(300);shot('l_'+id,3);ns.append('l_'+id)
        pg.evaluate("G.interact();0");pg.evaluate("document.querySelector('[data-a=claim]').click()");settle(200);assert pg.evaluate("G.save.cars.length")==min(7,i+2) or i==6,(id,pg.evaluate("G.save.cars.length"))
        if i==5: pg.evaluate("G.save.cars.shift();0")
        print(id,'found',pg.evaluate("G.save.barns.length"),r)
    pg.evaluate("G.toGarage();0");settle(700);i=pg.evaluate("G.save.cars.findIndex(c=>c.car==='shinju')");pg.evaluate("i=>{G.garage.act('sel','',''+i)}",i)
    for k in range(5):
        pg.evaluate("G.garage.yaw=.6;for(let i=0;i<40;i++)fr(1);0") if False else settle(500)
        pg.evaluate("(()=>{const V=G.view,r=V.render;V.render=()=>{};fr(60);V.render=r;fr(2)})()");shot(f'rs{k}',1);print('worn',pg.evaluate("i=>G.save.cars[i].worn",i),pg.evaluate("G.save.cash"));
        if k<4: pg.evaluate("G.garage.act('restore','','')")
    assert pg.evaluate("i=>G.save.cars[i].legend===1&&!G.save.cars[i].worn",i)
    assert pg.evaluate("i=>G.explore.home({mode:'sprint',id:'x'},G.save.cars[i])&&!G.explore.home({mode:'drift',id:'x'},G.save.cars[i])",i)
    pg.evaluate("G.toRoam();0");settle(700);pg.evaluate("G.save.barns=['shinju'];G.save.won={n_pier:2,n_ocean:1};G.ui.board='places';G.ui.mapScreen();0");settle(300);shot('lmap',1)
    grid(ns+['lmap'],'/tmp/lost.jpg',4,1900);grid([f'rs{k}' for k in range(5)],'/tmp/rest.jpg',3,1500)
session(f,960,540);print('lost ok')
