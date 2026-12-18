from play import *
import sys
# the workshop on an upright phone and a sideways one
def f(pg,ev,shot,settle,talk,nm=''):
    pg.evaluate("G.ui.act('new','','')");settle(700)
    pg.evaluate("G.save.stage=1;G.save.cash=60000;G.save.cars=[{...G.player.b},{...G.player.b,car:'kitsune',engine:'sr20',paint:'#2f6fd0'}];G.save.cur=1;G.save.bosses=2;G.save.seen=['roam1','firstcop'];G.frozen=false;G.toGarage();0");settle(800);talk()
    for t in ['show','perf','engine','style','paint','dealer']:
        pg.evaluate("G.garage.open('%s');G.garage.all=false;G.garage.ui();for(let i=0;i<60;i++)fr(1);0"%t) if False else pg.evaluate("G.garage.open('%s');G.garage.all=false;G.garage.ui();0"%t)
        if t=='perf': pg.evaluate("G.garage.act('set','tune','1');0")
        if t=='style': pg.evaluate("G.garage.act('set','kit','2');0")
        settle(600,3);pg.evaluate("(()=>{const V=G.view,r=V.render;V.render=()=>{};fr(60);V.render=r;fr(2)})()");shot(f'g_{nm}_{t}',1)
for nm,w,h in [('port',390,780),('land',844,390)]:
    if len(sys.argv)<2 or nm in sys.argv[1:]: session(lambda *a:f(*a,nm=nm),w,h,True); grid([f'g_{nm}_{t}' for t in ['show','perf','engine','style','paint','dealer']],f'/tmp/gg_{nm}.jpg',6 if nm=='port' else 2,1900 if nm=='port' else 1500)
