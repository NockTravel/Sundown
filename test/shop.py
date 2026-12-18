from play import *
# drive up to each mod shop, buy something at a discount, and come back out where you went in
def f(pg,ev,shot,settle,talk,nm=''):
    pg.evaluate("G.ui.act('new','','')");settle(700)
    pg.evaluate("G.save.stage=1;G.save.seen=['roam1','firstcop'];G.save.cash=90000;G.save.cars=[{...G.player.b,car:'raiden',engine:'rb26',kit:0,hood:0,tune:0,paint:'#274690',own:[]}];G.save.cur=0;G.toRoam();0");settle(700);talk()
    for id in pg.evaluate("G.map.sites.filter(s=>s.k==='shop').map(s=>s.id)"):
        pg.evaluate("(id)=>{const s=G.map.sites.find(q=>q.id===id);G.frozen=false;G.state='roam';G.tod=.9;G.player.place3(s.tx,s.tz,s.rot+2.2);G.snapCam();fr(4)}",id);p=pg.evaluate("document.querySelector('.prompt').innerText")
        if nm=='port': shot('sh_'+id,2)
        good=pg.evaluate("(id)=>G.map.sites.find(q=>q.id===id).good",id);pg.evaluate("G.save.cars[0]={...G.save.cars[0],tune:0,kit:0,own:[]};G.interact();0");settle(1200)
        st=pg.evaluate("[G.state,G.garage.tab,G.garage.shop&&G.garage.shop.n]");c0=pg.evaluate("G.save.cash")
        pg.evaluate("G.garage.open('perf');G.garage.act('set','tune','1');G.garage.act('fit');0");c1=pg.evaluate("G.save.cash");pg.evaluate("G.garage.open('style');G.garage.act('set','kit','1');G.garage.act('fit');0");c2=pg.evaluate("G.save.cash");settle(500)
        if id=='sh_tokyo': pg.evaluate("G.garage.cat.style='wheels';G.garage.ui();fr(50);0");shot(f'shop_{nm}',1)
        pg.evaluate("document.querySelector('#garage footer [data-a=leave]').click()");settle(1200)
        d=pg.evaluate("(id)=>{const s=G.map.sites.find(q=>q.id===id);return Math.hypot(s.tx-G.player.v.x,s.tz-G.player.v.z)}",id);print(nm,id,p.strip(),st,'tune',c0-c1,'kit',c1-c2,G:=pg.evaluate("[G.state,G.player.b.kit,G.player.b.tune,G.garage.shop]"),round(d,1))
        assert st[0]=='garage' and st[1]==good and c0-c1==(1530 if good=='perf' else 1800) and c1-c2==(1500 if good=='perf' else 1280) and G==['roam',1,1,None] and d<3
    # dealer and Dell's own garage still charge full price and keep every tab
    pg.evaluate("G.toGarage();0");settle(700);assert pg.evaluate("document.querySelectorAll('#garage .tabs button').length")==6
    if nm=='port': pg.evaluate("G.ui.show('hud');G.toRoam();0");settle(600);pg.evaluate("G.ui.board='places';G.ui.mapScreen();0");settle(300);shot('sh_map',1)
for nm,w,h in [('port',390,780),('land',844,390),('slim',360,640)]: session(lambda *a:f(*a,nm=nm),w,h,True)
grid(['sh_sh_tokyo','sh_sh_miami','sh_sh_europe','sh_sh_oz','sh_sh_heart','shop_port','sh_map','shop_slim'],'/tmp/gs.jpg',8,1950)
print('shops ok')
