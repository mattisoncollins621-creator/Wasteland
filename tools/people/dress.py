from where import *
from clothes import *
from rig import *
from town import SPEC, NEW
import loose
TOPS=['sweater','coat']; TROUSERS=['canvas','wool']
def armness(who,X):
    J=JOINTS[who]; pts=[np.array(J[q],float) for q in 'SEW']; Q=np.stack([np.abs(X[:,0]),X[:,1],X[:,2]],1); L_=[np.linalg.norm(pts[q+1]-pts[q]) for q in (0,1)]; D=[];Tt=[]
    for q in (0,1):
        u=(pts[q+1]-pts[q])/L_[q]; t=(Q-pts[q])@u; tc=np.clip(t,0,L_[q]) if q==0 else np.maximum(t,0); D.append(np.linalg.norm(Q-(pts[q]+tc[:,None]*u),axis=1)); Tt.append((t/L_[q]*.54) if q==0 else .54+t/L_[q]*.46)
    D=np.stack(D,1); q=D.argmin(1); t=np.where(q==0,Tt[0],Tt[1]); d=D.min(1); return t,(1-smoothstep(.10,.135,d))*smoothstep(.0,.22,t)*smoothstep(.14,.20,Q[:,0]+.4*np.clip(1.3-Q[:,1],0,.15))
def sdf(mask,subj):
    """How far inside a piece a place in the picture is (pixels; under 0, how far outside). The white round him counts as whatever of him is nearest."""
    other=cv2.morphologyEx((subj&~mask).astype(np.uint8),cv2.MORPH_OPEN,np.ones((9,9),np.uint8))>0; a=ndi.distance_transform_edt(~mask); b=ndi.distance_transform_edt(~other); lab=a<b; return np.where(lab,ndi.distance_transform_edt(lab),-ndi.distance_transform_edt(~lab))
class Piece:
    def __init__(s,name):
        s.name=name; s.kind=name.split('-')[0].replace('armor','top').replace('apron','top'); s.armor=name.startswith('armor'); s.spec=SPEC.get(name,{}); s.over=[]; s.town=name.split('-',1)[-1] in NEW; s.off=outline_offsets(name); s.pics={v:pic(f'{name}-{v}') for v in YAW}; s.mask={v:lift(name,'jonah-body',v) for v in YAW}
        if s.spec.get('right'): s.pics['right']=pic(name+'-right')[:,::-1].copy(); s.mask['right']=lift(name+'-right',None,None,a=s.pics['right'],b=pic('jonah-body-side'))
        s.sd={v:sdf(s.mask[v],subject(s.pics[v])|subject(pic(f'jonah-body-{v}'))).astype(np.float32) for v in ('front','back')}
        if s.spec.get('apron'):      # (what hangs below the hem is the apron, a piece of its own: loose.py)
            for v in s.sd: c=VIEW['jonah']['body-'+v]; y=(c[2]-np.arange(2304)-.5)/c[0]; s.sd[v]=np.minimum(s.sd[v],((y-s.spec['hem'])*c[0])[:,None]).astype(np.float32)
        # (from the side his hand hangs over the hem: the cloth around it is carried on over the gap)
        m=s.mask['side'].copy(); 
        if s.kind=='trousers': s.side=m
    def inside(s,X,N):
        out=np.zeros(len(X)); w=np.zeros(len(X))
        for v,sg in (('front',1),('back',-1)):
            f=np.clip(N[:,2]*sg,0,1)+.02; c=VIEW['jonah']['body-'+v]; d=samp(s.sd[v],c[1]+sg*X[:,0]*c[0],c[2]-X[:,1]*c[0])[:,0]/c[0]; out+=f*d; w+=f
        return out/w
    def thick(s,who,X,N):
        o=s.off; y=X[:,1]; g=lambda q:np.interp(y,YS,o[q]); inner=(y<.80)&(N[:,0]*np.sign(X[:,0])<0)
        m0,m1,m2=s.spec.get('most',(.03,.033,.024)); side=np.minimum(np.where(inner,g('inn'),g('out')),m0); z=np.where(N[:,2]>0,np.minimum(g('fore'),m1),np.minimum(g('aft'),m2)); h=N[:,0]**2+N[:,2]**2+1e-9; d=(N[:,0]**2*side+N[:,2]**2*z)/h
        t,a=armness(who,X); arm=np.interp(t,o['ts'],o['arm']); d=d*(1-a)+arm*a; up=np.clip(N[:,1],0,1)**2*(y>1.2); d=d*(1-up)+up*np.interp(.02,o['ts'],o['arm']); return np.maximum(d,.005)
