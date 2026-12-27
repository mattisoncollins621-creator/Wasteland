"""Clothes that do not follow the body all the way (build D, D-147): a coat's skirt, closed over both legs; a long coat hanging straight
over each leg; an apron. dress.py makes the rest of the piece and calls these."""
from where import *
from clothes import *
from rig import *
YL=np.arange(.02,1.10,.01)
def spans(piece):
    """What the pictures say a piece's outline is by height (metres, on Jonah): half as wide, and in front and behind; for a coat split over the legs, each half's outer and inner edge."""
    s,cx,cy=VIEW['jonah']['body-front'][:3]; A=subject(pic(piece+'-front')); M=lift(piece,'jonah-body','front'); wide=[];inn=[]
    for y in YL:
        r=int(round(cy-y*s)); q=[k for k in runs(A[r]) if k[1]-k[0]>8 and abs((k[0]+k[1])/2-cx)<.25*s and M[r,k[0]:k[1]].mean()>.3]
        if not q: wide.append(np.nan); inn.append(np.nan); continue
        a,b=min(k[0] for k in q),max(k[1] for k in q); wide.append((b-a)/2/s); left=[k for k in q if (k[0]+k[1])/2<cx]; right=[k for k in q if (k[0]+k[1])/2>=cx]
        inn.append(max((min(k[0] for k in right)-max(k[1] for k in left))/2/s,.0) if len(q)>1 and left and right else 0.)
    s,cx,cy=VIEW['jonah']['body-side'][:3]; A=subject(pic(piece+'-side')); M=lift(piece,'jonah-body','side'); zf=[];zb=[]
    for y in YL:
        r=int(round(cy-y*s)); c=np.where(M[r])[0]; zf.append((cx-c.min())/s if len(c)>9 else np.nan); zb.append((cx-c.max())/s if len(c)>9 else np.nan)
    out={}
    for k,v in dict(wide=wide,inn=inn,fore=zf,aft=zb).items(): v=np.array(v); ok=~np.isnan(v); v=np.interp(YL,YL[ok],v[ok]); out[k]=ndi.gaussian_filter1d(ndi.median_filter(v,7),1.5)
    rows=np.where(lift(piece,'jonah-body','front').any(1))[0]; hem=lift(piece,'jonah-body','front')[:,int(VIEW['jonah']['body-front'][1])-250:int(VIEW['jonah']['body-front'][1])+250].sum(1); low=np.where(hem>60)[0].max(); f=VIEW['jonah']['body-front']; out['hem']=(f[2]-low-1)/f[0]; return out
_leg={}
def legs(who):
    """A body's own thighs and shins by height: outer and inner edge, front and back (the left leg)."""
    if who not in _leg:
        B,TB,_,_=load(who); o=[]
        for y in YL:
            m=(np.abs(B[:,1]-y)<.012)&(np.abs(B[:,0])<.26)&(B[:,0]>.004); q=B[m]; o.append((q[:,0].max(),q[:,0].min(),q[:,2].max(),q[:,2].min()))
        o=np.array(o); _leg[who]=dict(out=o[:,0],inn=o[:,1],fore=o[:,2],aft=o[:,3])
    return _leg[who]
def outline(piece,who):
    """The outline on this body: as far off it as it is off Jonah."""
    o=dict(spans(piece.name)) if not hasattr(piece,'spans') else dict(piece.spans); piece.spans=dict(o); a,b=legs('jonah'),legs(who); o['wide']=o['wide']-a['out']+b['out']; o['fore']=np.maximum(o['fore']-a['fore'],.010)+b['fore']; o['aft']=np.minimum(o['aft']-a['aft'],-.010)+b['aft']; return o
at=lambda o,k,y:np.interp(y,YL,o[k])
def ellipse(dx,dz,a,b,n):
    """How far out from the middle, that way, a rounded box a by b goes."""
    return (np.abs(dx/a)**n+np.abs(dz/b)**n)**(-1/n)
