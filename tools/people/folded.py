"""Clothes that nobody has on (build D, D-148): folded on a shelf, dropped, or for sale. Each is made of the same pictures as the ones on Jonah: tops, pants, the
apron and the diver's jacket folded in three, the pants laid over their own boots; the vest and the gloves flat; the hats as they are worn. All of them share one
picture. Run after export.py: python3 folded.py -> public/assets/props/clothes.glb and clothes.webp"""
from export import *
from scipy.spatial import Delaunay
OUTP=ROOT+'public/assets/props/'; SIZE=1024; A=np.full((SIZE,SIZE,3),90,np.uint8); at=[0,0,0]
def place(im):
    """A picture put in the shared one, its colours run a little past its edge: where it is, (x, y, w, h) in shares."""
    h,w=im.shape[:2]; g=6
    if at[0]+w+2*g>SIZE: at[0]=0; at[1]+=at[2]; at[2]=0
    x,y=at[0]+g,at[1]+g; assert y+h+g<=SIZE,'the shared picture is full'; A[y-g:y+h+g,x-g:x+w+g]=cv2.copyMakeBorder(im,g,g,g,g,cv2.BORDER_REPLICATE); at[0]+=w+2*g; at[2]=max(at[2],h+2*g); return x/SIZE,y/SIZE,w/SIZE,h/SIZE
def cloth(name,box,size,turn=False):
    """Part of a drawn piece with only cloth in it: skin, the undershirt's gray and paper are painted over with the cloth beside them."""
    im=pic(name+'-front'); x0,y0,x1,y1=box; a=im[y0:y1,x0:x1]; hsv=cv2.cvtColor(a,cv2.COLOR_BGR2HSV); bad=((is_skin(a)&(hsv[...,2]>170))|((hsv[...,1]<28)&(hsv[...,2]>105)&(hsv[...,2]<190))).astype(np.uint8); bad=cv2.morphologyEx(bad,cv2.MORPH_OPEN,np.ones((9,9),np.uint8))|(a.min(2)>215).astype(np.uint8); bad=cv2.dilate(bad,np.ones((15,15),np.uint8))>0
    if name.split('-')[0] in ('top','armor'): yy,xx=np.mgrid[y0:y1,x0:x1]; bad|=((xx-864)/68.)**2+((yy-468)/(62. if name!='armor-diver' else 74.))**2<1      # (the throat)
    if bad.any() and not bad.all(): i=ndi.distance_transform_edt(bad,return_distances=False,return_indices=True); a=a[i[0],i[1]]
    if turn: a=cv2.rotate(a,cv2.ROTATE_90_COUNTERCLOCKWISE)
    return cv2.resize(a,size,interpolation=cv2.INTER_AREA)
def slab(w,d,h,y,uv,shift=(0,0),n=18,p=5.,puff=.10,under=False):
    """One fold: a soft slab, its top painted with the piece from above, its sides with the edge of it."""
    t=np.arange(n)*2*np.pi/n+np.pi/n; c,s=np.cos(t),np.sin(t); r=(np.abs(c)**p+np.abs(s)**p)**(-1/p); X,Z=c*r,s*r; rows=[(0,.95),(.22,1.),(.78,1.),(1.,.95),(1+puff*.7,.62),(1+puff,.3)]; P=[]; U=[]
    for k,(q,e) in enumerate(rows): P.append(np.stack([X*w/2*e+shift[0],np.full(n,y+h*q),Z*d/2*e+shift[1]],1)); f=(.90 if k<3 else e*.96); U.append(np.stack([uv[0]+uv[2]*(.5+.5*X*f),uv[1]+uv[3]*(.5+.5*Z*f)],1))
    P=np.concatenate(P+[np.array([[shift[0],y+h*(1+puff),shift[1]]])]); U=np.concatenate(U+[np.array([[uv[0]+uv[2]/2,uv[1]+uv[3]/2]])]); T=[]
    for k in range(len(rows)-1):
        for i in range(n): a,b=k*n+i,k*n+(i+1)%n; T+=[(a,a+n,b),(b,a+n,b+n)]
    m=(len(rows)-1)*n; T+=[(m+i,len(P)-1,m+(i+1)%n) for i in range(n)]; T=np.array(T); return P,U,T
def joined(parts):
    P=[];U=[];T=[];n=0
    for p,u,t in parts: P.append(p);U.append(u);T.append(t+n);n+=len(p)
    return np.concatenate(P),np.concatenate(U),np.concatenate(T)