def even(A,D,d,n): 
    for _ in range(n): d=.5*d+.5*(D@A@d)
    return d
class Base:
    def __init__(s,who):
        d=np.load(WORK+f'{who}-light.npz'); s.who=who; s.B,s.TB,s.H,s.TH=load(who); s.b,s.bt=d['b'],d['bt']; s.J=skeleton(who,s.B); s.W=weights(who,s.b,s.bt,s.J,s.B,s.TB); s.n=normals(s.b,s.bt)
        w=np.clip((s.b[:,1]-.13)/.06,0,1)*np.clip((JOINTS[who]['W'][0]-.02-np.abs(s.b[:,0]))/.05,0,1); s.g=smooth(s.b,s.bt,w,14); s.gn=normals(s.g,s.bt)      # what clothes are made on: the vest's and shorts' edges out of it
        s.vm,s.ti,s.uv,_=unwrap(s.b,s.bt); s.A=adj(s.b,s.bt); s.D=diags(1/np.asarray(s.A.sum(1)).ravel())
def boots(base,piece,Q):
    """Feet become boots: the bare foot's points, seen from a line inside it, are pushed out to the drawn boot's own shape
    (how high it is along its length off the side picture, its sole the outline of the foot with room round it, flat below)."""
    b=base.b; w=np.clip((.13-b[:,1])/.03,0,1); g=smooth(b,base.bt,w,40); s_,sx,sy=VIEW['jonah']['body-side'][:3]; M=piece.mask['side']; zs=np.linspace(-.16,.19,71); top=[]
    for z in zs:
        c=M[int(sy-.17*s_):int(sy+.004*s_),int(sx-z*s_)-1:int(sx-z*s_)+2].any(1)[::-1]; k=np.argmin(c[12:]) if not c[12:].all() else len(c)-12; top.append((k+12)/s_ if c[12:20].any() else 0)
    top=np.array(top); on=np.where(top>.02)[0]; z0,z1=zs[on[0]],zs[on[-1]]; top=np.convolve(np.pad(np.where(top>.02,top,np.interp(zs,zs[on],top[on])),2,mode='edge'),np.ones(5)/5,'valid')
    from scipy.spatial import ConvexHull
    for sg in (1,-1):
        m=(b[:,1]<.125)&(np.sign(b[:,0])==sg); X=g[m]*[sg,1,1]; low=X[X[:,1]<.055][:,[0,2]]; lo,hi=low[:,1].min(),low[:,1].max()
        # (its length is the drawn boot's)
        zz=lambda z: z0+.004+(z-lo)/(hi-lo)*(z1-z0-.008); H=low.copy(); H[:,1]=zz(H[:,1]); H[:,0]+=.007; H=H[ConvexHull(H).vertices]; im=np.zeros((520,320),np.uint8); q=lambda P_:np.stack([(P_[:,0]-.02)*1000,(P_[:,1]+.25)*1000],1); cv2.fillPoly(im,[np.round(q(H)).astype(np.int32)],1)
        im=cv2.dilate(im,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(17,17))); im=(cv2.GaussianBlur(im.astype(np.float32),(0,0),9)>.5); im[:int((z0+.25)*1000)]=False; im[int((z1+.25)*1000):]=False; im=(cv2.GaussianBlur(im.astype(np.float32),(0,0),6)>.5); D=((ndi.distance_transform_edt(~im)-ndi.distance_transform_edt(im))/1000).astype(np.float32)
        def dplan(P_): r=q(P_[...,[0,2]].reshape(-1,2)); return ndi.map_coordinates(D,[r[:,1],r[:,0]],order=1,mode='nearest').reshape(P_.shape[:-1])
        welt=.024
        def inside(P_):
            y=P_[...,1]; tp=np.interp(P_[...,2],zs,top); t=np.clip((y-welt)/np.maximum(tp-welt,.004),0,1); hw=.044; r=np.where(y<welt,0,.003+hw*(1-(1-t**2.3)**(1/2.3))); return (y>=0)&(y<=tp)&(dplan(P_)<=-r)
        Y=X.copy(); Y[:,2]=zz(X[:,2]); Y[:,0]+=.007; a=np.array([.148+.005,.034,z0+.055]); e=np.array([.166+.005,.028,z1-.050]); ab=e-a; t=np.clip(((Y-a)@ab)/(ab@ab),0,1); o=a+t[:,None]*ab; d=Y-o; d/=np.linalg.norm(d,axis=1,keepdims=True)+1e-9
        R_=np.linspace(0,.2,401); P_=o[:,None]+d[:,None]*R_[None,:,None]; ins=inside(P_); out=np.where(ins.all(1),400,np.argmin(ins,1)); N_=o+d*R_[np.maximum(out-1,0)][:,None]
        # (the edge of the sole is a line: what lies near it goes onto it)
        dp=dplan(N_); edge=(N_[:,1]<.013)&(dp>-.012); 
        if edge.any():
            for _ in range(6): gx=(dplan(N_[edge]+[.002,0,0])-dplan(N_[edge]-[.002,0,0]))/.004; gz=(dplan(N_[edge]+[0,0,.002])-dplan(N_[edge]-[0,0,.002]))/.004; dd=dplan(N_[edge]); K=N_[edge]; K[:,0]-=gx*dd*.8; K[:,2]-=gz*dd*.8; N_[edge]=K
            K=N_[edge]; K[:,1]=0; N_[edge]=K
        fl=(~edge)&(N_[:,1]<.004); N_[fl,1]=0; f=(1-smoothstep(.070,.115,b[m,1]))[:,None]; Q[m]=Q[m]*(1-f)+N_*[sg,1,1]*f
    return Q