def skirt(base,piece,q,t,X,y0):
    """The skirt, from the cut at y0 down to the hem. X: what goes with the points (nn, g, W, si, yy). Returns them with the skirt joined on, all one surface."""
    o=outline(piece,base.who); hem=o['hem']; key=np.round(q/1e-6).astype(np.int64); _,rep,wi=np.unique(key,axis=0,return_index=True,return_inverse=True); wi=wi.ravel(); P=q[rep]; T=wi[t]; T=T[(T[:,0]!=T[:,1])&(T[:,1]!=T[:,2])&(T[:,0]!=T[:,2])]; X={k:v[rep] for k,v in X.items()}
    ring=max((l for l in loops(T) if abs(P[l][:,1].mean()-y0)<.03),key=len); P[ring,1]=y0; R=P[ring]; m=len(ring); cz=(R[:,2].max()+R[:,2].min())/2; n=int(np.ceil((y0-hem)/.034)); ys=np.linspace(y0,hem,n+1)[1:]
    ang=np.arctan2(R[:,0],R[:,2]-cz); r0=np.hypot(R[:,0],R[:,2]-cz); dx,dz=np.sin(ang),np.cos(ang); rows=[np.array(ring)]; NP=[];NW=[];NN=[]; W0=X['W'][ring]; I=ORDER.index
    for y in ys:
        f=smoothstep(0,.07,y0-y); zf,zb=at(o,'fore',y),at(o,'aft',y); c=(zf+zb)/2; a=at(o,'wide',y); b=(zf-zb)/2; r1=ellipse(dx,dz,a,b,2.7); x=dx*r1; z=c+dz*r1; p=np.stack([(R[:,0])*(1-f)+x*f,np.full(m,y),R[:,2]*(1-f)+z*f],1)
        tgt=np.zeros_like(W0); s=smoothstep(-.055,.055,p[:,0]); tgt[:,I('thigh_l')]=.94*s; tgt[:,I('thigh_r')]=.94*(1-s); tgt[:,I('pelvis')]=.06; g=smoothstep(0,.12,y0-y); NW.append(W0*(1-g)+tgt*g)
        nn=np.stack([dx*np.abs(dx/a)**1.7/a,np.zeros(m),dz*np.abs(dz/b)**1.7/b],1); nn/=np.linalg.norm(nn,axis=1,keepdims=True)+1e-9; NN.append(nn); rows.append(np.arange(m)+len(P)+len(NP)*m); NP.append(p)
    tt=[]
    for a,b in zip(rows[:-1],rows[1:]):
        for i in range(m): j=(i+1)%m; tt+=[(a[j],a[i],b[i]),(a[j],b[i],b[j])]
    P2=np.concatenate([P]+NP); T2=np.concatenate([T,np.array(tt)]); nn=np.concatenate([X['nn']]+NN); k=n*m
    out=dict(nn=nn,W=np.concatenate([X['W']]+NW),g=np.concatenate([X['g'],np.concatenate(NP)]),si=np.concatenate([X['si'],np.full(k,.05)]),yy=np.concatenate([X['yy'],P2[len(P):]])); low=np.zeros(len(P2),bool); low[rows[-1]]=True
    vm,ti,uv,_=unwrap(P2,T2); return P2[vm],ti,uv,{a:b[vm] for a,b in out.items()},hem
def straight(base,piece,Q):
    """A coat split over the legs: below the crotch each half hangs straight, whatever the leg in it does."""
    o=outline(piece,base.who); b=base.b; L=legs(base.who); y=b[:,1]; f=(1-smoothstep(.70,.80,y))*(np.abs(b[:,0])<.30)*(y>o['hem']-.09); y2=np.maximum(y,o['hem']-.02)
    out,inn=at(o,'wide',y2),np.maximum(at(o,'inn',y2),.006); zf,zb=at(o,'fore',y2),at(o,'aft',y2); cx=(out+inn)/2; cz=(zf+zb)/2; sg=np.sign(b[:,0]); lx=(np.interp(y,YL,L['out'])+np.interp(y,YL,L['inn']))/2; lz=(np.interp(y,YL,L['fore'])+np.interp(y,YL,L['aft']))/2
    dx=np.abs(base.g[:,0])-lx; dz=base.g[:,2]-lz; r=np.hypot(dx,dz)+1e-9; r1=ellipse(dx/r,dz/r,(out-inn)/2,(zf-zb)/2,3.); T_=np.stack([sg*(cx+dx/r*r1),Q[:,1],cz+dz/r*r1],1); return Q*(1-f[:,None])+T_*f[:,None]
