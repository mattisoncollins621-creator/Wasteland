"""What is worn over the clothes, and what is under them (build D): the Company's vest and the diver's jacket (dress.py makes them, as tops over
the tops), the leather apron, gloves, the Company's helmet, and the drawers a body without trousers is left in."""
from where import *
from skin import *
import loose, worn
ARMOR=['vest','diver','watch']; GLOVES=['work','fingerless']; HAND='art/gloves/'
def brand(im,x,y,r):
    """The Company's mark cut into a brass disc (Matt's picture of it, as on the baton: tools/make_arms.py)."""
    m=cv2.imread(ROOT+'art/weapons/company-mark-new.png',cv2.IMREAD_UNCHANGED); k=int(r*1.72); m=cv2.resize(m,(k,k),interpolation=cv2.INTER_AREA); a=m[...,3:4].astype(float)/255*.8; x0,y0=int(x-k/2),int(y-k/2); out=im.copy(); q=out[y0:y0+k,x0:x0+k].astype(float); out[y0:y0+k,x0:x0+k]=(q*(1-a)+np.array([24,52,70])*a).astype(np.uint8); return out
def disc(im,box):
    """Where a brass disc is in a picture: its middle and radius."""
    x0,x1,y0,y1=box; h=cv2.cvtColor(im[y0:y1,x0:x1],cv2.COLOR_BGR2HSV).astype(int); m=(h[...,0]>12)&(h[...,0]<26)&(h[...,1]>120)&(h[...,2]>120); m=ndi.binary_opening(m,iterations=2); lab,n=ndi.label(m); s=np.bincount(lab.ravel()); s[0]=0; ys,xs=np.where(lab==s.argmax()); return x0+(xs.min()+xs.max())/2,y0+(ys.min()+ys.max())/2,(xs.max()-xs.min()+ys.max()-ys.min())/4
def armor(name,tops):
    p=Piece(name); p.over=tops if name!='armor-watch' else [t for t in tops if t.name in ('top-sweater','top-shirt')]      # (the watch's quilted jacket goes over a shirt or a sweater, not over a coat)
    if name=='armor-vest': x,y,r=disc(p.pics['front'],(900,1400,350,900)); p.pics['front']=brand(p.pics['front'],x,y,r); p.mask['side']=np.zeros_like(p.mask['side']); print('   mark on the vest at',round(x),round(y),'r',round(r,1))
    return p
# ---- drawers ----
def drawers(B,c,X,N,tri,low=.092,top=.868):
    """The gray underclothes stop at the knee in the pictures; somebody left in them wears long drawers (Matt's card, Dec 20). Painted in the same gray, a facet a shade."""
    leg=(X[:,1]<top+.01)&(np.abs(X[:,0])<.30); ref=(X[:,1]<.84)&(X[:,1]>.60)&(np.abs(X[:,0])<.30)&(N[:,2]>.6); g=np.median(c[ref],0); rng=np.random.RandomState(5); j=rng.normal(0,.045,tri.max()+2)[tri]
    light=1+.10*np.clip(N[:,2],-1,1)+.05*np.clip(N[:,1],-1,1)-.10*np.clip(-np.sign(X[:,0])*N[:,0],0,1)*(X[:,1]>.35); new=g*(light*(1+j))[:,None]
    for y0,d,k in ((low+.012,.0016,.72),(low+.001,.0022,.62)): new=new*(1-(1-k)*np.exp(-((X[:,1]-y0)/d)**2))[:,None]
    f=(smoothstep(low-.0008,low+.0008,X[:,1])*(1-smoothstep(top-.004,top+.004,X[:,1]))*leg)[:,None]; return c*(1-f)+new*f
# ---- gloves ----
def reach(who,X):
    """How far up the arm from the wrist a point is (metres; under 0, down the hand), and how far off its middle."""
    J=JOINTS[who]; E,W=(np.array(J[k],float) for k in 'EW'); u=(E-W)/np.linalg.norm(E-W); q=X*np.stack([np.sign(X[:,0]),np.ones(len(X)),np.ones(len(X))],1)-W; t=q@u; return t,np.linalg.norm(q-t[:,None]*u,axis=1)
