from play import *
# a save from before the new map must load: cars kept, half-finished wrecks become restorations, no car stuck in the lake
def f(pg,ev,shot,settle,talk):
    pg.evaluate("""(()=>{const b=G.player.b;localStorage.setItem('sundown.save.1',JSON.stringify({v:1,stage:1,cash:5000,rep:40,cars:[{...b},{...b,car:'farmhand',engine:'v8old',worn:1},{...b,car:'notte',engine:'v12old',worn:0}],cur:0,won:{n_neon:2,n_pier:2},best:{},bosses:1,nightWins:3,dayWins:2,grade:1,missions:[],tod:.5,escapes:0,jobs:{},stunts:{},boards:[3,9],barns:['farmhand','notte'],seenPl:['bn1'],fuels:0,bounty:0,heat:0,spent:0,pos:[-820,-2050,1],opt:{vol:0,mus:0,q:0,auto:false,manual:false,units:'km/h',tilt:false,assist:1,diff:1},seen:['roam1','firstcop','patrol']}))})()""")
    pg.evaluate("G.persist=()=>{};0");pg.reload();pg.wait_for_function('window.__sd&&window.__sd.state=="menu"');pg.evaluate(H);pg.evaluate("G.ui.act('cont','','')");settle(1200);talk();pg.evaluate("fr(30);0")
    r=pg.evaluate("[G.state,G.save.cars.map(c=>[c.car,c.worn||0,c.legend||0]),G.explore.lost().filter(q=>G.explore.found(q)).length,G.explore.rumours().map(q=>q.car),Math.round(G.player.v.x),Math.round(G.player.v.z),G.player.v.inWater]");print(r)
    assert r[0]=='roam' and r[1][1]==['farmhand',4,0] and r[1][2]==['notte',0,1] and r[2]==2 and not r[6]
    # engine bay and drivetrain cards on an upright phone
    pg.evaluate("G.save.cash=90000;G.save.cars[0]={...G.save.cars[0],car:'kitsune',engine:'sr20',own:[]};G.toGarage();0");settle(700)
    pg.evaluate("G.garage.open('engine');0");settle(300);shot('e1',2);pg.evaluate("G.garage.act('cat','','drv');G.garage.act('sets','drv','AWD');0");settle(300);shot('e2',2);c=pg.evaluate("G.save.cash");pg.evaluate("G.garage.act('fit','','');0");print('drv',pg.evaluate("[G.save.cars[0].drv,G.save.cash]"),c);assert pg.evaluate("G.save.cars[0].drv==='AWD'") and c-pg.evaluate("G.save.cash")==16500
    pg.evaluate("G.toRoam();0");settle(800);assert pg.evaluate("G.player.v.s.drive")=='AWD'
session(f,390,780,True);grid(['e1','e2'],'/tmp/eng.jpg',2,1000);print('old save ok')
