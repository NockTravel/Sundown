from play import *
# every on-screen control, on every phone shape, in the modes that change the buttons
import math
OK=[0,0]
def gap(p,q):
    hx=(p[3]-p[2] if len(p)>3 else 0)+(q[3]-q[2] if len(q)>3 else 0);return math.hypot(max(0,abs(p[0]-q[0])-hx),p[1]-q[1])-p[2]-q[2]
def f(pg,ev,shot,settle,talk,nm='',cm=0):
    pg.evaluate("G.ui.act('new','','')");settle(700);c=pg.context.new_cdp_session(pg)
    pg.evaluate("G.save.stage=1;G.save.cars=[{...G.player.b,armour:1,weapon:1}];G.save.cur=0;G.save.seen=['roam1','firstcop'];G.frozen=false;G.save.opt.ctl=%d;G.ctl.setMode(%d);G.ctl.help=0;G.ui.show('');0"%(cm,cm))
    T=lambda ty,pts:c.send('Input.dispatchTouchEvent',{'type':ty,'touchPoints':[{'x':x,'y':y,'id':i} for x,y,i in pts]})
    V=pg.viewport_size
    def rd(): return pg.evaluate("(()=>{let o;for(let i=0;i<40;i++){const q=G.ctl.read(.016,10);o=o?{...q,up:o.up||q.up,down:o.down||q.down,use:o.use||q.use}:{...q}};return {st:o.steer,g:o.gas,b:o.brake,h:o.hand,n:o.nitro,u:!!o.up,d:!!o.down,f:!!o.use}})()")
    def ck(t,v):
        OK[0 if v else 1]+=1
        if not v: print('FAIL',nm,t,rd())
    for mode,eid in [('race','n_neon'),('drag','n_ocean'),('death','n_iron'),('manual','n_neon')]:
        pg.evaluate("([id,m])=>{G.save.opt.manual=m==='manual';G.ui.show('');G.frozen=false;G.state='roam';G.enterEvent(G.evBy(id));}",[eid,mode]);settle(1300);talk();pg.evaluate("G.race.t=-.01");pg.evaluate("fr(3)")
        B=pg.evaluate("Object.fromEntries([...document.querySelectorAll('#touch [data-t]')].map(b=>{const r=b.getBoundingClientRect();return [b.dataset.t,r.width?[r.left+r.width/2,r.top+r.height/2,r.width/2]:null]}))");P=pg.evaluate("(()=>{const r=document.querySelector('.t-steer').getBoundingClientRect();return[r.left+r.width/2,r.top+r.height/2,r.height/2,r.width/2]})()")
        vis={k:v for k,v in B.items() if v};L=list(vis.items())+[('stick',P)]
        for i in range(len(L)):
            x,y,r=L[i][1][:3];ck(f'{mode} {L[i][0]} on screen',x-(L[i][1]+[r])[3]>=0 and x+r<=V['width'] and y+r<=V['height'] and y-r>=56)
            for j in range(i): a=L[j][1];import math;ck(f'{mode} {L[i][0]}/{L[j][0]} apart',gap(L[i][1],a)>-1.5)
        s=(P[0],P[1]);pg.evaluate('G.ctl.flush()')
        if cm==2:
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
        else:
            W=(s[0]+12,s[1]-40);T('touchStart',[(*W,1)]);q=rd();ck(mode+' thumb down = straight',abs(q['st'])<.02 and q['b']==0 and q['g']==(1 if cm==1 else 0))
            T('touchMove',[(W[0]+62,W[1]+30,1)]);q=rd();ck(mode+' steer right',q['st']<-.9 and q['b']==0);T('touchMove',[(W[0]-30,W[1],1)]);T('touchMove',[(W[0]-62,W[1],1)]);ck(mode+' steer left',rd()['st']>.9);st=(W[0]-62,W[1],1)
            g=(vis['brake'][0],vis['brake'][1]);q0=(vis['gas'][0],vis['gas'][1]) if cm==0 else None
            T('touchStart',[st,(*g,2)]);q=rd();ck(mode+' brake while steering',q['b']>.6 and q['g']==0 and q['st']>.9);T('touchEnd',[(*g,2)]);ck(mode+' brake lets go',rd()['b']==0)
            if cm==0:
                T('touchStart',[st,(*q0,2)]);q=rd();ck(mode+' gas while steering',q['g']==1 and q['st']>.9)
                T('touchMove',[st,(min(V['width']-1,q0[0]+40),min(V['height']-1,q0[1]+50),2)]);ck(mode+' gas holds when thumb wanders',rd()['g']==1)
                for k,key in [('hand','h'),('nitro','n'),('up','u'),('down','d'),('use','f')]:
                    if k not in vis: continue
                    x,y,_=vis[k];T('touchMove',[st,(*q0,2)]);rd();T('touchMove',[st,(x,y,2)]);q=rd();ck(f'{mode} roll gas to {k}',q[key] and q['g']==1 and q['b']==0)
                T('touchMove',[st,(*g,2)]);q=rd();ck(mode+' roll to brake cuts gas',q['g']==0 and q['b']>.6)
                if 'hand' in vis: T('touchMove',[st,(*vis['hand'][:2],2)]);q=rd();ck(mode+' brake to drift: no gas',q['h'] and q['g']==0)
                T('touchEnd',[(*g,2)]);q=rd();ck(mode+' right thumb lifted',q['g']==q['b']==0 and not q['h'])
            else:
                for k,key in [('hand','h'),('nitro','n'),('up','u'),('down','d'),('use','f')]:
                    if k not in vis: continue
                    x,y,_=vis[k];T('touchStart',[st,(x,y,2)]);q=rd();ck(f'{mode} {k}',q[key] and q['g']==1);T('touchEnd',[(x,y,2)]);rd();ck(f'{mode} {k} lets go',not rd()[key])
            T('touchEnd',[]);q=rd();ck(mode+' all lifted',abs(q['st'])<.02 and q['b']==0)
            if mode=='drag':
                up=vis['up'][:2];f0=q0 or None;T('touchStart',[(*f0,2)] if f0 else []) if f0 else None;n=0
                for _ in range(200):
                    pg.evaluate('fr0=G.view.render;G.view.render=()=>{};fr(1);G.view.render=fr0;0');r=pg.evaluate("[G.player.v.rpm/G.player.v.s.red,G.player.v.gear,G.race.phase]")
                    if r[2]!='go': break
                    if r[0]>.92 and r[1]<5:
                        if f0: T('touchMove',[(*up,2)]);pg.evaluate('G.view.render=()=>{};fr(1);G.view.render=fr0;0');T('touchMove',[(*f0,2)])
                        else: T('touchStart',[(*up,2)]);pg.evaluate('G.view.render=()=>{};fr(1);G.view.render=fr0;0');T('touchEnd',[])
                ck('one thumb drag run',r[1]>=3);f0 and T('touchEnd',[]);pg.evaluate("G.race.noEnd=true;G.slowmo=0")
            T('touchStart',[(s[0],s[1],1)]);T('touchMove',[(s[0]-35,s[1],1)]);T('touchStart',[(s[0]-35,s[1],1),(*(q0 or g),2)])
        shot(f'k{cm}_{nm}_{mode}',2);T('touchEnd',[])
import sys
for cm in [int(c) for c in (sys.argv[1] if len(sys.argv)>1 else '012')]:
    for nm,w,h in [('land',844,390),('short',740,330),('port',390,780),('slim',360,640)]: session(lambda *a:f(*a,nm=nm,cm=cm),w,h,True)
    print('style',cm,'passed',OK[0],'failed',OK[1],flush=True)