near_any=lambda P_,o_,u_,sg:(np.linalg.norm(np.cross(P_-o_,u_),axis=1)<.11)&(np.sign(P_[:,0])==sg)
def garment(base,piece,under=()):
    """One piece of clothing on one body: its points, triangles, place in the body's picture, bones, and how far inside itself each point is."""
    s=piece.inside(base.b,base.n); d=even(base.A,base.D,piece.thick(base.who,base.b,base.n),4)
    for u in under:                                 # a top goes over any trousers: half a centimetre outside them
        su=u.inside(base.b,base.n); du=even(base.A,base.D,u.thick(base.who,base.b,base.n),4); d=np.maximum(d,np.where(su>-.02,du+.005,0)*smoothstep(1.02,.96,base.b[:,1]) if False else np.where((su>-.02)&(base.b[:,1]<1.02),du+.005,0))
    if under: d=even(base.A,base.D,d,2)
    # (armor goes over any top: a centimetre outside all of them)
    for u in piece.over: su=u.inside(base.b,base.n); du=even(base.A,base.D,u.thick(base.who,base.b,base.n),4); d=np.maximum(d,np.where(su>-.01,du+.009,0))
    if piece.over: d=even(base.A,base.D,d,2)
    # (pushed straight out from what it is on, never up or down: a hem, a waistband and a cuff stay level)
    n=base.gn.copy(); low=1-smoothstep(1.05,1.25,base.b[:,1]); _,a=armness(base.who,base.b); low=low*(1-a); n[:,1]*=1-low; ax=np.zeros_like(n); E,Wr=(np.array(JOINTS[base.who][q],float) for q in 'EW'); u=(Wr-E)/np.linalg.norm(Wr-E); ax=np.stack([np.sign(base.b[:,0])*u[0],np.full(len(n),u[1]),np.full(len(n),u[2])],1); n-=ax*((n*ax).sum(1)*a)[:,None]; n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-9
    if piece.kind=='trousers': fl=1-smoothstep(.05,.09,base.b[:,1]); n=n*(1-fl)[:,None]+base.gn*fl[:,None]
    Q=base.g+n*d[:,None]
    if piece.kind=='trousers':
        Q=boots(base,piece,Q); k=(smoothstep(.040,.062,Q[:,1])*(1-smoothstep(.135,.175,Q[:,1])))[:,None]
        for _ in range(7): Q=Q+k*.5*(base.D@base.A@Q-Q)                        # (from the shaft over the instep without a step)
    if piece.spec.get('legs'): Q=loose.straight(base,piece,Q)
    y0=.862; skirt=piece.spec.get('skirt')
    if piece.kind=='top' and piece.town and not skirt and not piece.spec.get('legs'): y0=piece.spec.get('hem') or loose.spans(piece.name)['hem']
    if piece.kind=='top' and piece.town and not piece.spec.get('legs'): s=np.where((base.b[:,1]<y0+.12)&(np.abs(base.b[:,0])<.30),base.b[:,1]-y0,s)      # (cut level above the crotch: the skirt is made on from there)
    vm=base.vm
    q,t,(uv,nn,g,W,si,yy),e=clip(Q[vm],base.ti,s[vm],(base.uv,base.gn[vm],base.g[vm],base.W[vm],s[vm],base.b[vm]))
    # loose crumbs go; then every open edge is turned in to the body, so that a hem, a cuff and a collar have a thickness
    _,wi=np.unique(np.round(q/1e-6).astype(np.int64),axis=0,return_inverse=True); wi=wi.ravel(); nc,lab=connected_components(adj(np.zeros(wi.max()+1),wi[t]),directed=False); sz=np.bincount(lab[wi[t[:,0]]]); keep=sz[lab[wi[t[:,0]]]]>60; t=t[keep]
    if skirt:
        u,i=np.unique(t,return_inverse=True); t=i.reshape(-1,3); q=q[u]; q,t,uv,X,hem=loose.skirt(base,piece,q,t,dict(nn=nn[u],g=g[u],W=W[u],si=si[u],yy=yy[u]),y0); nn,g,W,si,yy=(X[k] for k in ('nn','g','W','si','yy')); _,wi=np.unique(np.round(q/1e-6).astype(np.int64),axis=0,return_inverse=True); wi=wi.ravel()
    N=normals_welded(q,t,wi); main=len(t); lowq=(yy[:,1]<1.05)&(np.abs(si)<.03) if piece.kind=='top' else (np.abs(si)<.03); q[lowq,1]=yy[lowq,1]*1.0
    ed=np.concatenate([t[:,[0,1]],t[:,[1,2]],t[:,[2,0]]]); we=wi[ed]; have=set(map(tuple,we.tolist())); op=np.array([(y_,x_) not in have for x_,y_ in we.tolist()]); E=ed[op]; A_,B_=E[:,0],E[:,1]
    out=np.cross(q[B_]-q[A_],N[A_]+N[B_]); out/=np.linalg.norm(out,axis=1,keepdims=True)+1e-9
    # (the edge drawn out smooth: it was cut through triangles two and three centimetres wide)
    nb={}; [ (nb.setdefault(x_,[]).append(y_),nb.setdefault(y_,[]).append(x_)) for x_,y_ in we[op].tolist() ]
    ids=np.array(sorted(nb)); pos=np.zeros((wi.max()+1,3)); pos[wi]=q; o0=np.zeros((wi.max()+1,3)); np.add.at(o0,wi[A_],out); np.add.at(o0,wi[B_],out); o0/=np.linalg.norm(o0,axis=1,keepdims=True)+1e-9; was=pos.copy()
    two=np.array([len(set(nb[x_]))>=2 for x_ in ids]); L_=np.array([nb[x_][0] for x_ in ids]); R_=np.array([nb[x_][-1] for x_ in ids])
    neckline=pos[ids][:,1]>1.38; two2=two[:,None]
    for it in range(60):
        if it==8: two2=two2&~neckline[:,None]                 # (a collar keeps its opening; a hem, a cuff and a waistband are drawn quite level)
        mv=(pos[L_]+pos[R_])/2-pos[ids]; along=(mv*o0[ids]).sum(1,keepdims=True)*o0[ids]; pos[ids]+=np.where(two2,along*.5,0)
    if piece.spec.get('close'): pos=loose.close(base,pos,ids[neckline],piece.spec['close'])
    # (a cuff and a rolled sleeve end in one flat ring round the arm)
    levels=[]
    if piece.kind=='top':
        E3,W3=(np.array(JOINTS[base.who][k_],float) for k_ in 'EW'); up_=np.array([0,1.,0])
        for sg in (1,-1):
            u_=(W3-E3)*[sg,1,1]; u_/=np.linalg.norm(u_); e1=np.cross(u_,up_); e1/=np.linalg.norm(e1); e2=np.cross(u_,e1); o_=E3*[sg,1,1]; on=np.abs(pos[ids][:,0])>E3[0]-.09
            on&=(np.sign(pos[ids][:,0])==sg)&(pos[ids][:,1]<E3[1]+.12)&(np.linalg.norm(np.cross(pos[ids]-o_,u_),axis=1)<.085); 
            if on.sum()<6: continue
            p_=pos[ids[on]]-o_; t_=p_@u_; F=np.stack([np.ones(len(p_)),p_@e1,p_@e2],1); k=np.linalg.lstsq(F,t_,rcond=None)[0]; r_=np.abs(t_-F@k)<.02
            if r_.sum()>5: k=np.linalg.lstsq(F[r_],t_[r_],rcond=None)[0]
            pos[ids[on]]+=((F@k-t_)[:,None])*u_; levels.append((o_,u_,e1,e2,k,sg)); print('   cuff',sg,on.sum(),'moved up to',round(float(np.abs(F@k-t_).max()),4))
    isedge=np.zeros(len(pos),bool); isedge[ids]=True
    for o_,u_,e1,e2,k,sg in levels:                           # (and nothing of the sleeve hangs out past it)
        p_=pos-o_; near=(np.linalg.norm(np.cross(p_,u_),axis=1)<.085)&(np.sign(pos[:,0])==sg)&~isedge; over_=p_@u_-(k[0]+(p_@e1)*k[1]+(p_@e2)*k[2]); mv_=near&(over_>-.004)&(over_<.05); pos[mv_]-=(over_[mv_]+.004)[:,None]*u_
        # (and it is round: the ball of the thumb had pushed a corner of it out)
        ax_=lambda P_:o_+((P_-o_)@u_)[:,None]*u_; r_=np.linalg.norm(pos-ax_(pos),axis=1); ring=isedge&near_any(pos,o_,u_,sg); 
        t_=(pos-o_)@u_; e_=np.median(t_[ring]) if ring.any() else 0
        if ring.sum()>5 and e_>.16:      # (at the wrist only: a rolled sleeve stands on the bend of the arm)
            rm=np.median(r_[ring])*1.10; k_=(np.sign(pos[:,0])==sg)&(r_<.11)&(np.abs(t_-e_)<.05)&(r_>rm); f_=np.clip(1-np.abs(t_[k_]-e_)/.05,0,1)[:,None]; c_=ax_(pos[k_]); pos[k_]=c_+(pos[k_]-c_)*(1-f_+f_*(rm/r_[k_])[:,None]); print('   round',int(k_.sum()),'rm',round(float(rm),4))
    shift=pos-was; ln=np.linalg.norm(shift,axis=1,keepdims=True); shift*=np.minimum(1,.03/np.maximum(ln,1e-9)); q=q+shift[wi]; g=g+shift[wi]
    # (the same way out for both sides of a corner)
    acc=np.zeros((wi.max()+1,3)); np.add.at(acc,wi[A_],out); np.add.at(acc,wi[B_],out); acc/=np.linalg.norm(acc,axis=1,keepdims=True)+1e-9; oA,oB=acc[wi[A_]],acc[wi[B_]]; deep=np.where(yy[:,1]>1.38,.016,.006)[:,None]; inn=lambda i,o:g[i]-nn[i]*deep[i]-o*np.where(yy[i,1:2]>1.38,.012,.002)
    m=len(E); base_i=len(q); P2=[q,q[A_],q[B_],inn(A_,oA),inn(B_,oB)]; N2=[N,oA,oB,oA,oB]; U2=[uv,uv[A_],uv[B_],uv[A_],uv[B_]]; W2=[W,W[A_],W[B_],W[A_],W[B_]]; S2=[si,si[A_],si[B_],si[A_],si[B_]]; r=base_i+np.arange(m); T2=[t,np.stack([r+m,r,r+2*m],1),np.stack([r+m,r+2*m,r+3*m],1)]
    q,N,uv,W,si=(np.concatenate(x) for x in (P2,N2,U2,W2,S2))
    if piece.kind=='top': hd,nk=ORDER.index('Head'),ORDER.index('neck_01'); W=W.copy(); pass      # (a collar moves just as the neck in it does, or the skin comes through)
    t=np.concatenate(T2); u,i=np.unique(t,return_inverse=True); G=dict(main=main,P=q[u],N=N[u],uv=uv[u],W=W[u],s=si[u],T=i.reshape(-1,3),inside=s,d=d,rim=u>=base_i+2*m); return loose.lining(G,hem+.14) if skirt else loose.lining(G,piece.spans['hem']+.12) if piece.spec.get('legs') else G      # (rim: the turned-in side of an edge)