def glove(base,jonah,piece,cuff=.077):
    t,r=reach(base.who,base.b); on=(np.abs(base.b[:,0])>.30)&(r<.16); s=np.where(on,cuff-t,-.05); Wj,Ww=(np.array(JOINTS[w]['W'],float) for w in ('jonah',base.who)); side=np.stack([np.sign(base.b[:,0]),np.ones(len(base.b)),np.ones(len(base.b))],1); k=1.03 if base.who=='wren' else 1.; to=lambda P_:((P_*sg_(P_)-Ww)*k+Wj)*sg_(P_)
    if piece.name.endswith('fingerless'): s=np.where(on&(t<-.05),np.minimum(s,piece.inside(to(base.b),base.n)+.001),s)
    d=.0035+.0040*smoothstep(-.006,.004,t); s=np.where(on,s,-.05); q,T,(uv,nn,W,dd),e=clip((base.b+base.n*d[:,None])[base.vm],base.ti,s[base.vm],(base.uv,base.n[base.vm],base.W[base.vm],d[base.vm][:,None]))
    _,wi=np.unique(np.round(q/1e-6).astype(np.int64),axis=0,return_inverse=True); wi=wi.ravel(); nc,lab=connected_components(adj(np.zeros(wi.max()+1),wi[T]),directed=False); sz=np.bincount(lab[wi[T[:,0]]]); T=T[sz[lab[wi[T[:,0]]]]>60]; N=normals_welded(q,T,wi); main=len(T)
    ed=np.concatenate([T[:,[0,1]],T[:,[1,2]],T[:,[2,0]]]); we=wi[ed]; have=set(map(tuple,we.tolist())); E=ed[np.array([(b,a) not in have for a,b in we.tolist()])]; A_,B_=E[:,0],E[:,1]; n0=len(q); inn=lambda i:q[i]-nn[i]*(dd[i]+.003); m=len(E); r_=n0+np.arange(m)
    P=np.concatenate([q,inn(A_),inn(B_)]); N2=np.concatenate([N,N[A_],N[B_]]); U=np.concatenate([uv,uv[A_],uv[B_]]); W2=np.concatenate([W,W[A_],W[B_]]); T2=np.concatenate([T,np.stack([B_,A_,r_],1),np.stack([B_,r_,r_+m],1)]); u,i=np.unique(T2,return_inverse=True); G=dict(P=P[u],N=N2[u],uv=U[u],W=W2[u],T=i.reshape(-1,3),main=main)
    # painted as on Jonah's hand, whoever's it is
    o,h=texels(G['P'],G['N'],G['uv'],G['T'][:main],1024); m=h>=0; X=o[m][:,:3].astype(float); Nn=o[m][:,3:6].astype(float); Nn/=np.linalg.norm(Nn,axis=1,keepdims=True)+1e-9; cams={v:VIEW['jonah']['body-'+v] for v in YAW}; ap=arm_picture('jonah',piece.pics['side'],piece.mask['side'])
    c,tt,_=cover(piece.pics,piece.mask,cams,jonah.B,jonah.TB,to(X),Nn,ap,who='jonah',er=(3,3,4),front=1.1,sharp=2.6); c=fill(c,tt,X); G['im']=atlas_img(c,h,1024); G['m']=m; G['t']=t; return G
