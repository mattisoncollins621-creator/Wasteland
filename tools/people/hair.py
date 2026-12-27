from where import *
from skin import *
from town import TOWN
HAIR={'cropped':'jonah','combed':'jonah','slick':'jonah','curls':'jonah','braids':'jonah','shaggy':'jonah','bob':'wren','tail':'wren','bun':'wren'}; BEARD=['short','big','mustache']; HAIR['highbun']='wren'; HAIR['knot']='jonah'; BEARD+=['whiskers']; HATS={'beanie':'wren','headscarf':'wren','oilskin':'jonah'}; NEWER=('highbun','knot','beanie','headscarf','oilskin')      # (the last of each, and the hats: build D; the knot and the oilskin hat are the watch's, D-149)
HERS=('highbun','knot')      # (made for her body alone)
class Head:
    def __init__(s,who):
        d=np.load(WORK+f'{who}-light.npz'); s.who=who; s.p,s.t=d['h'],d['ht']; s.p,s.t,_,_=clip(s.p,s.t,neck_of(s.p,who)+.007); s.H,s.HT=d['H'],d['HT'];      # (seven millimetres into the body's neck and no more: it turns with the head, and more of it came out through a collar)
        s.n=normals(s.p,s.t); s.p=s.p-s.n*(.003*np.clip(-neck_of(s.p,who)/.007,0,1))[:,None]; s.vm,s.ti,s.uv,_=unwrap(s.p,s.t); s.cams=json.load(open(CAMF))[who]; s.HN=normals(s.H,s.HT); s.tree=cKDTree(s.H)
    def out(s,X):
        """How far off the skin a point is (metres; under 0 inside)."""
        d,i=s.tree.query(X,k=4); w=1/(d+1e-4); return ((X[:,None]-s.H[i])*s.HN[i]).sum(2)@np.ones(4)/4 if False else (((X[:,None]-s.H[i])*s.HN[i]).sum(2)*w).sum(1)/w.sum(1),i[:,0]
def wlift(piece,base,v,**k): return lift(piece,base,v,**k)
def field(masks,pics,cams,X,N):
    """How far inside the drawn piece a point is (metres), by the pictures it faces."""
    out=np.zeros(len(X)); w=np.zeros(len(X))
    for v in masks:
        sd=sdf(masks[v],subject(pics[v])).astype(np.float32); a=np.radians(YAW[v])
        for fl in ((1,-1) if v=='side' else (1,)):
            d=np.array([np.sin(a)*fl,0,np.cos(a)]); f=np.clip(N@d,0,1)**2+(.0 if v=='side' else .01); x,y,_=look(np.zeros((2,2,1)),cams[v],v,X*[fl,1,1]); out+=f*samp(sd,x,y)[:,0]/cams[v][0]; w+=f
    return out/np.maximum(w,1e-6)