def normals_welded(q,t,wi):
    f=np.cross(q[t[:,1]]-q[t[:,0]],q[t[:,2]]-q[t[:,0]]); n=np.zeros((wi.max()+1,3)); [np.add.at(n,wi[t[:,c]],f) for c in range(3)]; n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-12; return n[wi]
def paint_garment(base,piece,G,R=1024):
    """The piece's own picture on the body's unwrapped surface, with which part of it the piece covers."""
    o,h=texels(G['P'],G['N'],G['uv'],G['T'][:G['main']],R); m=h>=0; X=o[m][:,:3].astype(float); N=o[m][:,3:6].astype(float); N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-9
    cams={v:VIEW['jonah']['body-'+v] for v in YAW}; ap=arm_picture('jonah',piece.pics['side'],piece.mask['side']) if piece.kind=='top' else None
    masks=dict(piece.mask); 
    if piece.kind=='trousers':
        y,x=np.mgrid[0:2304,0:1728]; masks['side']=piece.mask['side']&~under_arm('jonah',x.ravel().astype(float),y.ravel().astype(float),6).reshape(2304,1728)
        if piece.town: hs=ndi.binary_dilation(is_skin(piece.pics['side'])&(y<int(cams['side'][2]-.6*cams['side'][0])),iterations=7); masks['side']&=~hs      # (his hand is not cloth)
    if piece.spec.get('apron'):                     # (the jacket under the apron: nothing of the apron on it)
        for v in masks: masks[v]=masks[v]&~loose.apron_paint(piece.pics[v])
        ap=arm_picture('jonah',piece.pics['side'],masks['side'])
    if piece.spec.get('sash'):                      # (the sash is painted from in front and behind, where it runs straight: from the side it lies elsewhere on every body)
        for v in ('side','right'): hs=cv2.cvtColor(piece.pics[v],cv2.COLOR_BGR2HSV); masks[v]=masks[v]&~ndi.binary_dilation((hs[...,2]>120)&(hs[...,1]<70),iterations=9)
        ap=arm_picture('jonah',piece.pics['side'],masks['side'])
    if piece.spec.get('vest'):                      # (a sleeve has none of the vest's armhole on it)
        lum=piece.pics['side'].max(2); ap=arm_picture('jonah',piece.pics['side'],masks['side']&~ndi.binary_dilation(lum<piece.spec['vest'],iterations=7))
    if piece.spec.get('notch'): hs=cv2.cvtColor(piece.pics['front'],cv2.COLOR_BGR2HSV); gap=(hs[...,1]<45)&(hs[...,2]>85); gap[:int(cams['front'][2]-.90*cams['front'][0])]=False; masks['front']=masks['front']&~ndi.binary_dilation(gap,iterations=5)      # (a gap in the hem is cloth: hems are level here)
    how=dict(sharp=3.4,sidebias=.75,grow=34,inner=True) if piece.town else {}
    c,t,_=cover(piece.pics,masks,cams,base.B,base.TB,X,N,ap,who='jonah' if piece.kind=='top' else None,er=(4,4,6),**how); c=fill(c,t,X)
    if piece.spec.get('vest'): aw=G['W'][:,[i for i,b in enumerate(ORDER) if 'arm' in b or b.startswith('hand')]].sum(1); c=loose.two_cloths(X,N,c,texels(G['P'],G['N'],G['uv'],G['T'][:G['main']],R,extra=aw[:,None])[0][m][:,6],piece.spec['vest'])
    if piece.kind=='trousers':                      # the sole: one dark band round the boot, and all of it below
        s_,sx,sy=VIEW['jonah']['body-side'][:3]; k=piece.pics['side'][int(sy-.016*s_):int(sy-.006*s_),int(sx-.10*s_):int(sx+.08*s_)].reshape(-1,3).astype(float); k=k[k.sum(1)<600]; sole=np.median(k,0); f=(1-smoothstep(.0195,.0225,X[:,1]))[:,None]; c=c*(1-f)+sole*f
    im=atlas_img(c,h,R); return im,m
