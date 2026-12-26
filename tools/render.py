# Renders preview PNGs by reading the exported GLB back from disk.
import numpy as np, json, struct, io
from PIL import Image
D='assets/vehicles/sports_hatchback/'
raw=open(D+'sports_hatchback.glb','rb').read(); n=struct.unpack_from('<I',raw,12)[0]; g=json.loads(raw[20:20+n]); B=raw[28+n:]
def data(v): v=g['bufferViews'][v]; return B[v['byteOffset']:v['byteOffset']+v['byteLength']]
def arr(i): a=g['accessors'][i]; return np.frombuffer(data(a['bufferView']),'<f4').reshape(a['count'],-1)
tex=np.array(Image.open(io.BytesIO(data(g['images'][0]['bufferView']))).convert('RGB'))/255
tris=[]
for nd in g['nodes']:
    for p in g['meshes'][nd['mesh']]['primitives']:
        a=p['attributes']; P=arr(a['POSITION'])+nd['translation']; N=arr(a['NORMAL']); U=arr(a['TEXCOORD_0']) if 'TEXCOORD_0' in a else None
        m=g['materials'][p['material']]; c=np.array(m['pbrMetallicRoughness']['baseColorFactor'])
        for i in range(0,len(P),3): tris.append((P[i:i+3],N[i],None if U is None else U[i:i+3],c[:3]**(1/2.2),c[3]))
def render(name,eye,at,persp=False,scale=190,W=900,H=600,up=(0,1,0)):
    eye,at=np.array(eye,float),np.array(at,float); f=at-eye; f/=np.linalg.norm(f); r=np.cross(f,up); r/=np.linalg.norm(r); u=np.cross(r,f)
    img=np.full((H,W,3),.62 if persp else .2); zb=np.full((H,W),1e9)
    for P,N,U,col,al in sorted(tris,key=lambda t:t[4]<1):
        v=(P-eye)@np.c_[r,u,f]
        if persp and v[:,2].min()<.05: continue
        k=(W*.6/v[:,2]) if persp else np.full(3,scale)
        x=W/2+v[:,0]*k; y=H/2-v[:,1]*k; iz=1/v[:,2] if persp else np.ones(3)
        x0,x1=int(max(x.min(),0)),int(min(x.max()+1,W-1)); y0,y1=int(max(y.min(),0)),int(min(y.max()+1,H-1))
        den=(y[1]-y[2])*(x[0]-x[2])+(x[2]-x[1])*(y[0]-y[2])
        if x1<x0 or y1<y0 or abs(den)<1e-9: continue
        X,Y=np.meshgrid(np.arange(x0,x1+1),np.arange(y0,y1+1))
        a=((y[1]-y[2])*(X-x[2])+(x[2]-x[1])*(Y-y[2]))/den; b=((y[2]-y[0])*(X-x[2])+(x[0]-x[2])*(Y-y[2]))/den; w=np.stack([a,b,1-a-b],-1)
        inside=(w>=-1e-6).all(-1)
        z=1/(w@iz) if persp else w@v[:,2]
        m=inside&(z<zb[Y,X])
        if not m.any(): continue
        light=.55+.45*abs(N@np.array([.35,.8,.48]))
        if U is not None:
            q=(w[m]*iz)/(w[m]@iz)[:,None]; uv=q@U; c=tex[(uv[:,1].clip(0,1)*2047).astype(int),(uv[:,0].clip(0,1)*2047).astype(int)]
        else: c=col
        img[Y[m],X[m]]=img[Y[m],X[m]]*(1-al)+np.clip(c*light,0,1)*al
        if al==1: zb[Y[m],X[m]]=z[m]
    Image.fromarray((img*255).astype(np.uint8)).save(D+f'previews/{name}.png')
for name,d in dict(front=(0,0,1),rear=(0,0,-1),left=(1,0,0),right=(-1,0,0),front_34=(1,.45,1),rear_34=(-1,.45,-1)).items(): render(name,np.array(d)*8,(0,0,0))
render('top',(0,8,0),(0,0,0),up=(1,0,0)); render('bottom',(0,-8,0),(0,0,0),up=(1,0,0))
render('interior',(-.42,.5,-.3),(-.3,.3,1),persp=True)
from PIL import ImageDraw
names='front rear left right top bottom front_34 rear_34 interior'.split(); s=Image.new('RGB',(1350,900))
for i,nm in enumerate(names):
    t=Image.open(D+f'previews/{nm}.png').resize((450,300)); ImageDraw.Draw(t).text((8,8),nm,fill='white'); s.paste(t,((i%3)*450,(i//3)*300))
s.save('/home/claude/sheet.png')
