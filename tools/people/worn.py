"""What is worn on the head and made here, not by Meshy: a harbor man's cap and round wire glasses (build D). Each is a few flat colours,
a small palette of its own: one triangle, one shade, as the pictures are painted."""
from where import *
from hair import *
def palette(cols):
    """An 8 by 8 picture of colours (BGR), and where each is on it."""
    im=np.zeros((512,512,3),np.uint8); 
    for i,c in enumerate(cols): y,x=divmod(i,8); im[y*64:y*64+64,x*64:x*64+64]=c
    return im,lambda i:((i%8+.5)/8,(i//8+.5)/8)
def flat(P,T,shade,at):
    """Every triangle with its own points, so that each is one flat facet of one shade."""
    q=P[T].reshape(-1,3); t=np.arange(len(q)).reshape(-1,3); n=np.cross(q[t[:,1]]-q[t[:,0]],q[t[:,2]]-q[t[:,0]]); n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-12; uv=np.repeat(np.array([at(s) for s in shade]),3,0); return q,np.repeat(n,3,0),uv,t
def out_from(hd,o,d,back=.0):
    """How far from o, along each way d, the outside of the head is."""
    r=np.zeros(len(d))
    for i,v in enumerate(d): X=hd.H-o; a=X@v; q=np.linalg.norm(X-a[:,None]*v,axis=1); m=(a>0)&(q<.011); r[i]=a[m].max() if m.any() else np.nan
    ok=~np.isnan(r); return np.interp(np.arange(len(r)),np.where(ok)[0],r[ok])
def cap(hd,eye):
    tilt=.20; n=30; up=np.array([0,np.cos(tilt),-np.sin(tilt)]); fw=np.array([0,np.sin(tilt),np.cos(tilt)]); rt=np.array([1.,0,0]); f=hd.H[(np.abs(hd.H[:,0])<.02)&(np.abs(hd.H[:,1]-(eye+.052))<.006)]; front=f[f[:,2].argmax()]; o=np.array([0,eye+.052,(hd.H[hd.H[:,1]>eye+.03][:,2].max()+hd.H[hd.H[:,1]>eye+.03][:,2].min())/2]); o=o+up*((front-o)@up)
    th=np.arange(n)/n*2*np.pi; d=np.sin(th)[:,None]*rt+np.cos(th)[:,None]*fw; r0=out_from(hd,o,d); r0=(np.roll(r0,1)+2*r0+np.roll(r0,-1))/4; high=((hd.H-o)@up).max()
    rings=[(0,.0055,1.),(.026,.0065,1.),(.029,.012,1.),(.050,.017,1.),(max(high*.72,.075),.012,.94),(high+.006,.0,.62)]; P=[o+d*((r0*k+a)[:,None])+up*h for h,a,k in rings]+[(o+up*(high+.012))[None]]; P=np.concatenate(P); T=[];S=[]; rng=np.random.RandomState(7); m=len(rings)
    # (the crown leans a little back and to one side, as a worn one does)
    for j in range(m-1):
        for i in range(n):
            a,b=j*n+i,j*n+(i+1)%n; c,e=a+n,b+n; band=j<1; q=[(a,b,c),(b,e,c)] if (i+j)%2 else [(a,b,e),(a,e,c)]
            for t in q: T.append(t); S.append((16+rng.randint(3)) if band or j==1 else rng.randint(12))
    top=len(P)-1
    for i in range(n): T.append(((m-1)*n+i,(m-1)*n+(i+1)%n,top)); S.append(rng.randint(12))
    # the peak: from temple to temple, forward and a little down, with an underside
    k0=len(P); arc=np.linspace(-1.18,1.18,13); R=np.interp(np.mod(arc,2*np.pi),np.r_[th,2*np.pi],np.r_[r0,r0[0]]); w=np.cos(arc/1.18*np.pi/2)**.7; A=[]
    for s_ in (0,1):
        dd=np.sin(arc)[:,None]*rt+np.cos(arc)[:,None]*fw; A+=[o+dd*(R+.004)[:,None]+up*(.004-.004*s_),o+dd*((R+.004)[:,None])+fw*(w*.052)[:,None]+up*(-.010*w-.004*s_+.001)[:,None]]
    P=np.concatenate([P]+A); g=len(arc)
    for i in range(g-1):
        a,b,c,e=k0+i,k0+i+1,k0+g+i,k0+g+i+1; T+=[(a,c,b),(b,c,e)]; S+=[20+rng.randint(3)]*2; a,b,c,e=(x+2*g for x in (a,b,c,e)); T+=[(a,b,c),(b,e,c)]; S+=[23]*2; a,b=k0+g+i,k0+g+i+1; T+=[(a,a+2*g,b),(b,a+2*g,b+2*g)]; S+=[20]*2
    k1=len(P); P=np.concatenate([P,o+d*((r0-.004)[:,None])+up*.003])                 # (the band turned in to the head: no gap seen from below)
    for i in range(n): j=(i+1)%n; T+=[(i,k1+i,j),(j,k1+i,k1+j)]; S+=[23]*2
    navy=np.array([78,60,46.]); cols=[navy*f_ for f_ in np.linspace(.78,1.22,12)]+[navy]*4+[navy*f_ for f_ in (.52,.58,.64)]+[navy*.5]+[navy*f_ for f_ in (.60,.68,.76)]+[navy*.36]
    im,at=palette([np.clip(c,0,255) for c in cols]); return (*flat(P,np.array(T),S,at),im,(o,d,r0,up))
def tube(a,b,r,k=4):
    """A thin square rod from a to b."""
    u=(b-a)/np.linalg.norm(b-a); e=np.cross(u,[0,1,0.01]); e/=np.linalg.norm(e); f=np.cross(u,e); w=[np.cos(t)*e+np.sin(t)*f for t in np.arange(k)/k*2*np.pi]; P=np.array([a+r*v for v in w]+[b+r*v for v in w]); T=[]
    for i in range(k): j=(i+1)%k; T+=[(i,j,k+i),(j,k+j,k+i)]
    return P,T
def glasses(hd,eye,ex):
    r=.0215; R_=.0016; n=16; P=[];T=[];S=[]; near=lambda x,y,q:hd.H[(np.hypot(hd.H[:,0]-x,hd.H[:,1]-y)<q)][:,2].max(); z=max(near(ex,eye,.016),near(-ex,eye,.016),near(0,eye+.004,.007)-.003)+.0065
    def add(p,t,s): k=sum(len(q) for q in P); P.append(np.array(p)); T.extend((a+k,b+k,c+k) for a,b,c in t); S.extend([s]*len(t))
    for sg in (1,-1):
        c=np.array([sg*ex,eye-.002,z]); lean=.10*sg; ax=np.array([np.cos(lean),0,-np.sin(lean)]); q=[c+ax*np.cos(t)*r+np.array([0,np.sin(t)*r,0]) for t in np.arange(n)/n*2*np.pi]
        for i in range(n): p,t=tube(q[i],q[(i+1)%n],R_); add(p,t,i%3)
        a=c+ax*sg*r+np.array([0,.004,0]); m=hd.H[(np.abs(hd.H[:,1]-(eye+.006))<.006)&(hd.H[:,0]*sg>0)&(hd.H[:,2]>z-.075)&(hd.H[:,2]<z-.03)]; tx=np.abs(m[:,0]).max()+.0025; b=np.array([sg*tx,eye+.006,z-.030]); e=np.array([sg*(tx+.001),eye+.008,z-.100])
        for u,v in ((a,b),(b,e),(e,e+np.array([-sg*.002,-.016,-.011]))): p,t=tube(u,v,R_*.95); add(p,t,1)
    p0=np.array([-(ex-r)*1.0,eye+.003,z]); p1=np.array([0,eye+.0075,z+.002]); p2=p0*[-1,1,1]
    for u,v in ((p0,p1),(p1,p2)): p,t=tube(u,v,R_); add(p,t,2)
    im,at=palette([np.array(c,float) for c in ((52,60,70),(66,78,92),(84,102,120))]); return (*flat(np.concatenate(P),np.array(T),S,at),im)
if __name__=='__main__':
    MARKS_={'jonah':(876,204),'wren':(959,195)}; rows=[]
    for w in ('jonah','wren'):
        hd=Head(w); s,cx,cy=hd.cams['front'][:3]; eye=(cy-MARKS_[w][0])/s; ex=MARKS_[w][1]/s; g=glasses(hd,eye,ex); c=cap(hd,eye); print(w,'eye',round(eye,3),round(ex,3),'glasses',len(g[3]),'cap',len(c[3])); r=[]
        import cv2
        fc=cv2.imread(ROOT+f'public/assets/characters/base/{w}/face-{dict(jonah="eli",wren="odessa")[w]}.webp')
        for yaw,pi in ((0,0),(40,0),(90,0),(150,0),(20,30),(15,-30)):
            i1=render(hd.p[hd.vm],hd.ti,yaw,pi,cen=(0,1.665,0),span=.40,W=330,H=400,UV=hd.uv,tex=fc); z1=render.last[1]
            for q in ((c,g) if w=='jonah' else (g,)): i2=render(q[0],q[3],yaw,pi,cen=(0,1.665,0),span=.40,W=330,H=400,UV=q[2],tex=q[4]); z2=render.last[1]; k=z2<z1; i1[k]=i2[k]; z1=np.minimum(z1,z2)
            r.append(i1)
        rows.append(np.hstack(r))
    cv2.imwrite(WORK+'look.png',np.vstack(rows))