if __name__=='__main__':
    P={**{'top-'+n:Piece('top-'+n) for n in TOPS},**{'trousers-'+n:Piece('trousers-'+n) for n in TROUSERS}}; rows=[]
    import time
    for who in ('jonah','wren'):
        B=Base(who); sk=cv2.imread(WORK+f'{who}-skin1.png'); under=[P['trousers-'+n] for n in TROUSERS]; G={}
        for n,p in P.items(): t0=time.time(); G[n]=garment(B,p,under if p.kind=='top' else ()); G[n]['im'],G[n]['m']=paint_garment(B,p,G[n]); print(who,n,'triangles',len(G[n]['T']),round(time.time()-t0,1),'s')
        for a,b in (('sweater','canvas'),('coat','wool')):
            top,tr=G['top-'+a],G['trousers-'+b]; tex=sk.astype(np.float32).copy()
            for g in (tr,top): tex[g['m']]=g['im'][g['m']]
            hide=lambda s,T,mg:~((s[T]>mg).all(1)); st=np.maximum(top['inside'],tr['inside'])[B.vm]
            keep=B.ti[hide(np.maximum(st,-9),B.ti,.012)&~(side_of(B.b[B.vm],CUT[who])[B.ti]>0).all(1)]; ts=P['top-'+a].inside(tr['P'],tr['N']); kt=tr['T'][hide(ts,tr['T'],.02)]
            PP=np.concatenate([B.b[B.vm],tr['P'],top['P']]); UU=np.concatenate([B.uv,tr['uv'],top['uv']]); o1=len(B.vm); o2=o1+len(tr['P']); TT=np.concatenate([keep,kt+o1,top['T']+o2]); print(' dressed',a,b,len(TT))
            rows.append(np.hstack([render(PP,TT,y,p_,cen=(0,.76,0),span=1.62,W=420,H=700,UV=UU,tex=np.clip(tex,0,255).astype(np.uint8)) for y,p_ in ((0,0),(45,0),(90,0),(135,0),(180,0),(30,-40))]))
    cv2.imwrite(WORK+'look.png',np.vstack(rows))
