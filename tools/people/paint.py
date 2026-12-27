from where import *
from bake import *
from scipy.spatial import cKDTree
def rot_between(a,b):
    a=np.array(a,float)/np.linalg.norm(a); b=np.array(b,float)/np.linalg.norm(b); v=np.cross(a,b); c=a@b; vx=np.array([[0,-v[2],v[1]],[v[2],0,-v[0]],[-v[1],v[0],0]]); return np.eye(3)+vx+vx@vx/(1+c)
# the hanging arm of the side pictures: shoulder, elbow, wrist and fingertips in the picture
SIDEARM={'jonah':[(955,590),(972,885),(905,1125),(878,1330)],'wren':[(925,590),(952,885),(880,1125),(850,1330)]}
def texels(P,N,UV,T,R,grow=1.5,extra=None):
    A=np.concatenate([P,N]+([extra] if extra is not None else []),1); o,h=spread(T,UV*R,A,R,R,grow); return o,h
def cover(pics,masks,cams,P,T,X,N,armpic=None,who=None,arm=None,front=1.25,sharp=2.2,floor=.12,er=(5,5,8),hide=None,sidebias=1.,onesided=False,boost=None,grow=10,inner=False):
    """The colour of each point X (its normal N) from the front, back and side pictures: which way it faces decides how much of each."""
    col=np.zeros((len(X),pics['front'].shape[2])); tot=np.zeros(len(X)); parts={}
    for v,e in zip(('front','back','side'),er):
        if not masks[v].any(): continue                 # (a picture that is not asked)
        img=padded(pics[v],masks[v],e) if e else pics[v]; cam=cams[v]
        for flip in ((1,-1) if v=='side' and not onesided else (1,)):
            if flip==-1 and 'right' in pics: img=padded(pics['right'],masks['right'],e)      # (his two sides differ: a picture of the other one, turned to face as this one does)
            a=np.radians(YAW[v]); d=np.array([np.sin(a)*flip,0,np.cos(a)]); f=np.clip((N@d-floor)/(1-floor),0,1)**sharp*(front if v=='front' else sidebias if v=='side' else 1.)
            Q=X*[flip,1,1]; PP=P*[flip,1,1]; TT=T if flip==1 else T[:,::-1]
            zb,q=depth(PP,TT,v,cam); x,y,c=look(img,cam,v,Q); xi=np.clip((x/q).astype(int),0,zb.shape[1]-1); yi=np.clip((y/q).astype(int),0,zb.shape[0]-1); near=zb[yi,xi]; vis=(Q@np.array([np.sin(a),0,np.cos(a)]))>near-.012
            if hide is not None: vis&=~hide(v,flip,X,x,y)
            if inner and v=='side': vis|=(X[:,0]*N[:,0]<0)&(X[:,1]<.80)      # (the inside of a leg: as its outside, though the other one hides it)
            w=f*vis
            if boost is not None and v=='front': w=w*boost(X,N)
            if v=='side' and who is not None:
                ax,ay,fc,am=hang(who,X,N,flip,cam); f2=np.clip((fc-floor)/(1-floor),0,1)**sharp*sidebias; c2=samp(img if armpic is None else armpic,ax,ay); body=(1-am)*w*~(under_arm(who,x,y,grow)&(y>640-3*(grow-10)))
                w=body+am*f2; c=(c*body[:,None]+c2*(am*f2)[:,None])/np.maximum(w,1e-9)[:,None]
            col+=c*w[:,None]; tot+=w; parts[(v,flip)]=(c,w)
    return col,tot,parts
def fill(col,tot,X,eps=.02):
    """Points no picture shows take the colours of the nearest that one does."""
    out=col/np.maximum(tot,1e-9)[:,None]; bad=tot<eps; ok=~bad
    if bad.any() and ok.any():
        i=np.random.RandomState(0).permutation(np.where(ok)[0])[:120000]; t=cKDTree(X[i]); d,j=t.query(X[bad],k=6); w=1/(d+.002)**2; near=(out[i][j]*w[:,:,None]).sum(1)/w.sum(1)[:,None]; k=(tot[bad]/eps)[:,None]; out[bad]=out[bad]*k+near*(1-k)
    return out