field.c={}
def shell(style,kind,hd,to=None,count=900):
    """One haircut (or beard) as a piece of its own: the drawn person's shape with everything that is not hair cut away."""
    P,T=weld(*shape(next(d+f'{kind}-{style}.glb' for d in (SHAPES,TOWN+'shapes/') if os.path.exists(d+f'{kind}-{style}.glb')))); H0,_=weld(*shape(SHAPES+f'{hd.who}-head.glb')); f=np.load(DATA+f'{hd.who}-headfit.npz')
    m=(P[:,1]<.30)&(P[:,2]>-.05) if kind!='beard' else (P[:,1]>-.05); s,R,t,d=icp(P[m],H0,60,.6 if kind!='beard' else .8);
    if style in NEWER:                              # (with a bun or a hat on top the same head was made smaller: tried from several sizes, the best taken)
        best=None
        for k in (1.,1.05,1.1,1.15,1.2,1.25):
            Q=P*k; Q[:,1]+=H0[:,1].min()-Q[:,1].min(); o0=Q[0]-P[0]*k; m=(Q[:,1]<-.05)&(Q[:,2]>-.05); s_,R_,t_,_=icp(Q[m],H0,60,.8); d_=np.sort(cKDTree(H0).query(s_*Q[m]@R_.T+t_)[0])[:int(.8*m.sum())].mean()
            if best is None or d_<best[0]: best=(d_,s_*k,R_,s_*R_@o0+t_)
        _,s,R,t=best; print('  ',kind,style,'laid on at',round(float(s),3),'off by',round(float(best[0]),4))
    P=s*P@R.T+t; P=f['s']*P@f['R'].T+f['t']; P[:,1]+=SOLE; P,T=biggest(P,T); N=normals(P,T)
    vs=('front','back','side') if kind!='beard' else ('front','side'); pics={v:pic(f'{kind}-{style}-{v}') for v in vs}; masks={v:lift(f'{kind}-{style}',f'{hd.who}-head',v,keep=300,holes=2500) for v in vs}
    q=field(masks,pics,hd.cams,P,N); off,_=hd.out(P); 
    # (what stands well off the skin and is by the hair is hair, whatever the outline says: the back of a tail, a bun's side)
    q=np.where((off>.012)&(q>-.012),np.maximum(q,.004),q); 
    # (a brim stands out over the face, which is under it in the pictures: whatever is two centimetres clear of the head is hat)
    if style=='oilskin': far=hd.tree.query(P)[0]; q=np.where((far>.011)&(P[:,1]>1.50),np.maximum(q,.003+(far-.011)),q); q=np.where((far<.0085)&(P[:,1]<1.665),np.minimum(q,far-.0095),q)      # (nor is the nape behind its flap)
    A=adj(P,T); D=diags(1/np.asarray(A.sum(1)).ravel()); q=even(A,D,q,3)
    P,T,(q,),e=clip(P,T,q,(q,)); 
    nc,lab=connected_components(adj(P,T),directed=False); sz=np.bincount(lab[T[:,0]]); T=T[sz[lab[T[:,0]]]>max(60,.02*len(T))]; P,T=compact(P,T); P,T=simplify(P,T,count); return P,T,pics,masks
def fit_on(P,T,hd,least=.0045):
    """Kept off the skin: nowhere nearer than a quarter of a centimetre, but for its edge, which lies on it."""
    e=np.zeros(len(P),bool); [e.__setitem__(l,True) for l in loops(T)]
    for _ in range(6): o,i=hd.out(P); P=P+hd.HN[i]*np.clip(np.where(e,.0008,least)-o,0,.03)[:,None]
    return P,e
def edge_in(P,T,N,hd):
    """The open edge turned in to the skin."""
    ed=np.concatenate([T[:,[0,1]],T[:,[1,2]],T[:,[2,0]]]); have=set(map(tuple,ed.tolist())); E=np.array([x for x in ed.tolist() if (x[1],x[0]) not in have]); 
    if not len(E): return P,T,N,np.arange(len(P))
    inn=np.unique(E); idx={a:i+len(P) for i,a in enumerate(inn)}; o,i=hd.out(P[inn]); near=P[inn]-hd.HN[i]*(np.clip(o,0,.03)+.004)[:,None]; a,b=E[:,0],E[:,1]; ia=np.array([idx[x] for x in a]); ib=np.array([idx[x] for x in b])
    return np.concatenate([P,near]),np.concatenate([T,np.stack([b,a,ia],1),np.stack([b,ia,ib],1)]),np.concatenate([N,N[inn]]),np.concatenate([np.arange(len(P)),inn])
def covered(hd,P,T,margin=.008):
    """Which triangles of the head are under the piece, out of sight: straight out from them there is hair, and all round them too."""
    n=hd.n; inside=np.zeros(len(hd.p),bool); tri=P[T]; c=tri.mean(1); tree=cKDTree(np.concatenate([P,c])); o=hd.p; 
    a,b,d=tri[:,0],tri[:,1],tri[:,2]; e1=b-a; e2=d-a
    def hit(O,Dv):
        r=np.zeros(len(O),bool)
        for i in range(0,len(O),64):
            oo=O[i:i+64,None]; dd=Dv[i:i+64,None]; h=np.cross(dd,e2[None]); det=(e1[None]*h).sum(2); inv=1/np.where(np.abs(det)<1e-14,1e9,det); s=oo-a[None]; u=(s*h).sum(2)*inv; q=np.cross(s,e1[None]); v=(dd*q).sum(2)*inv; t=(e2[None]*q).sum(2)*inv; r[i:i+64]=((u>=0)&(v>=0)&(u+v<=1)&(t>-.014)&(t<.05)).any(1)
        return r
    ok=hit(o,n); t1=np.cross(n,[0,1,.01]); t1/=np.linalg.norm(t1,axis=1,keepdims=True)+1e-9; t2=np.cross(n,t1)
    for w in np.linspace(0,2*np.pi,6,endpoint=False): ok&=hit(o+(t1*np.cos(w)+t2*np.sin(w))*margin,n)
    return ok[hd.t].all(1)