def folded(w,d,h,uv,folds=3,y=0,over=None):
    q=h/folds; return [slab(w*(1-.02*k),d*(1-.025*k),q*1.04,y+q*k,uv,((-1)**k*.004,.005*k),puff=.22 if k==folds-1 else .02) for k in range(folds)]
def outline(m,eps):
    c=max(cv2.findContours(m.astype(np.uint8),cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE)[0],key=cv2.contourArea); return cv2.approxPolyDP(c,eps,True)[:,0].astype(float)
def flat_piece(m,px,uv,thick,eps=5,grid=40,soft_=.35):
    """A piece lying flat, cut to its own outline and puffed up toward its middle. m: its mask; px: pixels to a metre."""
    H,W=m.shape; o=outline(m,eps); D=cv2.distanceTransform(m.astype(np.uint8),cv2.DIST_L2,5)/px; gx,gy=np.meshgrid(np.arange(grid/2,W,grid),np.arange(grid/2,H,grid)); g=np.stack([gx.ravel(),gy.ravel()],1); g=g[D[g[:,1].astype(int),g[:,0].astype(int)]*px>grid*.55]; q=np.concatenate([o,g]); t=Delaunay(q).simplices
    c=q[t].mean(1).astype(int); t=t[m[np.clip(c[:,1],0,H-1),np.clip(c[:,0],0,W-1)]]; d=D[np.clip(q[:,1].astype(int),0,H-1),np.clip(q[:,0].astype(int),0,W-1)]; no=len(o); d[:no]=0; hgt=thick*(soft_+(1-soft_)*np.sqrt(np.clip(d/(thick*1.1),0,1)))
    X=(q[:,0]-W/2)/px; Z=(q[:,1]-H/2)/px; P=np.stack([X,hgt,Z],1); U=np.stack([uv[0]+uv[2]*q[:,0]/W,uv[1]+uv[3]*q[:,1]/H],1); a=q[t]; v1,v2=a[:,1]-a[:,0],a[:,2]-a[:,0]; s=v1[:,0]*v2[:,1]-v1[:,1]*v2[:,0]; t=np.where(s[:,None]>0,t[:,[0,2,1]],t)
    low=np.stack([X[:no],np.zeros(no),Z[:no]],1); lu=U[:no]; n=len(P); ring=np.arange(no); nx=(ring+1)%no; sgn=np.sign(cv2.contourArea(o.astype(np.float32),True)); side=np.concatenate([np.stack([ring,ring+n,nx],1),np.stack([nx,ring+n,nx+n],1)]); side=side if sgn<0 else side[:,::-1]
    return np.concatenate([P,low]),np.concatenate([U,lu]),np.concatenate([t,side])
def glb(p):
    b=open(p,'rb').read(); n=struct.unpack('<I',b[12:16])[0]; j=json.loads(b[20:20+n]); bn=b[20+n+8:]
    def acc(i):
        a=j['accessors'][i]; v=j['bufferViews'][a['bufferView']]; dt=np.dtype({5126:'<f4',5123:'<u2',5125:'<u4',5121:'u1',5120:'i1'}[a['componentType']]); k={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}[a['type']]; o=v.get('byteOffset',0)+a.get('byteOffset',0); st=v.get('byteStride',dt.itemsize*k); r=np.frombuffer(bn,np.uint8,a['count']*st,o).reshape(a['count'],st)[:,:dt.itemsize*k]; r=np.ascontiguousarray(r).view(dt).reshape(a['count'],k); return r/np.iinfo(dt).max if a.get('normalized') else r
    return {nd['name']:(acc(m['attributes']['POSITION']).astype(float),acc(m['attributes']['TEXCOORD_0']).astype(float),acc(m['indices']).reshape(-1,3).astype(int)) for nd in j['nodes'] if 'mesh' in nd for m in [j['meshes'][nd['mesh']]['primitives'][0]]}
