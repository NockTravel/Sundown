from play import *
def f(pg,ev,shot,settle,talk):
    pg.click('[data-a=new]');settle();pg.evaluate('G.skipIntro()');settle(1500,6);shot('b1',30);talk();settle(400);shot('b2',40);print(pg.evaluate('st()'));pg.click('[data-v="2"]');shot('b3',40)
    pg.click('[data-v="1"]');pg.evaluate('fr(4)');pg.click('[data-a=starter]');settle(600);shot('b4',60)
    pg.click('[data-v=perf]');pg.evaluate('fr(2)');pg.click('[data-k=tune][data-v="1"]');shot('b5',20);pg.click('[data-a=fit]');pg.evaluate('fr(2)');print(pg.evaluate('G.save.cash+" "+JSON.stringify(G.save.cars[0])'))
    pg.evaluate("G.save.cash=2e6;G.save.bosses=8;");pg.click('[data-v=style]');pg.evaluate('fr(2)');pg.click('[data-k=kit][data-v="3"]');pg.click('[data-k=spoiler][data-v="4"]');pg.click('[data-k=wheels][data-v="6"]');pg.click('[data-k=ride][data-v="1"]');shot('b6',50)
    pg.click('[data-a=fit]');pg.click('[data-v=paint]');pg.evaluate("document.querySelector('[data-k=paint][data-v=\"#7a2bd6\"]').click();document.querySelector('[data-k=vinyl][data-v=\"7\"]').click();document.querySelector('[data-a=fit]').click()");shot('b7',40)
    pg.click('[data-v=dealer]');pg.evaluate("G.garage.di=14;G.garage.open('dealer')");shot('b8',90)
    pg.evaluate("for(const i of [4,6,14,16,10]){G.garage.di=i;G.garage.act('buycar','','')}");settle(300);pg.evaluate("G.garage.sel=3;G.garage.open('show')");shot('b9',90)
    pg.evaluate("G.garage.sel=0;G.save.cur=0;G.save.bosses=0;G.garage.act('drive','','')");settle(1500,5);shot('b10',40);print(pg.evaluate('st()'));pg.evaluate("G.ui.mapScreen()");shot('b11',2);pg.click('[data-v=ledger]');shot('b12',2)
session(f);grid(['b%d'%i for i in range(1,13)],'/tmp/grid.jpg',3,2400)
