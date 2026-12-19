from play import *
# drive up the parking tower, meet a patrol, and travel to races from the map
def f(pg,ev,shot,settle,talk):
    pg.evaluate("G.ui.act('new','','')");settle(700)
    pg.evaluate("G.save.stage=1;G.save.seen=['roam1','firstcop'];G.save.cars=[{...G.player.b}];G.save.cur=0;G.todRate=0;G.tod=.5;G.toRoam();0");settle(700);talk()
    r=pg.evaluate("""()=>{const q=G.map.sites.find(s=>s.id==='lg_street'),c=Math.cos(q.rot),n=Math.sin(q.rot),W=(a,b)=>[q.x+c*a+n*b,q.z-n*a+c*b],P=[[-18,16],[-18,-9],[-15,-15.5],[2,-15],[14,-15.5],[18,-11],[18,13],[14,16.8],[0,15],[-9,4],[-13,-6]].map(p=>W(...p));const s=W(-18,36);
      G.traffic.want=0;G.traffic.clear();G.player.place3(s[0],s[1],q.rot+Math.PI);const V=G.view,r=V.render;V.render=()=>{};const D=G.ctl.read;let k=0,t=0,log=[];
      G.ctl.read=()=>{const v=G.player.v,p=P[k],e=Math.atan2(p[0]-v.x,p[1]-v.z)-v.yaw,w=Math.atan2(Math.sin(e),Math.cos(e));return{steer:Math.max(-1,Math.min(1,w*2.2)),gas:v.speed<5.5?.7:0,brake:v.speed>7?.5:0,hand:false,nitro:false,up:false,down:false,use:false}};
      for(let i=0;i<30*60&&k<P.length;i++){fr(1);const v=G.player.v;if(Math.hypot(P[k][0]-v.x,P[k][1]-v.z)<3){log.push(+(v.y-q.y).toFixed(1));k++}t++}
      G.ctl.read=D;V.render=r;fr(3);return [k,P.length,log,G.explore.near&&G.explore.near.id,(t/30).toFixed(0)+'s']}""");print('tower',r);shot('t1',3);assert r[0]==r[1] and r[3]=='lg_street'
    # patrols: none by day, some at night; slow is fine, fast is not
    pg.evaluate("G.traffic.want=0;(()=>{const s=G.map.spot('cross',.3);G.player.place3(s.x,s.z,Math.atan2(s.tx,s.tz))})();0")
    sim="""(sec)=>{const V=G.view,r=V.render;V.render=()=>{};for(let i=0;i<sec*30;i++){fr(1);if(G.police.on)break}V.render=r;return [G.police.patrols.length,G.police.on,+G.police.spot.toFixed(2)]}"""
    d=pg.evaluate(sim,20);print('day',d);assert d[0]==0
    pg.evaluate("G.tod=.9;0");d=pg.evaluate(sim,25);print('night',d,pg.evaluate("G.police.patrols.map(c=>[Math.round(c.r.v.speed*3.6),Math.round(Math.hypot(c.r.v.x-G.player.v.x,c.r.v.z-G.player.v.z))])"));assert d[0]>0
    pg.evaluate("window.pace=(k,sec)=>{const V=G.view,r=V.render;V.render=()=>{};let m=0;for(let i=0;i<sec*30&&!G.police.on;i++){const c=G.police.patrols[0];if(!c)break;const v=c.r.v,p=G.player.v,d=Math.min(1,i/200);p.place(v.x-Math.sin(v.yaw)*(-14)+Math.cos(v.yaw)*5,v.z-Math.cos(v.yaw)*(-14)-Math.sin(v.yaw)*5,v.yaw,v.y+1);p.vx=Math.sin(v.yaw)*k;p.vz=Math.cos(v.yaw)*k;fr(1);m=Math.max(m,G.police.spot)}V.render=r;return [+m.toFixed(2),G.police.on,G.police.cops.length]};0")
    a=pg.evaluate("pace(16,6)");print('beside it at 58 km/h',a);assert not a[1] and a[0]<.2
    pg.evaluate("fr(2);0");shot('t2',1)
    b=pg.evaluate("pace(50,8)");print('beside it at 180 km/h',b);assert b[1] and b[2]>=1;settle(400);shot('t3',3)
    pg.evaluate("G.police.clear();0");settle(200)
    # fast travel
    pg.evaluate("G.tod=.5;G.ui.board='night';G.ui.mapScreen();0");settle(300);shot('t4',1);n=pg.evaluate("document.querySelectorAll('#screen .fast').length");pg.evaluate("document.querySelector('#screen .fast').click()");settle(1500);talk()
    s=pg.evaluate("[G.state,G.race&&G.race.ev.n,G.night]");print('fast travel',n,s);assert s[0]=='race' and s[2]
session(f,844,390,True);grid(['t1','t2','t3','t4'],'/tmp/night.jpg',2,1500);print('night ok')