sg_=lambda P_:np.stack([np.where(P_[:,0]<0,-1.,1.),np.ones(len(P_)),np.ones(len(P_))],1)
def flat(name,W=1248,H=832):
    """The flat sheet for the player's own jointed hands, half as large: what is drawn runs on past its outline, and the paper between the two hands is white (bare fingers take their colour there)."""
    a=cv2.resize(cv2.imread(ROOT+HAND+name+'-flat.jpg'),(W,H),interpolation=cv2.INTER_AREA); i=ndi.distance_transform_edt(~ndi.binary_erosion(subject2(a),iterations=5),return_distances=False,return_indices=True); a=a[i[0],i[1]]; a[:500,W//2-55:W//2+55]=255; return a
def subject2(im): m=im.min(2)<238; lab,n=ndi.label(m); s=np.bincount(lab.ravel()); s[0]=0; return (s>5000)[lab]
# ---- the apron ----
def apron(base,piece,under):
    """The bib and the skirt of it, one sheet over whatever is under it, hung from the shoulders and belted: like loose.apron, but up to the chest. The straps and the belt are paint (apron_paint)."""
    M=piece.mask['front']; s,cx,cy=VIEW['jonah']['body-front'][:3]; rr=lambda y:int(round(cy-y*s)); col=M[:,int(cx-.02*s):int(cx+.02*s)].mean(1)>.9; rows=np.where(col)[0]; hi,lo=(cy-rows.min())/s,(cy-rows.max())/s; Y=np.arange(lo+.004,hi-.002,.004); half=[]
    for y in Y: q=[k for k in runs(M[rr(y)]) if k[0]<cx<k[1]]; half.append((q[0][1]-q[0][0])/2/s if q else np.nan)
    half=np.array(half); belt=(Y>.93)&(Y<1.06); wide=half>np.nanmedian(half[(Y>1.10)&(Y<1.22)])+.02; half[belt&wide]=np.nan; ok=~np.isnan(half); half=ndi.gaussian_filter1d(np.interp(Y,Y[ok],half[ok]),2); kx=np.interp(Y,loose.YL,loose.legs(base.who)['out']/loose.legs('jonah')['out'])
    nx,ny=13,24; ys=np.linspace(hi,lo,ny); A=np.concatenate([base.b]+[g['P'] for g in under]); A=A[(np.abs(A[:,0])<.24)&(A[:,2]>-.02)]; Z=np.zeros((ny,nx)); XS=np.zeros((ny,nx)); I=ORDER.index
    for j,y in enumerate(ys):
        w=np.interp(y,Y,half)*(np.interp(y,Y,kx) if y<.95 else 1.); XS[j]=xs=np.linspace(-w,w,nx); k=A[np.abs(A[:,1]-y)<.022]; e=np.array([k[np.abs(k[:,0]-x)<.022][:,2].max() if (np.abs(k[:,0]-x)<.022).any() else -9 for x in xs]); h=e.copy()
        for a in range(nx):
            for b in range(a+2,nx):
                for c in range(a+1,b): h[c]=max(h[c],e[a]+(e[b]-e[a])*(c-a)/(b-a)) if min(e[a],e[b])>-1 else h[c]
        Z[j]=np.maximum(h,h.max()-.04)
    Z=ndi.gaussian_filter(Z,(1.3,.6),mode='nearest')+(.009+.004*smoothstep(1.02,.90,ys))[:,None]
    for j in range(1,ny): Z[j]=np.maximum(Z[j],Z[j-1]-(.012 if ys[j]>1.0 else .006))
    P=np.stack([XS,np.repeat(ys[:,None],nx,1),Z],2).reshape(-1,3); id_=np.arange(nx*ny).reshape(ny,nx); t=[]
    for j in range(ny-1):
        for i in range(nx-1): a,b,c,d=id_[j,i],id_[j,i+1],id_[j+1,i],id_[j+1,i+1]; t+=[(a,c,b),(b,c,d)]
    t=np.array(t); N=normals(P,t); n=len(P); S=np.concatenate([base.b]+[g['P'] for g in under]); SW=np.concatenate([base.W]+[g['W'] for g in under]); f=S[:,2]>-.01; S,SW=S[f],SW[f]; tree=cKDTree(S)
    # (it moves just as what is right behind it does, or a knee came through it; between the two legs it is stretched from the one to the other)
    def at(x): d,i=tree.query(np.stack([x,P[:,1],P[:,2]],1),k=12); w=1/(d+.004)**2; return (SW[i]*w[:,:,None]).sum(1)/w.sum(1)[:,None]
    u=smoothstep(1.0,.90,P[:,1]); sd=smoothstep(-.035,.035,P[:,0]); far=np.maximum(np.abs(P[:,0]),.05); L=at(far)*sd[:,None]+at(-far)*(1-sd)[:,None]; W=at(P[:,0])*(1-u)[:,None]+L*u[:,None]; W/=W.sum(1,keepdims=True)+1e-9
    im=padded(piece.pics['front'],ndi.binary_erosion(M,iterations=3),1); x0,x1=cx-.22*s,cx+.22*s; y0,y1=cy-(hi+.02)*s,cy-(lo-.02)*s; tex=cv2.warpAffine(np.clip(im,0,255).astype(np.uint8),np.float32([[1024/(x1-x0),0,-x0*1024/(x1-x0)],[0,1024/(y1-y0),-y0*1024/(y1-y0)]]),(1024,1024),flags=cv2.INTER_LINEAR)
    jx=XS/np.maximum(np.abs(XS).max(1,keepdims=True),1e-6)*np.array([np.interp(y,Y,half) for y in ys])[:,None]*.985; uv=np.stack([(cx+jx.ravel()*s-x0)/(x1-x0),(cy-np.clip(P[:,1],lo+.003,hi-.003)*s-y0)/(y1-y0)],1)
    edge=list(id_[0,::-1])+list(id_[1:,0])+list(id_[-1,1:])+list(id_[1:-1,-1][::-1])+[id_[0,-1]]; e=np.array([(edge[i],edge[i+1]) for i in range(len(edge)-1)]); back=P-N*.004
    return dict(P=np.concatenate([P,back]),N=np.concatenate([N,-N]),uv=np.concatenate([uv,uv]),W=np.concatenate([W,W]),T=np.concatenate([t,t[:,::-1]+n,np.stack([e[:,0],e[:,0]+n,e[:,1]],1),np.stack([e[:,1],e[:,0]+n,e[:,1]+n],1)]),im=tex,top=hi)
def apron_paint(base,piece,on=None,R=1024):
    """The straps, the belt and the bib laid on what is under them (a top, or the body itself): colour, and how much of it."""
    o,h=texels(base.b[base.vm],base.n[base.vm],base.uv,base.ti,R) if on is None else texels(on['P'],on['N'],on['uv'],on['T'][:on['main']],R); m=h>=0; X=o[m][:,:3].astype(float); N=o[m][:,3:6].astype(float); N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-9; cams={v:VIEW['jonah']['body-'+v] for v in YAW}
    c,t,_=cover(piece.pics,piece.mask,cams,base.B,base.TB,X,N,None,er=(3,3,3),sharp=3.,sidebias=.35); c=fill(c,t,X); _,arm=armness(base.who,X); a=smoothstep(-.0012,.0012,piece.inside(X,N))*(X[:,1]>.94)*(arm<.45); full=atlas_img(c,h,R); al=np.zeros((R,R),np.float32); al[m]=a; return np.dstack([full,al*255])
# ---- the helmet ----
def helmet(hd,jonah):
    """The Company's helmet, off its three pictures of Jonah: as wide and as deep at each height as it is drawn, cut along its tilted rim, with a lip, an inside and a strap."""
    pics={v:pic(f'armor-helmet-{v}') for v in YAW}; masks={v:lift('armor-helmet','jonah-head',v,keep=300,holes=2500) for v in YAW}; x,y,r=disc(pics['front'],(500,1300,100,900)); pics['front']=brand(pics['front'],x,y,r); print('   mark on the helmet at',round(x),round(y),'r',round(r,1))
    cam=jonah.cams; shell_={v:cv2.morphologyEx(masks[v].astype(np.uint8),cv2.MORPH_OPEN,np.ones((1,141),np.uint8))>0 for v in YAW}; s,cx,cy=cam['front'][:3]; rows=np.where(shell_['front'].any(1))[0]; ys=(cy-rows)/s; wx=np.array([(np.where(shell_['front'][q])[0].max()-np.where(shell_['front'][q])[0].min())/2/s for q in rows]); ss,sx,sy=cam['side'][:3]; rs=np.where(shell_['side'].any(1))[0]; yb=(sy-rs)/ss; zf=np.array([(sx-np.where(shell_['side'][q])[0].min())/ss for q in rs]); zb=np.array([(sx-np.where(shell_['side'][q])[0].max())/ss for q in rs]); top=max(ys.max(),yb.max())
    # the rim: a line from front to back in the side picture
    cols=np.where(shell_['side'].any(0))[0]; low=np.array([np.where(shell_['side'][:,q])[0].max() for q in cols]); k=(cols>cols.min()+25)&(cols<cols.max()-25); f=np.polyfit((sx-cols[k])/ss,(sy-low[k])/ss,1); rim=lambda z:np.polyval(f,z)
    W=lambda y:np.interp(y,ys[::-1],wx[::-1]); ZF=lambda y:np.interp(y,yb[::-1],np.maximum.accumulate(zf)[::-1]); ZB=lambda y:np.interp(y,yb[::-1],np.minimum.accumulate(zb)[::-1]); mid=(ZF(top-.09)+ZB(top-.09))/2; n=34; th=np.arange(n)/n*2*np.pi; d=np.stack([np.sin(th),np.cos(th)],1)
    if hd is not jonah: a=hd.H[hd.H[:,1]>1.60]; S,Rr,tt,_=icp(jonah.H[jonah.H[:,1]>1.60],hd.H,40,.9)
    lev=np.concatenate([[0,.05,.16],np.linspace(.30,.97,6)]); rings=[]
    def ell(y,dx,dz): a=np.maximum(W(y),.004); b=np.maximum((ZF(y)-ZB(y))/2,.004); c_=(ZF(y)+ZB(y))/2; q=(np.abs(dx/a)**2.25+np.abs(dz/b)**2.25)**(-1/2.25); return dx*q,c_+dz*q
    for l in lev:
        P=np.zeros((n,3)); 
        for i,(dx,dz) in enumerate(d):
            yy=rim(0.)+.01
            for _ in range(25): x_,z_=ell(yy,dx,dz); yy=yy*.5+.5*(rim(z_)*(1-l)+top*l)
            P[i]=(x_,yy,z_)
        rings.append(P)
    P=rings; T=[]; add=lambda a,b:[T.extend([(a+i,a+(i+1)%n,b+i),(a+(i+1)%n,b+(i+1)%n,b+i)]) for i in range(n)]
    V=np.concatenate(P+[np.array([[0,top,mid]])]); 
    for j in range(len(lev)-1): add(j*n,(j+1)*n)
    k_=(len(lev)-1)*n; T+=[(k_+i,k_+(i+1)%n,len(lev)*n) for i in range(n)]; outer=len(T)
    c0=np.array([0,0,mid]); inn=P[0]+(c0-P[0])*np.array([1,0,1])*.10+np.array([0,.004,0]); inn2=P[2]+(c0-P[2])*np.array([1,0,1])*.12; b0=len(V); V=np.concatenate([V,inn,inn2]); 
    for i in range(n): j=(i+1)%n; T+=[(i,b0+i,j),(j,b0+i,b0+j),(b0+i,b0+n+i,b0+j),(b0+j,b0+n+i,b0+n+j)]
    # the strap: down in front of the ear and under the chin
    SM=masks['side']&~ndi.binary_dilation(shell_['side'],iterations=6); FM=masks['front']&~ndi.binary_dilation(shell_['front'],iterations=6); yr=np.arange((sy-np.where(SM.any(1))[0].max())/ss+.012,(sy-np.where(SM.any(1))[0].min())/ss,.012)[::-1]; L=[]
    for y in yr:
        a=np.where(SM[int(sy-y*ss)])[0]; b=np.where(FM[int(cy-y*s),int(cx):])[0]
        if len(a) and len(b): L.append((b.mean()/s,y,(sx-a.mean())/ss))
    L=np.array(L); L=ndi.median_filter(L,(3,1),mode='nearest'); L[:,0]=ndi.gaussian_filter1d(L[:,0],1.); L[:,2]=ndi.gaussian_filter1d(L[:,2],1.); q=np.where(SM.any(0))[0].min()+20; zc=(sx-q)/ss; yc=(cy-np.where(FM[:,int(cx-20):int(cx+20)].any(1))[0].max()+24)/s; end=L[-1]
    C=np.concatenate([[L[0]+np.array([.002,.022,-.002])],L,[end+(np.array([0,yc,zc])-end)*np.array([a,b,c_]) for a,b,c_ in ((.33,.5,.5),(.66,.85,.85),(1,1,1))]])
    if hd is not jonah: V=S*V@Rr.T+tt; C=S*C@Rr.T+tt
    # (laid on this head: outside the cheek at each place, in front of the ear, and under the chin)
    H_=hd.H; 
    for a in range(len(C)):
        if a<len(C)-3: pass
        else:
            q=(np.abs(H_[:,0]-C[a,0])<.012)&(np.abs(H_[:,2]-C[a,2])<.010)&(np.abs(H_[:,1]-C[a,1])<.03)
            if q.any(): C[a,1]=min(C[a,1],H_[q][:,1].min()-.0035)
    yc=C[-1,1]; full=np.concatenate([C,(C*[-1,1,1])[:-1][::-1]]); nn=full-np.stack([np.zeros(len(full)),np.maximum(full[:,1],yc+.035),full[:,2]],1); nn/=np.linalg.norm(nn,axis=1,keepdims=True); tn=np.gradient(full,axis=0); tn/=np.linalg.norm(tn,axis=1,keepdims=True); nn-=tn*(nn*tn).sum(1,keepdims=True); nn/=np.linalg.norm(nn,axis=1,keepdims=True)
    for _ in range(8): o,_i=hd.out(full); full=full+nn*np.clip(.0045-o,0,.006)[:,None]
    full[2:-2]=ndi.gaussian_filter1d(full,.7,axis=0)[2:-2]; sd=np.cross(tn,nn); m=len(full); b1=len(V); w_=.0075
    V=np.concatenate([V,full+sd*w_+nn*.0022,full-sd*w_+nn*.0022,full+sd*w_-nn*.002,full-sd*w_-nn*.002]); strap=len(T)
    for a in range(m-1):
        q=[b1+a,b1+m+a,b1+2*m+a,b1+3*m+a]; T+=[(q[0],q[0]+1,q[1]),(q[1],q[0]+1,q[1]+1),(q[2],q[0],q[2]+1),(q[0],q[0]+1,q[2]+1),(q[1],q[3],q[1]+1),(q[3],q[3]+1,q[1]+1),(q[2],q[2]+1,q[3]),(q[3],q[2]+1,q[3]+1)]
    T=np.array(T); N=normals(V,T); cen=V.mean(0)
    # (facing outward, whichever way each strip was laid)
    f=np.cross(V[T[:outer,1]]-V[T[:outer,0]],V[T[:outer,2]]-V[T[:outer,0]]); out=((V[T[:outer]].mean(1)-V[:len(lev)*n].mean(0))*f).sum(1); 
    if np.median(out)<0: T[:strap]=T[:strap][:,::-1]
    f=np.cross(V[T[strap:,1]]-V[T[strap:,0]],V[T[strap:,2]]-V[T[strap:,0]]); g=V[T[strap:]].mean(1); a_=np.array([np.arange(m-1).repeat(8)]).ravel(); out=((g-full[a_]*.5-full[a_+1]*.5)*f).sum(1); T[strap:]=np.where((out<0)[:,None],T[strap:][:,::-1],T[strap:]); N=normals(V,T)
    vm,ti,uv,_=unwrap(V,T,512,5); o,h=texels(V[vm],N[vm],uv,ti,512); mm=h>=0; X=o[mm][:,:3].astype(float); Nn=o[mm][:,3:6].astype(float); Nn/=np.linalg.norm(Nn,axis=1,keepdims=True)+1e-9; tri=h[mm]; back=(lambda A:((A-tt)@Rr)/S) if hd is not jonah else (lambda A:A); c,tt_,_=cover(pics,shell_,cam,back(V),T,back(X),Nn,front=1.3,sharp=2.4,er=(6,6,6),floor=.04); c=fill(c,tt_,X); black=np.array([42,38,36.]); rng=np.random.RandomState(3); j=rng.normal(0,.10,len(T)+1)
    # (which triangle a place is on: unwrap keeps their order)
    c=np.where((tri>=strap)[:,None],black*(1+j[tri])[:,None],np.where((tri>=outer)[:,None],c*.45,c)); im=atlas_img(c,h,512); P=V
    return P[vm],N[vm],uv,ti,im