def used(P,U,T): u,i=np.unique(T,return_inverse=True); return P[u],U[u],i.reshape(-1,3)
def boots(M,name,top):
    """The boots off a pair of pants, side by side: cut across at `top`, dark inside."""
    P,U,T=M['trousers-'+name]; s=top-P[:,1]; q,t,(uv,),e=clip(P,T,s,(U,)); im=cv2.imread(OUT+f'jonah/trousers-{name}.webp'); c=uv[t].mean(1); col=im[np.clip((c[:,1]*1024).astype(int),0,1023),np.clip((c[:,0]*1024).astype(int),0,1023)]; order=np.argsort(col.astype(int)@np.array([1,1,1])); side=int(np.ceil(np.sqrt(len(t)+1))); sw=np.zeros((side*4,side*4,3),np.uint8); where=np.zeros((len(t),2))
    for k,i in enumerate(order): x,y=(k%side)*4,(k//side)*4; sw[y:y+4,x:x+4]=col[i]; where[i]=(x+2,y+2)
    bx=place(sw); fu=np.stack([bx[0]+bx[2]*where[:,0]/sw.shape[1],bx[1]+bx[3]*where[:,1]/sw.shape[0]],1); dark=[bx[0]+bx[2]*2/sw.shape[1],bx[1]+bx[3]*2/sw.shape[0]]; parts=[]
    for g in (-1,1):
        k=np.sign(q[t].mean(1)[:,0])==g; p=q[t[k]].reshape(-1,3).copy(); xs=p[:,0]; p[:,0]+=-(xs.min() if g>0 else xs.max())+g*.006; parts.append((p,np.repeat(fu[k],3,0),np.arange(len(p)).reshape(-1,3)))
        rim=p[np.abs(p[:,1]-top)<1e-4]; c_=rim.mean(0); an=np.argsort(np.arctan2(rim[:,2]-c_[2],rim[:,0]-c_[0])); r=rim[an]-np.array([0,.012,0]); m=len(r); parts.append((np.concatenate([r,[c_-np.array([0,.02,0])]]),np.repeat([dark],m+1,0),np.array([(i,m,(i+1)%m) for i in range(m)])))
    P,U,T=joined(parts); P[:,1]-=P[:,1].min(); P[:,2]-=(P[:,2].min()+P[:,2].max())/2; return P,U,T
def smooth_n(P,T,flat=False):
    k=np.round(P/2e-4).astype(np.int64); _,w=np.unique(k,axis=0,return_inverse=True); w=w.ravel(); f=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]); n=np.zeros((w.max()+1,3))
    for c in range(3): np.add.at(n,w[T[:,c]],f)
    n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-12; return n[w]
