from play import *
import sys
def f(pg,ev,shot,settle,talk):
    pg.click('[data-a=new]');settle(400);pg.evaluate("G.save.stage=1;G.save.cars=[{...G.player.b,car:'raiden',engine:'rb26',tune:1,boost:0,gearbox:2,tyres:1,susp:2,brakes:1,weight:1,nitro:2,kit:2,spoiler:4,paint:'#274690',glow:'#19e0ff'},{...G.player.b,car:'outrider',engine:'ls3',tune:1,tyres:3,susp:3,brakes:1,kit:0,spoiler:0,hood:0,wheels:5,roof:4,ride:3,nitro:1,glow:'',vinyl:0}];G.save.cur=0;G.ui.show('');G.frozen=false;G.toRoam();")
    ids=pg.evaluate("[...G.list().map(x=>x.ev.id)].length&&(()=>{G.save.bosses=7;G.save.grade=4;G.save.nightWins=30;const l=G.list().map(x=>x.ev.id);return l.concat(['b8','b7','b6','b5','b4','b3','b2'])})()")
    only=sys.argv[1:] 
    for i in ids:
        if only and i not in only: continue
        pg.evaluate("""(id)=>{window.AD=null;window.stopIf=null;G.police.clear();G.ui.show('');G.frozen=false;G.save.seen.push('firstcop');
          const bo=window.BOSS=(window.BS||=G.constructor&&null);const m=G.list().find(x=>x.ev.id===id);}""",i)
        pg.evaluate("""(id)=>{const B=window.__bosses,b=B.find(x=>x.ev.id===id);const e=b?b.ev:(id==='d_cup'?window.__cup:G.evBy(id));G.clearEvent();G.save.cur=e.only?1:0;G.setCar({...G.save.cars[G.save.cur]});G.state='roam';G.enterEvent(e,b);}""",i)
        settle(1100);talk();pg.evaluate("window.stopIf=()=>G.race&&G.race.phase==='over'&&G.frozen;window.SK=1.1;")
        pg.evaluate("adv(3.7+14)");
        if i in ('n_iron','n_vice','d_redback','n_downhill','d_miami','n_wangan','b5','n_oldtown','d_hill','n_yard','d_fir','n_airfield'): shot('e_'+i,2)
        pg.evaluate("adv(330)")
        r=pg.evaluate("(()=>{const R=G.race;return R?JSON.stringify({t:+R.t.toFixed(0),len:Math.round(R.r.len),ph:R.phase,res:R.result&&{w:R.result.win,p:R.result.place,sc:Math.round(R.result.score)},riv:R.rivals.map(r=>(r.out?'x':'')+(r.done?'d':'')+Math.round(r.f.dist%1e5)).join(' '),d:Math.round(G.player.f.dist),tg:R.ev.target,nan:!isFinite(G.player.v.x)}):'none '+G.state})()")
        print(i,r);pg.evaluate("G.race&&(G.race.noEnd=true)")
session(f)
