# relief picture of the world with roads: mapimg.py out.jpg [x0 z0 x1 z1]
import json,sys,subprocess,numpy as np
from PIL import Image,ImageDraw,ImageFont
subprocess.run('cd /home/claude/sundown && npx esbuild test/mapimg.ts --bundle --platform=node --outfile=/tmp/mi.js --log-level=error && node /tmp/mi.js',shell=True,check=True)
d=json.load(open('/tmp/map.json'));S=d['S'];h=np.array(d['h'],dtype=np.float32).reshape(S,S);b=[float(v) for v in sys.argv[2:6]] or [-3000,-3000,3000,3000]
gy,gx=np.gradient(h,16);sh=np.clip(.75+(gx*-.6+gy*-.6)*1.1,.25,1.3);t=np.clip(h/300,0,1)[...,None]
c=np.where(h[...,None]<0,[40,80,130],(1-t)*np.array([95,125,70])+t*np.array([230,225,215]))*sh[...,None];im=Image.fromarray(np.clip(c,0,255).astype('uint8'))
W=1500;k=W/(b[2]-b[0]);H=int((b[3]-b[1])*k);im=im.transform((W,H),Image.AFFINE,((b[2]-b[0])/16/W,0,(b[0]+3000)/16,0,(b[3]-b[1])/16/H,(b[1]+3000)/16),Image.BILINEAR);g=ImageDraw.Draw(im);f=ImageFont.load_default(15);P=lambda x,z:((x-b[0])*k,(z-b[1])*k)
col={'highway':(255,230,150),'express':(150,230,255),'street':(235,235,235),'lane':(255,255,255),'dirt':(240,160,100),'track':(255,130,120),'strip':(200,200,200),'arena':(255,150,80)}
for r in d['roads']:
    p=[P(a[0],a[1]) for a in r['p']];p+=p[:1] if r['c'] else [];g.line(p,fill=col[r['k']],width=5 if r['k']=='highway' else 3)
    if k>.5:
        for a in r['p'][::12]:g.text(P(a[0],a[1]),str(int(a[2])),fill=(255,255,0),font=ImageFont.load_default(11))
    a=r['p'][len(r['p'])//3];x,y=P(a[0],a[1])
    if not(r['id'][0] in 'tm' and r['id'][1] in 'xz'):g.text((x+4,y),r['id'],fill=(0,0,0),font=f);g.text((x+3,y-1),r['id'],fill=(255,240,90),font=f)
for s in d['sites']:
    x,y=P(s[1],s[2]);g.rectangle((x-4,y-4,x+4,y+4),fill=(255,60,60) if s[3]=='barn' else (90,255,160));g.text((x+6,y-6),s[0],fill=(20,20,20),font=ImageFont.load_default(11))
im.save(sys.argv[1],quality=88)