def lining(G,top,off=.004):
    """The inside of a skirt or a long coat, seen from below: the same cloth turned round, as far up as `top`."""
    T=G['T'][:G['main']]; k=(G['P'][T][...,1]<top).all(1); T=T[k]; u,i=np.unique(T,return_inverse=True); n0=len(G['P']); 
    for a in ('uv','W','s'): G[a]=np.concatenate([G[a],G[a][u]])
    G['rim']=np.concatenate([G['rim'],np.zeros(len(u),bool)]); P=G['P'][u]-G['N'][u]*off; N=-G['N'][u]; G['P']=np.concatenate([G['P'],P]); G['N']=np.concatenate([G['N'],N]); G['T']=np.concatenate([G['T'],(i.reshape(-1,3)+n0)[:,::-1]]); return G
def apron_paint(im):
    """Where a picture of an outfit shows its brown leather apron, below the belt."""
    h=cv2.cvtColor(im,cv2.COLOR_BGR2HSV).astype(int); m=((h[...,0]<16)|(h[...,0]>172))&(h[...,1]>95)&(h[...,2]>45)&(h[...,2]<168); m[int(VIEW['jonah']['body-front'][2]-.545*VIEW['jonah']['body-front'][0]):]=False; m[:int(VIEW['jonah']['body-front'][2]-1.0*VIEW['jonah']['body-front'][0])]=False; m=ndi.binary_closing(m,iterations=6)
    lab,n=ndi.label(m); s=np.bincount(lab.ravel()); s[0]=0; m=ndi.binary_fill_holes((s>4000)[lab]); return ndi.binary_dilation(m,iterations=9)
def relay(G,more=None):
    """The piece's place in its picture laid out afresh, with an apron beside it. Everything that is not outer cloth (edges, linings) keeps to the place it came from."""
    T=G['T']; m=G['main']; key=lambda a:[tuple(r) for r in np.round(a*1e6).astype(np.int64)]; P1=G['P']; T1=T[:m]; use=np.unique(T1); n0=len(P1); P=P1; TT=T1
    if more is not None: P=np.concatenate([P1,more['P'][:more['n']]]); k=2*(more['nx']-1)*(more['ny']-1); TT=np.concatenate([T1,more['T'][:k]+n0])
    # (points are joined where they are one, so that the old seams do not cut it up)
    _,rep,wi=np.unique(np.round(P/1e-6).astype(np.int64),axis=0,return_index=True,return_inverse=True); wi=wi.ravel(); tw=wi[TT]; ok=(tw[:,0]!=tw[:,1])&(tw[:,1]!=tw[:,2])&(tw[:,0]!=tw[:,2]); TT=TT[ok]; tw=tw[ok]; main=int(ok[:m].sum()); used,ti0=np.unique(tw,return_inverse=True); vm,ti,uv,_=unwrap(P[rep][used],ti0.reshape(-1,3))
    # each corner of each triangle: its old point and its new place; points are split where one old point has two places
    old=TT.ravel(); new=ti.ravel(); pair,inv=np.unique(np.stack([old,new],1),axis=0,return_inverse=True); inv=inv.ravel(); o=pair[:,0]; A={}
    src={k:np.concatenate([G[k],more[k2][:more['n']]]) if more is not None else G[k] for k,k2 in (('P','P'),('N','N'),('W','W'))}
    for k in src: A[k]=src[k][o]
    A['uv']=uv[pair[:,1]]; first={}; [first.setdefault(a,i) for i,a in enumerate(o)]; A['rim']=np.zeros(len(o),bool); A['s']=np.concatenate([G['s'],np.full(more['n'],.05)])[o] if more is not None else G['s'][o]
    # the rest of the piece, by the outer point each came from
    byuv={u:i for i,u in zip(use,key(G['uv'][use]))}; rest=np.unique(T[m:]); src_=np.array([byuv.get(u,-1) for u in key(G['uv'][rest])]); assert (src_>=0).all(); j=np.array([first[a] if a in first else first[next(x for x in np.where(wi==wi[a])[0] if x in first)] for a in src_]); b0=len(o); idx=np.full(n0,-1); idx[rest]=b0+np.arange(len(rest))
    for k in ('P','N','W','rim','s'): A[k]=np.concatenate([A[k],G[k][rest]])
    A['uv']=np.concatenate([A['uv'],uv[pair[j,1]]]); T2=[inv.reshape(-1,3),idx[T[m:]]]
    if more is not None:
        k=2*(more['nx']-1)*(more['ny']-1); r=np.arange(more['n'],2*more['n']); b1=len(A['P']); f=np.array([first[n0+a] for a in range(more['n'])]); mp=np.concatenate([f,b1+np.arange(len(r))])
        for q,w in (('P','P'),('N','N'),('W','W')): A[q]=np.concatenate([A[q],more[w][r]])
        A['uv']=np.concatenate([A['uv'],A['uv'][f]]); A['rim']=np.concatenate([A['rim'],np.zeros(len(r),bool)]); A['s']=np.concatenate([A['s'],np.full(len(r),.05)]); T2.append(mp[more['T'][k:]])
    A['T']=np.concatenate(T2); A['main']=len(TT); A['jacket']=main; A['inside']=G['inside']; A['d']=G['d']; return A
