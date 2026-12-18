from play import *
def f(pg,ev,shot,settle,talk):
    shot('t1',3);pg.tap('[data-a=new]');settle();pg.evaluate('adv(6)');shot('t2');pg.evaluate('G.skipIntro()');settle(1500,6);shot('t3',3);talk();settle(300);pg.evaluate("document.querySelector('[data-a=starter]').click()");settle(500);shot('t4',40);pg.evaluate("G.garage.act('tab','','perf')");shot('t5',2);pg.evaluate("G.garage.act('drive','','')");settle(1400);shot('t6',3);pg.evaluate('G.ui.mapScreen()');shot('t7',2);pg.evaluate("G.ui.act('ev','','n_neon')");shot('t8',2)
session(f,844,390,True);grid(['t%d'%i for i in range(1,9)],'/tmp/gridt.jpg',2,1700)
