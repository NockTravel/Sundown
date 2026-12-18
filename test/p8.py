from play import *
# every on-screen control, on every phone shape, in the modes that change the buttons
OK=[0,0]
def f(pg,ev,shot,settle,talk,nm='',port=False):
    pg.evaluate("G.ui.act('new','','')");settle(700);c=pg.context.new_cdp_session(pg)
    pg.evaluate("G.save.stage=1;G.save.cars=[{...G.player.b,armour:1,weapon:1}];G.save.cur=0;G.save.seen=['roam1','firstcop'];G.frozen=false;G.ui.show('');0")
    T=lambda ty,pts:c.send('Input.dispatchTouchEvent',{'type':ty,'touchPoints':[{'x':x,'y':y,'id':i} for x,y,i in pts]})
    V=pg.viewport_size
    def rd(): return pg.evaluate("(()=>{const o=G.ctl.read(.016,10);return {st:o.steer,g:o.gas,b:o.brake,h:o.hand,n:o.nitro,u:!!o.up,d:!!o.down,f:!!o.use}})()")
    def ck(t,v):
        OK[0 if v else 1]+=1
        if not v: print('FAIL',nm,t,rd())
    for mode,eid in [('race','n_neon'),('drag','n_ocean'),('death','n_iron'),('manual','n_neon')]:
        pg.evaluate("([id,m])=>{G.save.opt.manual=m==='manual';G.ui.show('');G.frozen=false;G.state='roam';G.enterEvent(G.evBy(id));}",[eid,mode]);settle(1300);talk();pg.evaluate("G.race.t=-.01");pg.evaluate("fr(3)")
        B=pg.evaluate("Object.fromEntries([...document.querySelectorAll('#touch [data-t]')].map(b=>{const r=b.getBoundingClientRect();return [b.dataset.t,r.width?[r.left+r.width/2,r.top+r.height/2,r.width/2]:null]}))");P=pg.evaluate("(()=>{const r=document.querySelector('.t-steer').getBoundingClientRect();return[r.left+82,r.top+82,82]})()")
        vis={k:v for k,v in B.items() if v};L=list(vis.items())+[('stick',P)]
        for i in range(len(L)):
            x,y,r=L[i][1];ck(f'{mode} {L[i][0]} on screen',x-r>=0 and x+r<=V['width'] and y+r<=V['height'] and y-r>=56)
            for j in range(i): a=L[j][1];import math;ck(f'{mode} {L[i][0]}/{L[j][0]} apart',math.hypot(x-a[0],y-a[1])>(r+a[2])*.98)
        s=(P[0],P[1]);pg.evaluate('G.ctl.flush()');T('touchStart',[(*s,1)]);T('touchMove',[(s[0],s[1]-45,1)]);ck(mode+' up=go',rd()['g']>.9 and abs(rd()['st'])<.1)
        T('touchMove',[(s[0]-50,s[1]-30,1)]);q=rd();ck(mode+' go+left',q['g']>.5 and q['st']>.7);T('touchMove',[(s[0]+50,s[1]-6,1)]);q=rd();ck(mode+' sweep right keeps go',q['g']>.5 and q['st']<-.7)
        for k,key in [('hand','h'),('nitro','n'),('up','u'),('down','d'),('use','f')]:
            if k not in vis: continue
            x,y,_=vis[k];hold=(s[0],s[1]-45,1);T('touchMove',[hold]);rd();T('touchStart',[hold,(x,y,2)]);q=rd();ck(f'{mode} {k} while going',q[key] and q['g']>.9 and q['b']==0);T('touchEnd',[(x,y,2)]);rd();q=rd();ck(f'{mode} {k} lets go',not q[key] and q['g']>.9)
        T('touchMove',[(s[0],s[1]+50,1)]);q=rd();ck(mode+' down=brake',q['b']>.6 and q['g']==0);T('touchEnd',[]);q=rd();ck(mode+' lifted',q['g']==q['b']==q['st']==0)
        if mode=='drag':
            # a real run: hold go, tap Shift on the green
            x,y,_=vis['up'];hold=(s[0],s[1]-45,1);T('touchStart',[hold]);ck('land on Go half = go',rd()['g']>.9);g0=0;perf=0
            for _ in range(160):
                pg.evaluate('fr0=G.view.render;G.view.render=()=>{};fr(1);G.view.render=fr0;0');r=pg.evaluate("[G.player.v.rpm/G.player.v.s.red,G.player.v.gear,G.race.phase]")
                if r[2]!='go': break
                if r[0]>.92 and r[1]<5: T('touchStart',[hold,(x,y,2)]);pg.evaluate('G.view.render=()=>{};fr(1);G.view.render=fr0;0');T('touchEnd',[(x,y,2)])
            print(nm,'drag run: gear',r[1]+1,'phase',r[2],pg.evaluate("G.race.result?JSON.stringify(G.race.result.rows.map(x=>x.n+' '+x.v)):'' "));T('touchEnd',[]);ck('drag run shifted',r[1]>=3)
            pg.evaluate("G.race.noEnd=true;G.slowmo=0")
        else: T('touchStart',[(s[0]-20,s[1]-40,1)]+([(vis['hand'][0],vis['hand'][1],2)] if 'hand' in vis else []))
        if mode=='drag': T('touchStart',[(s[0],s[1]-45,1),(vis['up'][0],vis['up'][1],2)])
        shot(f'k_{nm}_{mode}',2);T('touchEnd',[])
for nm,w,h in [('land',844,390),('short',740,330),('port',390,780),('slim',360,640)]: session(lambda *a:f(*a,nm=nm),w,h,True)
print('checks passed',OK[0],'failed',OK[1])
from PIL import Image
def row(ns,H): 
    ims=[Image.open(f'/tmp/{n}.jpg') for n in ns];ims=[i.resize((int(i.width*H/i.height),H)) for i in ims];o=Image.new('RGB',(sum(i.width for i in ims)+10*len(ims),H));x=0
    for i in ims:o.paste(i,(x,0));x+=i.width+10
    return o
a=row(['k_land_race','k_land_drag'],390);b=row(['k_short_drag','k_land_death'],390);c=row(['k_port_race','k_port_drag','k_port_manual','k_slim_drag'],780);W=max(a.width,b.width,c.width);o=Image.new('RGB',(W,1580));o.paste(a,(0,0));o.paste(b,(0,400));o.paste(c,(0,800));o.save('/tmp/gridk.jpg',quality=86)