def close(base,pos,rim,up,room=.007):
    """A collar drawn wide shut round the neck, and `up` higher in front: where the head's neck is let into the body's is under it."""
    from scipy.spatial import cKDTree
    b=base.b; k=b[(b[:,1]>1.40)&(b[:,1]<1.53)&(np.hypot(b[:,0],b[:,2]+.03)<.10)]; R=pos[rim].copy(); lift_=up*smoothstep(-.06,.04,R[:,2]); R[:,1]+=lift_; c=np.array([0,0,k[np.abs(k[:,1]-1.47)<.02][:,2].mean()]); ang=lambda P_:np.arctan2(P_[:,0],P_[:,2]-c[2]); rad=lambda P_:np.hypot(P_[:,0],P_[:,2]-c[2]); ak,rk=ang(k),rad(k); aR,rR=ang(R),rad(R); want=rR.copy()
    for i in range(len(R)):
        m=(np.abs(np.angle(np.exp(1j*(ak-aR[i]))))<.30)&(np.abs(k[:,1]-R[i,1])<.022)
        if m.any(): want[i]=np.clip(rk[m].max()+room,rR[i]-.028,rR[i])
    o_=np.argsort(aR); w_=want[o_]-rR[o_]; w_=ndi.gaussian_filter1d(w_,1.5,mode='wrap'); want[o_]=rR[o_]+w_; want=np.minimum(want,rR); k_=want/np.maximum(rR,1e-6); move=np.stack([R[:,0]*k_,R[:,1],c[2]+(R[:,2]-c[2])*k_],1)-pos[rim]; print('   collar in by up to',round(float((rR-want).max()),4),'mean',round(float((rR-want).mean()),4),'rim at',R[:,1].min().round(3),R[:,1].max().round(3))
    d,j=cKDTree(pos[rim]).query(pos,k=4); w=1/(d+.004)**2; f=np.exp(-(d[:,0]/.030)**2)[:,None]*(d[:,:1]<.09); out=pos+(move[j]*w[:,:,None]).sum(1)/w.sum(1)[:,None]*f; out[rim]=pos[rim]+move; return out
