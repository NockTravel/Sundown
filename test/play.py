import sys,time
from playwright.sync_api import sync_playwright
H='''
window.__still=true; window.G=window.__sd;G.autoQ=false; window.now=performance.now();
window.fr=(n=1,ms=33)=>{for(let i=0;i<n;i++){now+=ms;G.frame(now);}};
// advance the sim without drawing
window.adv=(sec,drive=true)=>{const V=G.view,r=V.render;V.render=()=>{};const D=G.ctl.read.bind(G.ctl);if(drive)G.ctl.read=()=>{const p=G.player;const R=G.race;const o={steer:0,gas:1,brake:0,hand:false,nitro:false,up:false,down:false,use:!!p.item||false};if(R&&R.phase==='go'){if(!window.AD||window.AD.r!==R){const a=R.auto?R.auto.call(R):null;window.AD={r:R,a};a.target=999;a.useNos=true;a.skill=window.SK||1.2;}const a=window.AD.a;Object.assign(o,a.think(1/120,[]));if(p.v.manual)o.up=p.v.rpm/p.v.s.red>.93;}else if(G.mission||G.state==='roam'||G.police.on){if(window.FOL)Object.assign(o,window.FOL.think(1/120,[]));}return o;};
 const t=Math.ceil(sec*30);for(let i=0;i<t;i++){now+=33.34;G.frame(now);if(window.stopIf&&window.stopIf())break;}V.render=r;G.ctl.read=D;};
window.st=()=>{const v=G.player.v,R=G.race;return JSON.stringify({s:G.state,fz:G.frozen,pz:G.paused,kmh:Math.round(v.speed*3.6),t:R?+R.t.toFixed(1):0,ph:R&&R.phase,pl:G.player.place,lap:G.player.f&&G.player.f.lap,d:G.player.f&&Math.round(G.player.f.dist),sc:Math.round(G.player.score),hp:Math.round(v.hp),cops:G.police.cops.length,heat:+G.police.heat.toFixed(1),cash:G.save.cash,x:Math.round(v.x),z:Math.round(v.z),calls:G.view.r.info.render.calls,tri:Math.round(G.view.r.info.render.triangles/1000)+'k'})};
'''
def session(fn,w=1280,h=720,touch=False,quiet=False):
    with sync_playwright() as p:
        b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--allow-file-access-from-files'])
        c=b.new_context(viewport={'width':w,'height':h},has_touch=touch,is_mobile=touch);pg=c.new_page();pg.set_default_timeout(280000);seen=set()
        def lg(m):
            t=m.text[:600]
            if m.type in('error','warning') and 'GPU stall' not in t and 'RenderPass' not in t and t[:90] not in seen: seen.add(t[:90]);print('LOG',t)
        pg.on('console',lg);pg.on('pageerror',lambda e:print('ERR',e,(e.stack or '')[:700]))
        pg.goto('file:///home/claude/sundown/index.html');pg.wait_for_function('window.__sd&&window.__sd.state=="menu"');pg.evaluate(H)
        ev=lambda js:pg.evaluate('()=>{'+js+'}')
        def shot(n,fr=2): pg.evaluate(f'fr({fr})');pg.screenshot(path=f'/tmp/{n}.jpg',type='jpeg',quality=84)
        def settle(ms=1300,n=4):
            for _ in range(n): pg.wait_for_timeout(ms//n);pg.evaluate('fr(1)')
        def talk():
            for _ in range(14):
                if not pg.evaluate("document.getElementById('talk').className=='on'"): break
                pg.wait_for_timeout(200);pg.keyboard.press('Enter');
        fn(pg,ev,shot,settle,talk);b.close()
def grid(ns,out,cols=2,w=1920):
    from PIL import Image
    ims=[Image.open(f'/tmp/{n}.jpg') for n in ns];W,H_=ims[0].size;R=(len(ims)+cols-1)//cols;o=Image.new('RGB',(W*cols,H_*R))
    for i,m in enumerate(ims):o.paste(m.resize((W,H_)),((i%cols)*W,(i//cols)*H_))
    o.resize((w,int(w*H_*R/(W*cols)))).save(out,quality=86)
