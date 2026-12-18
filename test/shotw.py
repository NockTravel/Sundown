import sys
from playwright.sync_api import sync_playwright
src=sys.argv[1]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--allow-file-access-from-files'])
    pg=b.new_page(viewport={'width':1280,'height':720});pg.set_default_timeout(240000)
    seen=set()
    pg.on('console',lambda m:(m.text[:80] in seen or seen.add(m.text[:80]) or print('LOG',m.text[:700])) if m.type in('error','warning') and 'GPU stall' not in m.text and 'outsideRenderPass' not in m.text else None);pg.on('pageerror',lambda e:print('ERR',e,e.stack[:600]))
    open('/tmp/w.html','w').write('<!doctype html><meta charset=utf-8><body style="margin:0"><script src="file://'+src+'"></script>');pg.goto('file:///tmp/w.html');pg.wait_for_function("document.title=='ready'")
    for i in range(2,len(sys.argv),2):
        pg.evaluate(sys.argv[i+1]);print(sys.argv[i],pg.title());pg.screenshot(path=sys.argv[i],type='jpeg',quality=85)
    b.close()