def two_cloths(X,N,c,arm,thr):
    """A vest over a light shirt: no dark of the vest out on a sleeve, and none of the sleeve on the vest's side, whichever picture each came from."""
    from scipy.spatial import cKDTree
    light=smoothstep(thr-25,thr+25,c.max(1)); sl=(arm>.5)|((np.abs(X[:,0])>.172)&(X[:,1]>1.33)); out=c.copy()
    for bad,good in ((sl&(light<.97),sl&(light>.99)),(~sl&(light>.03)&(np.abs(X[:,0])>.105)&(np.abs(N[:,0])>.35)&(X[:,1]<1.33),~sl&(light<.01)&(X[:,1]>.95))):
        i=np.where(good)[0]; i=i[::max(1,len(i)//90000)]; d,j=cKDTree(X[i]).query(X[bad],k=12); w=1/(d+.004)**2; out[bad]=(c[i][j]*w[:,:,None]).sum(1)/w.sum(1)[:,None]
    return out
def paint_apron(piece,G,im,R=1024):
    """The apron's paint, off the front picture, laid straight on."""
    T=G['T'][G['jacket']:G['main']]; o,h=texels(G['P'],G['N'],G['uv'],T,R); m=h>=0; X=o[m][:,:3].astype(float); M=apron_paint(piece.pics['front']); M=ndi.binary_erosion(M,iterations=13); s,cx,cy=VIEW['jonah']['body-front'][:3]; w=np.abs(X[:,0]).max(); mx=np.where(M.any(0))[0]; my=np.where(M.any(1))[0]; y0,y1=X[:,1].max(),X[:,1].min()
    x=mx.min()+(X[:,0]/w*.5+.5)*(mx.max()-mx.min()); y=my.min()+(y0-X[:,1])/(y0-y1)*(my.max()-my.min()); c=samp(padded(piece.pics['front'],M,2),x,y); part=atlas_img(c,h2(h,m),R,0) if False else None
    out=im.copy(); full=np.zeros((R,R,3),np.float32); full[m]=c; d,i=ndi.distance_transform_edt(~m,return_indices=True); near=d<6; out[near]=full[i[0],i[1]][near]; return out
def apron(base,piece,G,trousers):
    """A flat apron hung from the belt: one sheet with two sides across the front of both thighs, moving with them."""
    M=lift(piece.name,'jonah-body','front'); s,cx,cy=VIEW['jonah']['body-front'][:3]; rr=lambda y:int(round(cy-y*s)); rows=[y for y in np.arange(.40,.80,.01) if M[rr(y),int(cx-.05*s):int(cx+.05*s)].mean()>.8]; low=min(rows)
    q=[max(runs(M[rr(y)]),key=lambda k:k[1]-k[0]) for y in np.linspace(low+.02,.76,8)]; w=np.median([(k[1]-k[0])/2/s for k in q]); top=1.005; kx=legs(base.who)['out'][60]/legs('jonah')['out'][60]; w=w*kx+.012; nx,ny=11,14; xs=np.linspace(-w,w,nx); ys=np.linspace(top,low,ny); I=ORDER.index
    pts=[G['P'][:]]+[g['P'] for g in trousers]; A=np.concatenate(pts); A=A[(np.abs(A[:,0])<w+.05)&(A[:,2]>-.02)]; Z=np.zeros((ny,nx)); so=outline(piece,base.who)
    for j,y in enumerate(ys):
        k=A[np.abs(A[:,1]-y)<.02]; e=np.array([k[np.abs(k[:,0]-x)<.022][:,2].max() if (np.abs(k[:,0]-x)<.022).any() else -9 for x in xs]); 
        # (stretched across: nothing of it goes in between the legs)
        h=e.copy()
        for a in range(nx):
            for b in range(a+2,nx):
                for c in range(a+1,b): h[c]=max(h[c],e[a]+(e[b]-e[a])*(c-a)/(b-a)) if min(e[a],e[b])>-1 else h[c]
        Z[j]=np.maximum(h,h.max()-.035)
    Z=ndi.gaussian_filter(Z,(1.2,.6),mode='nearest')+.006; Z[0]-=.003
    # (it hangs: it never goes back in under itself)
    for j in range(1,ny): Z[j]=np.maximum(Z[j],Z[j-1]-.006)
    X_,Y_=np.meshgrid(xs,ys); P=np.stack([X_,Y_,Z],2).reshape(-1,3); id_=np.arange(nx*ny).reshape(ny,nx); t=[]
    for j in range(ny-1):
        for i in range(nx-1): a,b,c,d=id_[j,i],id_[j,i+1],id_[j+1,i],id_[j+1,i+1]; t+=[(a,c,b),(b,c,d)]
    t=np.array(t); N=normals(P,t); back=P-N*.004; n=len(P); W=np.zeros((n,len(ORDER))); u=smoothstep(.98,.80,P[:,1]); sd=smoothstep(-.09,.09,P[:,0]); W[:,I('thigh_l')]=.94*u*sd; W[:,I('thigh_r')]=.94*u*(1-sd); W[:,I('pelvis')]=1-.94*u
    P2=np.concatenate([P,back]); N2=np.concatenate([N,-N]); W2=np.concatenate([W,W]); T2=[t,t[:,::-1]+n]; edge=list(id_[:,0])+list(id_[-1,1:])+list(id_[:-1,-1][::-1])
    e=np.array([(edge[i],edge[i+1]) for i in range(len(edge)-1)]); T2.append(np.concatenate([np.stack([e[:,0],e[:,0]+n,e[:,1]],1),np.stack([e[:,1],e[:,0]+n,e[:,1]+n],1)])); T2=np.concatenate(T2)
    return dict(P=P2,N=N2,W=W2,T=T2,n=n,nx=nx,ny=ny)
