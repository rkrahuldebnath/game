# Builds the hatchback GLB, wrap textures and preview renders. Model frame: +Z nose, +X car's left, origin = chassis centre.
import numpy as np, json, struct, io
from PIL import Image, ImageDraw, ImageFont
D='assets/vehicles/sports_hatchback/'
TAN,BLK,WHT,DTAN=(196,160,110),(14,14,16),(236,236,232),(150,116,72)
def font(s):
    try: return ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-BoldOblique.ttf',s)
    except OSError: return ImageFont.load_default(s)
def word(d,x,y,s,sub=True):
    d.text((x,y),'SPORTS',font=font(s),fill=WHT,anchor='mm')
    if sub: d.text((x+s*.6,y+s*.7),'COMBO WRAP',font=font(s//4),fill=WHT,anchor='mm')
def arcs(d,box,a,b):
    x0,y0,x1,y1=box
    for k,(c,w) in enumerate([(BLK,46),(WHT,22),(DTAN,34)]):
        o=k*42; d.arc((x0-o,y0-o,x1+o,y1+o),a,b,fill=c,width=w)
def side(flip):
    im=Image.new('RGB',(2048,512),TAN); d=ImageDraw.Draw(im)
    d.ellipse((440,90,1640,640),fill=BLK); arcs(d,(440,90,1640,640),120,250); arcs(d,(560,-260,1700,420),10,120)
    d.polygon([(1500,0),(1640,0),(1900,420),(1760,420)],fill=BLK)
    if flip: im=im.transpose(Image.FLIP_LEFT_RIGHT)
    word(ImageDraw.Draw(im),1024,300,120); return im
atlas=Image.new('RGB',(2048,2048),TAN)
atlas.paste(side(False),(0,0)); atlas.paste(side(True),(0,512))
top=Image.new('RGB',(2048,512),TAN); d=ImageDraw.Draw(top)   # u: rear -> nose
d.ellipse((330,25,1270,487),fill=DTAN); d.ellipse((420,75,1200,437),fill=WHT); d.ellipse((470,85,1210,430),fill=BLK)
d.ellipse((650,165,1050,350),fill=WHT); d.ellipse((670,185,1070,345),fill=BLK)
d.polygon([(1500,130),(2048,190),(2048,322),(1500,382)],fill=BLK)
for y in (105,407): d.line([(1480,y),(2000,256+(y-256)//3)],fill=WHT,width=22)
t=Image.new('RGBA',(300,90)); word(ImageDraw.Draw(t),150,45,58,False); t=t.rotate(90,expand=True); top.paste(t,(1680,106),t)
atlas.paste(top,(0,1024))
for i,label in enumerate([True,False]):   # rear, front
    im=Image.new('RGB',(1024,512),TAN); d=ImageDraw.Draw(im)
    if label: d.ellipse((90,120,934,390),fill=BLK); word(d,512,250,90)
    else: d.polygon([(250,0),(774,0),(900,512),(124,512)],fill=BLK)
    atlas.paste(im,(i*1024,1536))
atlas.save(D+'textures/body_wrap.png',optimize=True)
for n,c in [('normal',(128,128,255)),('roughness',(82,)*3),('metallic',(90,)*3)]: Image.new('RGB',(8,8),c).save(D+f'textures/body_{n}.png')

MATS={'paint':((1,1,1,1),.3,.35),'glass':((.05,.08,.1,.45),.08,.2),'black':((.012,.012,.014,1),.7,.1),'chrome':((.55,.58,.6,1),.28,.9),
 'tyre':((.01,.01,.01,1),.95,0),'headlight':((.9,.9,.8,1),.2,0),'brakelight':((.45,.01,.01,1),.3,0),'interior':((.05,.05,.055,1),.85,0)}
parts={}  # node -> material -> [pos,uv]
def tri(node,mat,pts,out=None,region=None):
    p=np.array(pts,float); n=np.cross(p[1]-p[0],p[2]-p[0])
    if np.linalg.norm(n)<1e-7: return
    if out is not None and n@(p.mean(0)-out)<0: p=p[::-1]; n=-n
    uv=np.zeros((3,2))
    if mat=='paint':
        n=n/np.linalg.norm(n); x,y,z=p.T; u=(z+2.05)/4.1
        if abs(n[0])>.6: left=n[0]>0; uv[:]=np.c_[1-u if left else u, (0 if left else .25)+np.clip((.9-y)/1.5,0,1)*.25]
        elif abs(n[2])>.75: rear=n[2]<0; uv[:]=np.c_[(0 if rear else .5)+np.clip(((-x if rear else x)+1)/2,0,.999)*.5, .75+np.clip((.9-y)/1.5,0,.999)*.25]
        else: uv[:]=np.c_[u,.5+np.clip((x+1)/2,0,1)*.25]
    b=parts.setdefault(node,{}).setdefault(mat,[[],[]]); b[0]+=list(p); b[1]+=list(uv)
def quad(node,mat,a,b,c,d,out=None): tri(node,mat,[a,b,c],out); tri(node,mat,[a,c,d],out)
def box(mat,size,c,node='Body'):
    s=np.array(size)/2; c=np.array(c,float)
    for ax in range(3):
        for sg in (-1,1):
            q=[]
            for i,j in [(-1,-1),(1,-1),(1,1),(-1,1)]:
                v=np.zeros(3); v[ax]=sg; v[(ax+1)%3]=i; v[(ax+2)%3]=j; q.append(c+v*s)
            quad(node,mat,*q,out=c)
def cyl(node,mat,r,w,n=20,c=(0,0,0),r2=None):
    c=np.array(c,float); r2=r if r2 is None else r2
    ring=lambda a,x,rr: c+[x,rr*np.cos(a),rr*np.sin(a)]
    for i in range(n):
        a,b=2*np.pi*i/n,2*np.pi*(i+1)/n
        quad(node,mat,ring(a,-w/2,r),ring(b,-w/2,r),ring(b,w/2,r),ring(a,w/2,r),out=c)
        for x in (-w/2,w/2):
            quad(node,mat,ring(a,x,r2),ring(b,x,r2),ring(b,x,r),ring(a,x,r),out=c)
def interp(z,table): return np.interp(z,[r[0] for r in table],[r[1] for r in table])
W=[(-2.05,.84),(-1.7,.97),(1.2,.98),(1.75,.9),(2.05,.72)]
TOP=[(-2.05,.12),(-1.8,.24),(.85,.16),(1.6,-.02),(2.05,-.2)]
def section(z):
    w,t=interp(z,W),interp(z,TOP); bot=-.56 if abs(z)<1.9 else -.45
    for zw in (1.42,-1.43):
        if abs(z-zw)<.53: bot=max(bot,-.47+np.sqrt(.53**2-(z-zw)**2))
    mid=max(bot+.05,-.15); hi=max(mid+.02,t-.08)
    half=[(w*.93,bot),(w,mid),(w*.97,hi),(w*.84,t),(0,t+.035)]
    return [np.array([x,y,z]) for x,y in half]+[np.array([-x,y,z]) for x,y in half[-2::-1]]
zs=np.unique(np.r_[np.linspace(-2.05,2.05,58),-1.7,.85])
for z0,z1 in zip(zs,zs[1:]):
    a,b=section(z0),section(z1); mid=np.array([0,-.2,(z0+z1)/2])
    for i in range(len(a)-1):
        if i in (3,4) and -1.7<=z0 and z1<=.86: continue   # open cabin floor/deck
        quad('Body','paint',a[i],a[i+1],b[i+1],b[i],mid)
    quad('Body','black',a[0],b[0],b[-1],a[-1],mid+[0,.5,0])
for z in (-2.05,2.05):
    s=section(z); c=np.mean(s,0)
    for i in range(len(s)): tri('Body','paint',[c,s[i],s[(i+1)%len(s)]],np.array([0,c[1],0]))
# Greenhouse: (z, belt half-width, belt y)
base=[(.9,.86,.15),(-1.98,.82,.2)]; roof=[(.02,.7,.84),(-1.62,.7,.83)]
P=lambda r,sg: np.array([sg*r[1],r[2],r[0]])
cc=np.array([0,.4,-.6])
quad('Body','glass',P(base[0],1),P(base[0],-1),P(roof[0],-1),P(roof[0],1),cc)
quad('Body','glass',P(base[1],1),P(base[1],-1),P(roof[1],-1),P(roof[1],1),cc)
quad('Body','paint',P(roof[0],1),P(roof[0],-1),P(roof[1],-1),P(roof[1],1),cc)
def beam(a,b,mat='paint',w=.07):
    a,b=np.array(a),np.array(b); d=(b-a)/np.linalg.norm(b-a); u=np.cross(d,[1,0,0]); u/=np.linalg.norm(u); v=np.cross(d,u)
    r=lambda p:[p+(u*i+v*j)*w/2 for i,j in [(-1,-1),(1,-1),(1,1),(-1,1)]]
    A,B=r(a),r(b)
    for i in range(4): quad('Body',mat,A[i],A[(i+1)%4],B[(i+1)%4],B[i],(a+b)/2)
for sg in (1,-1):
    quad('Body','glass',P(base[0],sg),P(base[1],sg),P(roof[1],sg),P(roof[0],sg),cc)
    beam(P(base[0],sg),P(roof[0],sg)); beam(P(roof[0],sg),P(roof[1],sg)); beam(P(roof[1],sg),P(base[1],sg),w=.16); beam(P(base[0],sg),P(base[1],sg),'black',.05)
    beam([sg*.875,.17,-.35],[sg*.71,.84,-.4],'black',.08)
    box('black',[.14,.05,.08],[sg*.95,.17,.72]); box('chrome',[.2,.13,.14],[sg*1.08,.23,.7])
    for z in (.02,-.75): box('black',[.03,.04,.17],[sg*.985,.02,z])
    box('headlight',[.36,.11,.08],[sg*.5,-.13,2.04]); box('headlight',[.14,.09,.06],[sg*.58,-.39,2.05])
    box('brakelight',[.15,.34,.09],[sg*.73,.03,-2.05])
    for zw,nm in ((1.42,'F'),(-1.43,'R')):
        n='Wheel_'+nm+('L' if sg>0 else 'R')
        cyl(n,'tyre',.43,.28,22,r2=.3); cyl(n,'chrome',.3,.26,22,r2=.25); cyl(n,'black',.2,.06,16,r2=.04); cyl(n,'chrome',.08,.3,10,r2=0)
        for k in range(10):
            a=2*np.pi*k/10
            for h in np.linspace(.08,.25,4): box('chrome',[.03,.055,.055],[sg*.12,h*np.cos(a),h*np.sin(a)],n)
box('black',[.95,.2,.08],[0,-.14,2.04]); box('chrome',[1.0,.025,.03],[0,-.07,2.09]); box('black',[1.2,.17,.1],[0,-.39,2.03]); box('black',[1.5,.2,.1],[0,-.42,-2.04])
box('black',[1.3,.06,.28],[0,.84,-1.72]); box('brakelight',[.3,.03,.03],[0,.83,-1.87])
box('black',[.3,.04,.3],[0,-.6,.6]); box('chrome',[.09,.09,2.6],[-.2,-.6,-.4]); box('chrome',[.5,.14,.32],[-.45,-.54,-1.75]); box('chrome',[.11,.11,.2],[-.6,-.5,-2.05]); box('black',[.8,.12,.6],[0,-.57,-.9])
box('interior',[1.75,.06,2.6],[0,-.45,-.45]); box('interior',[1.76,.2,.34],[0,.07,.68]); box('black',[.34,.2,.03],[0,.1,.5])
for sg in (1,-1):
    box('interior',[.52,.14,.5],[sg*.42,-.3,-.3]); box('interior',[.52,.65,.14],[sg*.42,0,-.6]); box('interior',[.26,.18,.1],[sg*.42,.43,-.62])
    box('interior',[.06,.55,2.4],[sg*.9,-.13,-.5])
box('interior',[1.5,.55,.16],[0,-.2,-1.25]); box('black',[.3,.11,.05],[0,.66,.04])
# Steering wheel, local origin so it can spin about its own Z axis (right-hand drive).
for k in range(24):
    a,b=2*np.pi*k/24,2*np.pi*(k+1)/24
    R=lambda t,r,z: np.array([r*np.cos(t),r*np.sin(t),z])
    for r0,z0,r1,z1 in [(.19,-.02,.19,.02),(.15,-.02,.15,.02),(.15,-.02,.19,-.02),(.15,.02,.19,.02)]:
        quad('SteeringWheel','black',R(a,r0,z0),R(b,r0,z0),R(b,r1,z1),R(a,r1,z1))
box('black',[.32,.04,.03],[0,0,0],'SteeringWheel'); box('black',[.04,.16,.03],[0,-.08,0],'SteeringWheel'); box('chrome',[.07,.06,.04],[0,0,0],'SteeringWheel')
PIV={'SteeringWheel':[-.42,.16,.34]}
for nm,z in (('F',1.42),('R',-1.43)): PIV['Wheel_'+nm+'L']=[.91,-.45,z]; PIV['Wheel_'+nm+'R']=[-.91,-.45,z]

# --- GLB export ---
bin_=bytearray(); views=[]; acc=[]
def view(b):
    while len(bin_)%4: bin_.append(0)
    views.append({'buffer':0,'byteOffset':len(bin_),'byteLength':len(b)}); bin_.extend(b); return len(views)-1
def accessor(a,t):
    a=a.astype('<f4'); acc.append({'bufferView':view(a.tobytes()),'componentType':5126,'count':len(a),'type':t,'min':a.min(0).tolist(),'max':a.max(0).tolist()}); return len(acc)-1
nodes=[];meshes=[];names=list(MATS)
for node,ms in parts.items():
    prims=[]
    for m,(p,uv) in ms.items():
        p=np.array(p); f=p.reshape(-1,3,3); n=np.cross(f[:,1]-f[:,0],f[:,2]-f[:,0]); n/=np.linalg.norm(n,axis=1)[:,None]
        at={'POSITION':accessor(p,'VEC3'),'NORMAL':accessor(np.repeat(n,3,0),'VEC3')}
        if m=='paint': at['TEXCOORD_0']=accessor(np.array(uv),'VEC2')
        prims.append({'attributes':at,'material':names.index(m)})
    nodes.append({'name':node,'mesh':len(meshes),'translation':PIV.get(node,[0,0,0])}); meshes.append({'primitives':prims})
mats=[]
for n,(c,r,mt) in MATS.items():
    m={'name':n,'doubleSided':n!='glass','pbrMetallicRoughness':{'baseColorFactor':c,'roughnessFactor':r,'metallicFactor':mt}}
    if n=='paint': m['pbrMetallicRoughness']['baseColorTexture']={'index':0}
    if n=='glass': m['alphaMode']='BLEND'
    if n=='headlight': m['emissiveFactor']=[.5,.45,.3]
    mats.append(m)
buf=io.BytesIO(); atlas.save(buf,'PNG',optimize=True)
g={'asset':{'version':'2.0'},'scene':0,'scenes':[{'nodes':list(range(len(nodes)))}],'nodes':nodes,'meshes':meshes,'materials':mats,
 'images':[{'bufferView':view(buf.getvalue()),'mimeType':'image/png'}],'textures':[{'source':0}],'accessors':acc,'bufferViews':views,'buffers':[{'byteLength':0}]}
while len(bin_)%4: bin_.append(0)
g['buffers'][0]['byteLength']=len(bin_); j=json.dumps(g).encode(); j+=b' '*(-len(j)%4)
open(D+'sports_hatchback.glb','wb').write(struct.pack('<4sII',b'glTF',2,28+len(j)+len(bin_))+struct.pack('<I4s',len(j),b'JSON')+j+struct.pack('<I4s',len(bin_),b'BIN\0')+bin_)
print('triangles',sum(len(v[0]) for m in parts.values() for v in m.values())//3)