if __name__=='__main__':
    G=Glb(); info={}; M=glb(OUT+'jonah.glb')
    def put(name,parts):
        P,U,T=used(*joined(parts)); lo,hi=P.min(0),P.max(0); c=(lo+hi)/2; P=P-c; G.mesh(name,P,smooth_n(P,T),U,T,extras={'half':[round(float(v),4) for v in (hi-lo)/2]}); print(name,len(T),'triangles',np.round(hi-lo,3))
    for n,b in dict(sweater=(640,470,1090,790),coat=(640,470,1090,790),shirt=(640,470,1090,790),jacket=(640,470,1090,790)).items(): uv=place(cloth('top-'+n,b,(224,160))); put({'sweater':'navy_sweater','coat':'rust_coat','shirt':'red_shirt','jacket':'oiled_jacket'}[n],folded(.34,.25,{'sweater':.085,'coat':.07,'shirt':.045,'jacket':.07}[n],uv))
    for n,(b,top) in dict(canvas=((640,1100,850,1390),.155),wool=((640,1100,850,1390),.27),denim=((640,1100,850,1390),.12),patched=((625,1490,850,1790),.15)).items():
        uv=place(cloth('trousers-'+n,b,(140,192),True)); B=boots(M,n,top); h=B[0][:,1].max(); put(n+'_pants',[B]+folded(.31,.21,.06,uv,2,h-.004))
    uv=place(cloth('apron',(745,760,975,960),(160,140))); put('leather_apron',folded(.30,.24,.05,uv,3))
    uv=place(cloth('armor-diver',(630,480,1100,840),(224,172))); put('diver_jacket',folded(.42,.32,.15,uv,3))
    # (the vest is stiff: it lies as it stands)
    im=pic('armor-vest-front'); x,y,r=gear.disc(im,(860,1100,480,760)); im=gear.brand(im,x,y,r); hs=cv2.cvtColor(im,cv2.COLOR_BGR2HSV); m=((hs[...,0]>32)&(hs[...,0]<95)&(hs[...,1]>40))|((hs[...,0]>18)&(hs[...,0]<34)&(hs[...,1]>45)&(hs[...,2]>150)); m[:440]=False; m[1120:]=False; m[:,:600]=False; m[:,1130:]=False; m=cv2.morphologyEx(m.astype(np.uint8),cv2.MORPH_CLOSE,np.ones((31,31),np.uint8)); m=cv2.morphologyEx(m,cv2.MORPH_OPEN,np.ones((21,21),np.uint8)); lab,k=ndi.label(m); s=np.bincount(lab.ravel()); s[0]=0; m=ndi.binary_fill_holes(lab==s.argmax()); ys,xs=np.where(m); a=slice(ys.min(),ys.max()+1),slice(xs.min(),xs.max()+1); i=ndi.distance_transform_edt(~ndi.binary_erosion(m,iterations=3),return_distances=False,return_indices=True); im=im[i[0],i[1]][a]; m=m[a]; print('vest',m.shape)
    uv=place(cv2.resize(im,(224,int(224*im.shape[0]/im.shape[1])),interpolation=cv2.INTER_AREA)); put('company_vest',[flat_piece(m,VIEW['jonah']['body-front'][0],uv,.085,6,60,.55)])
    for n in ('work','fingerless'):
        a=cv2.imread(ROOT+gear.HAND+f'gloves-{n}-flat.jpg'); m=gear.subject2(a); parts=[]
        for g,(x0,x1) in enumerate(((0,a.shape[1]//2),(a.shape[1]//2,a.shape[1]))):
            q=m[:,x0:x1].copy(); b=a[:,x0:x1]; q&=~cv2.dilate(is_skin(b).astype(np.uint8)*0+((b[...,2]>195)&(b[...,1]>130)).astype(np.uint8),np.ones((5,5),np.uint8)).astype(bool); q=cv2.morphologyEx(q.astype(np.uint8),cv2.MORPH_CLOSE,np.ones((9,9),np.uint8)); q=cv2.morphologyEx(q,cv2.MORPH_OPEN,np.ones((9,9),np.uint8)); lab,k=ndi.label(q); s=np.bincount(lab.ravel()); s[0]=0; q=ndi.binary_fill_holes(lab==s.argmax()); ys,xs=np.where(q); cut=slice(ys.min(),ys.max()+1),slice(xs.min(),xs.max()+1); i=ndi.distance_transform_edt(~ndi.binary_erosion(q,iterations=5),return_distances=False,return_indices=True); im=b[i[0],i[1]][cut]; q=q[cut]; w=90; uv=place(cv2.resize(im,(w,int(w*im.shape[0]/im.shape[1])),interpolation=cv2.INTER_AREA)); P,U,T=flat_piece(q,5900,uv,.021,5,60,.35); c,s_=np.cos(.22-.5*g),np.sin(.22-.5*g); P=P@np.array([[c,0,s_],[0,1,0],[-s_,0,c]]).T+np.array([-.055+.10*g,.013*g,.01*g]); parts.append((P,U,T))
        put({'work':'work_gloves','fingerless':'fingerless_gloves'}[n],parts)
    for n,k in (('beanie','knit_cap'),('cap','flat_cap'),('helmet','company_helmet')):
        P,U,T=M['hat-'+n]; _,w=np.unique(np.round(P/1e-4).astype(int),axis=0,return_inverse=True); w=w.ravel(); nc,lab=connected_components(adj(np.zeros((w.max()+1,3)),w[T]),directed=False); L=lab[w[T[:,0]]]; low=np.array([P[T[L==c]][...,1].max() for c in range(nc)]); T=T[(low>P[:,1].max()-.09)[L]]      # (the strap hangs: not of a helmet that is set down)
        im=cv2.imread(OUT+f'jonah/hat-{n}.webp'); r={'beanie':200,'cap':64,'helmet':224}[n]; uv=place(cv2.resize(im,(r,r),interpolation=cv2.INTER_AREA)); put(k,[(P,np.stack([uv[0]+U[:,0]*uv[2],uv[1]+U[:,1]*uv[3]],1),T)])
    # (written without a skeleton)
    g={'asset':{'version':'2.0','generator':'wasteland tools/people'},'extensionsUsed':['KHR_mesh_quantization'],'extensionsRequired':['KHR_mesh_quantization'],'scene':0,'scenes':[{'nodes':list(range(len(G.nodes)))}],'nodes':G.nodes,'meshes':G.meshes,'accessors':G.a,'bufferViews':G.v,'buffers':[{'byteLength':len(G.b)}]}
    js=json.dumps(g,separators=(',',':')).encode(); js+=b' '*((-len(js))%4); open(OUTP+'clothes.glb','wb').write(struct.pack('<III',0x46546C67,2,28+len(js)+len(G.b))+struct.pack('<II',len(js),0x4E4F534A)+js+struct.pack('<II',len(G.b),0x004E4942)+G.b)
    cv2.imwrite(OUTP+'clothes.webp',A,[cv2.IMWRITE_WEBP_QUALITY,86]); cv2.imwrite('/tmp/w/d/clothes-atlas.png',A); print('used down to row',at[1]+at[2],'of',SIZE)
