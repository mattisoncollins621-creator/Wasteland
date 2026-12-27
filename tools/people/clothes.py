from where import *
from paint import *
def lift(piece,base,v,keep=400,holes=3000,t=12,a=None,b=None):
    """The part of a picture that is the new piece."""
    a=(pic(f'{piece}-{v}') if a is None else a).astype(int); b=(pic(f'{base}-{v}') if b is None else b).astype(int); m=np.abs(a-b).max(2)>t; lab,n=ndi.label(m); s=np.bincount(lab.ravel()); s[0]=0; m=(s>=keep)[lab]
    inv=~m; lab,n=ndi.label(inv); s=np.bincount(lab.ravel()); m|=(s<holes)[lab]&inv; return m
def runs(row):
    d=np.diff(np.concatenate([[0],row.astype(np.int8),[0]])); return list(zip(np.where(d==1)[0],np.where(d==-1)[0]))
YS=np.arange(0.0,1.60,0.01)
def outline_offsets(piece):
    """How far a piece stands off his body, off the pictures (metres), by height: outside, between the legs, in front, behind; and along the arm."""
    V=VIEW['jonah']; out={k:np.zeros(len(YS)) for k in ('out','inn','fore','aft')}; n={k:np.zeros(len(YS)) for k in out}
    for v in ('front','back'):
        A=subject(pic(f'{piece}-{v}')); B=subject(pic(f'jonah-body-{v}')); s,cx,cy=V['body-'+v][:3]
        for i,y in enumerate(YS):
            r=int(round(cy-y*s)); 
            if not 0<=r<2304: continue
            a,b=runs(A[r]),runs(B[r]); a=[q for q in a if q[1]-q[0]>8]; b=[q for q in b if q[1]-q[0]>8]
            if not a or not b: continue
            mid=lambda q:min(q,key=lambda k:abs((k[0]+k[1])/2-cx)); big=lambda q:max(q,key=lambda k:k[1]-k[0])
            if y<0.80:      # two legs
                for sg in (-1,1):
                    f=lambda q:[k for k in q if sg*((k[0]+k[1])/2-cx)>0]; qa,qb=f(a),f(b)
                    if not qa or not qb: continue
                    qa=max(qa,key=lambda k:k[1]-k[0]); qb=max(qb,key=lambda k:k[1]-k[0]); o=(qa[1]-qb[1]) if sg>0 else (qb[0]-qa[0]); i_=(qb[0]-qa[0]) if sg>0 else (qa[1]-qb[1])
                    out['out'][i]+=o/s; n['out'][i]+=1; out['inn'][i]+=i_/s; n['inn'][i]+=1
            elif y<1.24:
                qa,qb=mid(a),mid(b); 
                if abs((qa[1]-qa[0])-(qb[1]-qb[0]))<160: out['out'][i]+=((qa[1]-qb[1])+(qb[0]-qa[0]))/2/s; n['out'][i]+=1
    A=subject(pic(f'{piece}-side')); B=subject(pic('jonah-body-side')); s,cx,cy=V['body-side'][:3]
    for i,y in enumerate(YS):
        r=int(round(cy-y*s)); a,b=np.where(A[r])[0],np.where(B[r])[0]
        if len(a) and len(b): out['fore'][i]=(b.min()-a.min())/s; out['aft'][i]=(a.max()-b.max())/s; n['fore'][i]=n['aft'][i]=1
    for k in out:
        ok=n[k]>0; v=np.where(ok,out[k]/np.maximum(n[k],1),np.nan); v=np.interp(YS,YS[ok],v[ok]); out[k]=ndi.gaussian_filter1d(ndi.median_filter(v,5),1.0)
    # along the arm: how much thicker, square to it, from the front and the back
    J=JOINTS['jonah']; pts=[np.array(J[k],float) for k in 'SEW']; ts=np.linspace(0,1,41); arm=[]
    for q in ts:
        k=0 if q<.54 else 1; f=q/.54 if k==0 else (q-.54)/.46; o=pts[k]+(pts[k+1]-pts[k])*f; u=(pts[k+1]-pts[k])/np.linalg.norm(pts[k+1]-pts[k]); side=np.array([-u[1],u[0]])/np.hypot(u[0],u[1]); side=side if side[0]>0 else -side; e=[]
        for v in ('front','back'):
            A=subject(pic_cache(f'{piece}-{v}')); B=subject(pic_cache(f'jonah-body-{v}')); s,cx,cy=V['body-'+v][:3]
            for sg in (1,-1):
                g=lambda M,w:next((d for d in np.arange(0,.12,.0005) if not M[int(round(cy-(o[1]+w*side[1]*d)*s)),int(round(cx+sg*(1 if v=='front' else -1)*(o[0]+w*side[0]*d)*s))]),None)
                for w in (1,-1):
                    x,y_=g(A,w),g(B,w)
                    if x is not None and y_ is not None: e.append(x-y_)
        arm.append(np.median(e) if e else np.nan)
    arm=np.array(arm); ok=~np.isnan(arm); arm=np.interp(ts,ts[ok],arm[ok]) if ok.any() else np.zeros(41); out['arm']=ndi.gaussian_filter1d(arm,1.); out['ts']=ts; return out
_pc={}
def pic_cache(n):
    if n not in _pc: _pc[n]=pic(n)
    return _pc[n]
if __name__=='__main__':
    for p in sys.argv[1:] or ('top-sweater','top-coat','trousers-canvas','trousers-wool'):
        o=outline_offsets(p); print(p); f=lambda k,ys:' '.join('%4.1f'%(100*np.interp(y,YS,o[k])) for y in ys)
        ys=np.arange(.02,1.5,.08); print('  y   ',' '.join('%4.2f'%y for y in ys)); [print('  '+k.ljust(4),f(k,ys)) for k in ('out','inn','fore','aft')]; print('  arm ',' '.join('%4.1f'%(100*v) for v in o['arm'][::3]))
        print('  px',[int(lift(p,'jonah-body',v).sum()) for v in YAW])
