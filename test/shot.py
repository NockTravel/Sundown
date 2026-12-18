import sys,json
from playwright.sync_api import sync_playwright
# usage: shot.py out.png 'js'
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--allow-file-access-from-files'])
    pg=b.new_page(viewport={'width':1600,'height':1000});pg.on('console',lambda m:print('LOG',m.text[:400]) if m.type in('error','warning') and 'GPU stall' not in m.text else None);pg.on('pageerror',lambda e:print('ERR',e))
    pg.goto('file:///home/claude/sundown/test/car.html');pg.wait_for_function("document.title=='ready'")
    for i in range(1,len(sys.argv),2):
        pg.evaluate(sys.argv[i+1]);print(pg.title(),pg.evaluate('window.tri'));pg.screenshot(path=sys.argv[i],type='jpeg',quality=88)
    b.close()