def smoothstep(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
# how far down the hand from the wrist the thumb parts from it, the fingers part, and they end: on the shape, and in the picture (metres)
HANDS={'jonah':((0,.07,.135,.21,.25),(0,.060,.102,.192,.24)),'wren':((0,.07,.119,.205,.25),(0,.060,.102,.190,.24))}
def hang(who,X,N,flip,cam):
    """Where a point of an arm (it stands out in the shape) is in the side picture, whose arm hangs: each bone laid along its own there.
    Returns x, y in the picture, how much it faces the picture's eye there, and how much of an arm it is (0 to 1)."""
    J=JOINTS[who]; s=cam[0]; Q=X*[flip,1,1]; M=N*[flip,1,1]; pts=[np.array(J[k],float) for k in 'SEWT']; pp=[np.array(p,float) for p in SIDEARM[who]]
    xs=np.zeros(len(X)); ys=np.zeros(len(X)); fs_=np.zeros(len(X)); D=[]; res=[]
    for k in range(3):
        A,B=pts[k],pts[k+1]; u=(B-A)/np.linalg.norm(B-A); o=np.array([u[1]*-1,u[0],0]); o=o if o[0]>0 else -o; o-=u*(o@u); o/=np.linalg.norm(o); f=np.cross(o,u); f=f if f[2]>0 else -f
        r=Q-A; t=r@u; L_=np.linalg.norm(B-A); a,b=pp[k],pp[k+1]; e=(b-a)/np.linalg.norm(b-a); left=np.array([e[1],-e[0]]); left=left if left[0]<0 else -left
        z=t/L_; along=np.where(z<0,t*s,np.where(z>1,np.linalg.norm(b-a)+(t-L_)*s,z*np.linalg.norm(b-a)))
        if k==2: along=np.where(t<0,along,np.interp(t,HANDS[who][0],HANDS[who][1])*s)      # (the hand: where the thumb and the fingers part goes where they part in the picture, or the dark between them lands on the knuckles)
        q=a+along[:,None]*e+((r@f)*s)[:,None]*left
        res.append((q,M@o)); D.append(np.maximum(np.maximum(-t,t-L_),0))
    D=np.stack(D,1); w=np.exp(-(D-D.min(1,keepdims=True))/.018); w/=w.sum(1,keepdims=True)
    q=sum(w[:,[k]]*res[k][0] for k in range(3)); fc=sum(w[:,k]*res[k][1] for k in range(3))
    u=(pts[1]-pts[0])/np.linalg.norm(pts[1]-pts[0]); t=(Q-pts[0])@u; arm=smoothstep(-.01,.10,t)*smoothstep(.150,.205,Q[:,0]+.35*np.clip(1.30-Q[:,1],0,.12))
    dist=np.full(len(X),9.)
    for k in range(3): ab=pts[k+1]-pts[k]; tt=np.clip(((Q-pts[k])@ab)/(ab@ab),0,1.15); dist=np.minimum(dist,np.linalg.norm(Q-(pts[k]+tt[:,None]*ab),axis=1))
    arm*=1-smoothstep(.095,.125,dist)
    return q[:,0],q[:,1],fc,arm
def under_arm(who,x,y,grow=10):
    """Whether a place in the side picture is under his hanging arm there."""
    pp=[np.array(p,float) for p in SIDEARM[who]]; rad=[(78,66),(66,50),(52,74)]; d=np.zeros(len(x),bool); q=np.stack([x,y],1)
    for k in range(3):
        a,b=pp[k],pp[k+1]; ab=b-a; t=np.clip(((q-a)@ab)/(ab@ab),0,1); r=rad[k][0]+(rad[k][1]-rad[k][0])*t; d|=np.linalg.norm(q-(a+t[:,None]*ab),axis=1)<r+grow
    return d
def atlas_img(col,hit,R,grow=24):
    im=np.zeros((R,R,3),np.float32); m=hit>=0; im[m]=col; i=ndi.distance_transform_edt(~m,return_distances=False,return_indices=True); return im[i[0],i[1]]
def is_skin(im):
    lab=cv2.cvtColor(im,cv2.COLOR_BGR2LAB).astype(int); return (lab[...,1]>137)&(lab[...,2]>140)
def arm_picture(who,im,mask):
    """The side picture with only its hanging arm, its colours carried on past its edges."""
    H,W=mask.shape; y,x=np.mgrid[0:H,0:W]; u=under_arm(who,x.ravel().astype(float),y.ravel().astype(float),25).reshape(H,W); return padded(im,mask&u,4)
if __name__=='__main__':
    R=1024; rows=[]
    for who in ('jonah','wren'):
        d=np.load(WORK+f'{who}-light.npz'); B,TB,H,TH=load(who); b,bt=d['b'],d['bt']; nb=normals(b,bt); vm,ti,uv,a=unwrap(b,bt); P=b[vm]; N=nb[vm]
        o,h=texels(P,N,uv,ti,R); m=h>=0; X=o[m][:,:3].astype(float); Nn=o[m][:,3:6].astype(float); Nn/=np.linalg.norm(Nn,axis=1,keepdims=True)+1e-9
        pics={v:pic(f'{who}-body-{v}') for v in YAW}; masks={v:subject(pics[v]) for v in YAW}; cams={v:VIEW[who]['body-'+v] for v in YAW}
        c,t,_=cover(pics,masks,cams,B,TB,X,Nn,arm_picture(who,pics['side'],is_skin(pics['side'])),who=who); c=fill(c,t,X); im=atlas_img(c,h,R); cv2.imwrite(WORK+f'{who}-skin0.png',im)
        rows.append(np.hstack([render(P,ti,y,0,cen=(0,.75,0),span=1.6,W=420,H=700,UV=uv,tex=np.clip(im,0,255).astype(np.uint8)) for y in (0,45,90,135,180)]))
    cv2.imwrite(WORK+'look.png',np.vstack(rows)); cv2.imwrite(WORK+'look2.png',np.hstack([cv2.imread(WORK+f'{w}-skin0.png') for w in ('jonah','wren')]))
