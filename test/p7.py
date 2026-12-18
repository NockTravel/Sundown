from play import *
def f(pg,ev,shot,settle,talk):
    pg.click('[data-a=new]');settle(400);pg.evaluate("G.frozen=false;const C=[['tenshi','#e2571c'],['kitsune','#7a2bd6'],['stampede','#c8141a'],['outrider','#c9b48a'],['tempesta','#a8e01c'],['nomad','#16181b'],['kruger','#f2f2ee']];G.save.stage=1;G.save.cars=C.map((c,i)=>({...G.player.b,car:c[0],engine:({tenshi:'jz3',kitsune:'ls3',stampede:'hemi',outrider:'td42',tempesta:'v12it',nomad:'sc62',kruger:'flat6t'})[c[0]],paint:c[1],kit:c[0]=='outrider'?0:(i%4),spoiler:c[0]=='outrider'?0:[4,5,2,0,5,1,3][i],roof:c[0]=='outrider'?4:0,ride:c[0]=='outrider'?3:1,wheels:[4,6,1,5,7,1,3][i],vinyl:[4,7,1,0,2,0,2][i],vinylCol:['#fff','#19e0ff','#f2f2ee','#fff','#111','#fff','#c8141a'][i],glow:i==1?'#19e0ff':''}));G.toGarage()");settle(300);shot('g1',30)
    return
    pg.evaluate("G.save.cur=0;G.ui.show('');G.toRoam([-2060,-1650,2.9]);G.tod=.36;G.view.setTime(.36,true)");settle(300);shot('g4',10)
    pg.evaluate("G.toRoam([1420,-1800,0]);G.tod=.93;G.police.start(4)");pg.evaluate("window.FOL=(()=>{const d=new window.__Driver(G.player.v,G.map.route([[1420,-1800],[1420,-1300],[1780,-1300],[1780,-1900]],false),.5);d.f.reset(G.player.v.x,G.player.v.z);return d})();adv(7)");shot('g5',3)
    pg.evaluate("G.police.clear();G.toRoam([1900,-1600,0.0]);G.player.place3(1900,-1600,0,20);G.player.v.vx=0;G.player.v.vz=55;G.snapCam();");shot('g6',14)
session(f)