def under_hat(q,t,P,T,c=(0,1.63,-.03)):
    """Which triangles of a haircut are inside a hat: a line out from the middle of the head through them meets it."""
    o=np.array(c); d=q-o; d/=np.linalg.norm(d,axis=1,keepdims=True); a,b,e=P[T[:,0]],P[T[:,1]],P[T[:,2]]; e1,e2=b-a,e-a; r=np.zeros(len(q),bool)
    for i in range(0,len(q),64):
        dd=d[i:i+64,None]; h=np.cross(dd,e2[None]); det=(e1[None]*h).sum(2); inv=1/np.where(np.abs(det)<1e-14,1e9,det); s=(o-a)[None]; u=(s*h).sum(2)*inv; k=np.cross(s,e1[None]); v=(dd*k).sum(2)*inv; w=(e2[None]*k).sum(2)*inv; r[i:i+64]=((u>=0)&(v>=0)&(u+v<=1)&(w>0)).any(1)
    return r[t].all(1)
def paint_piece(hd_from,P,T,N,uv,ti,vm,pics,masks,R=512,back=None):
    o,h=texels(back[vm] if back is not None else P[vm],N[vm],uv,ti,R); m=h>=0; X=o[m][:,:3].astype(float); Nn=o[m][:,3:6].astype(float); Nn/=np.linalg.norm(Nn,axis=1,keepdims=True)+1e-9
    pp=dict(pics); mm=dict(masks)
    if 'back' not in pp: pp['back']=pp['front']; mm['back']=masks['front']
    c,t,_=cover(pp,mm,hd_from.cams,P if back is None else back,T,X,Nn,front=1.3,sharp=2.,er=(5,5,5),floor=.05); c=fill(c,t,X); return atlas_img(c,h,R),m
if __name__=='__main__':
    HD={w:Head(w) for w in ('jonah','wren')}; rows=[]
    for w in ('jonah','wren'):
        hd=HD[w]; o,h=texels(hd.p[hd.vm],hd.n[hd.vm],hd.uv,hd.ti,1024); m=h>=0; X=o[m][:,:3].astype(float); Nn=o[m][:,3:6].astype(float); Nn/=np.linalg.norm(Nn,axis=1,keepdims=True)+1e-9; pics={v:pic(f'{w}-head-{v}') for v in YAW}; masks={v:subject(pics[v]) for v in YAW}
        c,tt,_=cover(pics,masks,hd.cams,hd.H,hd.HT,X,Nn,front=1.6,sharp=2.5,er=(8,8,10)); c=fill(c,tt,X); hd.im=np.clip(atlas_img(c,h,1024),0,255).astype(np.uint8); cv2.imwrite(WORK+f'{w}-face0.png',hd.im)
    for kind,style in [('hair',s) for s in HAIR]+[('beard',s) for s in BEARD]:
        w=HAIR.get(style,'jonah') if kind=='hair' else 'jonah'; hd=HD[w]; P,T,pics,masks=shell(style,kind,hd,count=900 if kind=='hair' else 500); P,e=fit_on(P,T,hd); N=normals(P,T); print(kind,style,len(T),'edges',[len(l) for l in loops(T)]); hide=covered(hd,P,T); P,T,N,src=edge_in(P,T,N,hd)
        vm,ti,uv,_=unwrap(P,T,512,6); im,_=paint_piece(hd,P,T,N,uv,ti,vm,pics,masks); r=[]
        for yaw,pi in ((0,0),(45,0),(90,0),(135,0),(180,0),(20,-30)):
            i1=render(hd.p[hd.vm],hd.ti[~hide],yaw,pi,cen=(0,1.645,0),span=.40,W=300,H=380,UV=hd.uv,tex=hd.im); z1=render.last[1]; i2=render(P[vm],ti,yaw,pi,cen=(0,1.645,0),span=.40,W=300,H=380,UV=uv,tex=np.clip(im,0,255).astype(np.uint8)); z2=render.last[1]; k=z2<z1; i1[k]=i2[k]; r.append(i1)
        rows.append(np.hstack(r))
    k=len(rows)//2; cv2.imwrite(WORK+'look.png',np.hstack([np.vstack(rows[:k]),np.vstack(rows[k:])]))
