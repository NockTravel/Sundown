from play import *
# the place-name prompt belongs to free roam only, and nothing may sit over the touch buttons in a race or job
def f(pg,ev,shot,settle,talk,nm=''):
    pg.evaluate("G.ui.act('new','','')");settle(700)
    pg.evaluate("G.save.stage=1;G.save.cars=[{...G.player.b,armour:1,weapon:1}];G.save.cur=0;G.save.seen=['roam1','firstcop'];G.frozen=false;G.ui.show('');0")
    P="(()=>{const e=document.querySelector('.prompt');return [getComputedStyle(e).display!=='none',e.innerText]})()"
    COV="""(()=>{const bad=[];for(const b of document.querySelectorAll('#touch [data-t],#touch [data-a]')){const r=b.getBoundingClientRect();if(!r.width)continue;for(const [a,c] of [[.5,.5],[.2,.5],[.8,.5],[.5,.2],[.5,.8]]){const e=document.elementFromPoint(r.left+r.width*a,r.top+r.height*c);if(e&&e!==b&&!b.contains(e)&&!e.closest('#touch')&&!e.matches('canvas#c,html,body'))bad.push((b.dataset.t||b.dataset.a)+' under '+(e.id||e.className||e.tagName))}}return [...new Set(bad)]})()"""
    n=0
    for id in ['n_neon','n_ocean','n_iron','job']:
        pg.evaluate("G.toRoam();0");settle(600);talk();pg.evaluate("G.frozen=false;G.save.pos=undefined;0")
        pg.evaluate("(()=>{const s=G.explore.sites.find(q=>q.k==='dealer');G.player.place3(s.tx,s.tz,s.rot);fr(3)})()")
        a=pg.evaluate(P);assert a[0],('no prompt in roam',a);c=pg.evaluate(COV);assert not c,(nm,'roam',c)
        if id=='job': pg.evaluate("G.startMission(window.__missions[0]);0")
        else: pg.evaluate("G.enterEvent(G.evBy('%s'));0"%id)
        settle(1500);talk();pg.evaluate("if(G.race)G.race.t=-.01;fr(5);0")
        b=pg.evaluate(P);c=pg.evaluate(COV);print(nm,id,pg.evaluate('G.state'),'roam prompt:',a[1].strip(),'| in event visible:',b[0],'| covered:',c);assert not b[0] and not c;n+=1
        shot(f'pr_{nm}_{id}',1)
for nm,w,h in [('land',844,390),('port',390,780)]: session(lambda *a:f(*a,nm=nm),w,h,True)
print('ok')
