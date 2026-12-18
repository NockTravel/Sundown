from play import *
def f(pg,ev,shot,settle,talk):
    shot('a1',3);pg.click('[data-a=new]');settle();print(pg.evaluate('st()'));pg.evaluate('adv(6)');shot('a2');print(pg.evaluate('st()'))
    pg.evaluate('adv(16)');shot('a3');print(pg.evaluate('st()'))
    pg.evaluate("window.stopIf=()=>G.race&&G.race.phase==='over'&&G.frozen;adv(90)");print(pg.evaluate('st()'));settle();shot('a4');talk();settle(1600);print(pg.evaluate('st()'));talk();settle(400);pg.evaluate("window.stopIf=null;fr(20)");shot('a5');print(pg.evaluate('st()'))
    pg.evaluate("window.stopIf=()=>G.race&&G.race.phase==='over'&&G.frozen;adv(40)");print(pg.evaluate('st()'));settle();talk();settle(600);pg.evaluate('window.stopIf=null;adv(9)');shot('a6');print(pg.evaluate('st()'))
session(f);grid(['a1','a2','a3','a4','a5','a6'],'/tmp/grid.jpg')
