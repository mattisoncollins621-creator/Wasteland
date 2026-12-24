import sys; sys.path.insert(0,'/tmp/nb')
from align import *
from collections import defaultdict
def section(P,T,o,n):
    """Closed outlines where the surface crosses the plane through o square to n: list of arrays of points in order."""
    d=(P-np.asarray(o))@np.asarray(n); d=np.where(d==0,1e-12,d); s=d>0; c=s[T].sum(1); nxt=defaultdict(list); pt={}
    for t in T[(c==1)|(c==2)]:
        e=[]
        for i,j in ((0,1),(1,2),(2,0)):
            a,b=t[i],t[j]
            if s[a]!=s[b]:
                k=(min(a,b),max(a,b)); 
                if k not in pt: f=d[k[0]]/(d[k[0]]-d[k[1]]); pt[k]=P[k[0]]+(P[k[1]]-P[k[0]])*f
                e.append(k)
        nxt[e[0]].append(e[1]); nxt[e[1]].append(e[0])
    seen=set(); L=[]
    for st in list(nxt):
        if st in seen: continue
        lp=[st]; seen.add(st); cur=st
        while True:
            q=[k for k in nxt[cur] if k not in seen]
            if not q: break
            cur=q[0]; seen.add(cur); lp.append(cur)
        L.append(np.array([pt[k] for k in lp]))
    return L
def armline(P,T,sg,S,E,W,Tip):
    out=[]
    for A,B,n in ((S,E,14),(E,W,14),(W,Tip,8)):
        A=np.array(A);B=np.array(B); ax=(B-A)/np.linalg.norm(B-A)
        for f in np.linspace(0,1,n):
            o=A+(B-A)*f; L=[l for l in section(P,T,o,ax) if len(l)>5]
            if not L: continue
            l=min(L,key=lambda l:np.linalg.norm((l.min(0)+l.max(0))/2-o)); u=np.array([-ax[1],ax[0],0]); r=(l-o)@u; out.append((f,(l.min(0)+l.max(0))/2,np.ptp(r),np.ptp(l[:,2]),len(L)))
    return out
if __name__=='__main__':
    for who in ('jonah','wren'):
        B,TB=weld(*shape(f'raw/{who}-body.glb')); B=B-[0,B[:,1].min(),0]; B*=1.79/B[:,1].max(); B[:,1]+=0.011
        for r in armline(B,TB,1,(.185,1.385,-.04),(.367,1.12,-.04),(.475,.93,.0),(.58,.80,.03)): print(who,round(r[0],2),r[1].round(3),'thick',round(r[2],3),'z',round(r[3],3),r[4])
        for y in (.09,.12,.3,.45,.55,.65,.8,.9):
            L=[l for l in section(B,TB,(0,y,0),(0,1,0)) if len(l)>8]; print(' y',y,[ (l.min(0).round(3)[[0,2]].tolist(),l.max(0).round(3)[[0,2]].tolist()) for l in L if l[:,0].mean()>-.05])
