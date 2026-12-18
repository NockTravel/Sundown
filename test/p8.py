from play import *
def f(pg,ev,shot,settle,talk):
    pg.tap('[data-a=new]');settle();c=pg.context.new_cdp_session(pg)
    R=lambda s:pg.evaluate("(s)=>{const r=document.querySelector(s).getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]}",s)
    T=lambda ty,pts:c.send('Input.dispatchTouchEvent',{'type':ty,'touchPoints':[{'x':x,'y':y,'id':i} for x,y,i in pts]})
    S=lambda t:print(t,pg.evaluate("(()=>{const o=G.ctl.read(.016,10);return JSON.stringify({st:+o.steer.toFixed(2),gas:o.gas,br:o.brake,h:o.hand,n:o.nitro})})()"))
    S('idle');g=R('.gas');h=R('.hand');b=R('.brake');n=R('.nos')
    T('touchStart',[(120,170,1)]);S('left thumb high up');T('touchMove',[(75,185,1)]);S('slid left')
    T('touchStart',[(75,185,1),(g[0],g[1],2)]);S('+gas');mid=((g[0]+h[0])/2,(g[1]+h[1])/2);T('touchMove',[(75,185,1),(mid[0],mid[1],2)]);S('rolled between gas and drift');shot('u1',25)
    T('touchMove',[(330,250,1),(b[0],b[1],2)]);S('slid far right, thumb to brake');T('touchMove',[(300,250,1),(b[0],b[1],2)]);S('back 30px');T('touchEnd',[]);S('lifted')
    T('touchStart',[(200,300,1),(g[0],g[1],2),(n[0],n[1],3)]);pg.evaluate('adv(3,false)');S('gas+nos');shot('u2',2);print(pg.evaluate('st()'));T('touchEnd',[])
session(f,844,390,True);grid(['u1','u2'],'/tmp/gridt.jpg',1,1300)
