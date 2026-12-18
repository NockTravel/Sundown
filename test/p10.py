from play import *
def f(pg,ev,shot,settle,talk):
    pg.evaluate("G.ui.act('new','','')");settle(400);pg.evaluate("G.ui.radioQ=[];G.ui.radioT=0;G.save.stage=1;G.save.cars=[{...G.player.b}];G.save.cur=0;G.save.seen=['roam1','firstcop'];G.save.seenPl=['drive','mine','wine'];G.ui.show('');G.frozen=false;G.toRoam([0,-400,0]);G.tod=.42;G.traffic.want=0;window.go=(id,tod,d=20,a=0)=>{const q=G.map.sites.find(s=>s.id===id);G.toRoam([q.tx+Math.sin(q.rot+a)*d,q.tz+Math.cos(q.rot+a)*d,q.rot+a+Math.PI]);G.ui.radioQ=[];G.tod=tod;G.view.setTime(tod,true);};0")
    for i,(a,t,d,r) in enumerate([('dome',.9,6,.5),('wind',.74,10,.6),('bn1',.5,6,0),('drive',.79,4,.5)]): pg.evaluate("([a,t,d,r])=>go(a,t,d,r)",[a,t,d,r]);shot('v%d'%(i+1),30)
    pg.evaluate("go('wine',.42,0)");pg.evaluate('fr(3)');pg.evaluate('G.interact()');shot('v5',1);pg.evaluate("G.ui.closeMap();G.ui.board='places';G.ui.mapScreen()");shot('v6',1)
session(f,844,390,True);grid(['v%d'%i for i in range(1,7)],'/tmp/gridv.jpg',2,1700)
