"""Step 1: the clean, light body and head of each base person, cut to meet at the neck."""
from where import *
from sect import *
import fast_simplification as fs
from scipy.sparse import coo_matrix, diags
from scipy.sparse.csgraph import connected_components
SOLE=0.011; TALL=1.79
JOINTS={
 'jonah':dict(S=(.184,1.388,-.046),E=(.340,1.157,-.055),W=(.473,.966,.0),T=(.565,.835,.03),neck_z=-.045,head_z=-.034),
 'wren': dict(S=(.176,1.388,-.056),E=(.336,1.157,-.070),W=(.477,.963,-.014),T=(.570,.835,.01),neck_z=-.062,head_z=-.045)}
CUT={'jonah':((0,1.488,-.03),(0,1,.25)),'wren':((0,1.488,-.045),(0,1,.25))}      # the neck: a plane (a point of it, its normal)
HIGH={'jonah':((0,1.535,-.03),(0,1,.42)),'wren':((0,1.535,-.045),(0,1,.42))}     # where the body's own shape stops: higher, for collars to stand on
def side_of(X,cut): o,n=cut; n=np.array(n,float); return (X-np.array(o))@(n/np.linalg.norm(n))
def neck_of(X,who):
    """Which side of the cut between the head and the body a point is on: over 0, the head's. A plane through the neck that turns up at the sides, so that it never runs along the top of a shoulder."""
    return side_of(X,CUT[who])-1.2*np.maximum(0,np.abs(X[:,0])-.062)
def adj(P,T):
    e=np.concatenate([T[:,[0,1]],T[:,[1,2]],T[:,[2,0]]]); e=np.concatenate([e,e[:,::-1]]); A=coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),shape=(len(P),len(P))).tocsr(); A.data[:]=1; return A
def smooth(P,T,w,n=10,lam=.5,mu=-.53):
    A=adj(P,T); d=np.asarray(A.sum(1)).ravel(); D=diags(1/np.maximum(d,1)); w=w[:,None]
    for i in range(n):
        for l in (lam,mu): P=P+w*l*(D@A@P-P)
    return P
def biggest(P,T):
    n,l=connected_components(adj(P,T),directed=False); k=np.bincount(l[T[:,0]]).argmax(); T=T[l[T[:,0]]==k]; u,i=np.unique(T,return_inverse=True); return P[u],i.reshape(-1,3)
def compact(P,T): u,i=np.unique(T,return_inverse=True); return P[u],i.reshape(-1,3)
def clip(P,T,s,extra=()):
    """The part of the surface where s>0, its triangles cut along s=0. extra: arrays by point carried along. Returns P,T,extra,edge (bool by point: on the cut)."""
    s=np.where(np.abs(s)<1e-9,1e-9,s); keep=s>0; c=keep[T].sum(1); out=[T[c==3]]; new={}; NP=[]; NX=[[] for _ in extra]; base=len(P)
    def cut(a,b):
        k=(min(a,b),max(a,b))
        if k not in new:
            f=s[k[0]]/(s[k[0]]-s[k[1]]); new[k]=base+len(NP); NP.append(P[k[0]]+(P[k[1]]-P[k[0]])*f)
            for x,nx in zip(extra,NX): nx.append(x[k[0]]+(x[k[1]]-x[k[0]])*f)
        return new[k]
    tt=[]
    for t in T[(c==1)|(c==2)]:
        k=keep[t]; i=int(np.argmax(k)) if k.sum()==1 else int(np.argmin(k)); a,b,d=t[i],t[(i+1)%3],t[(i+2)%3]
        if k.sum()==1: tt.append((a,cut(a,b),cut(a,d)))
        else: p,q=cut(a,b),cut(a,d); tt+=[(p,b,d),(p,d,q)]
    T2=np.concatenate(out+([np.array(tt)] if tt else [])); P2=np.concatenate([P,np.array(NP).reshape(-1,3)]) if NP else P
    X=[np.concatenate([x,np.array(n)]) if n else x for x,n in zip(extra,NX)]; e=np.zeros(len(P2),bool); e[base:]=True
    u,inv=np.unique(T2,return_inverse=True); return P2[u],inv.reshape(-1,3),[x[u] for x in X],e[u]
def loops(T):
    """Open edges chained into loops of points (in the direction the surface has them)."""
    e=np.concatenate([T[:,[0,1]],T[:,[1,2]],T[:,[2,0]]]); k=set(map(tuple,e.tolist())); nxt={a:b for a,b in k if (b,a) not in k}; L=[]
    while nxt:
        a=next(iter(nxt)); lp=[a]; b=nxt.pop(a)
        while b in nxt: lp.append(b); b=nxt.pop(b)
        L.append(lp)
    return L
def simplify(P,T,n):
    if len(T)<=n: return P,T
    p,t=fs.simplify(P.astype(np.float32),T.astype(np.int32),target_count=n,agg=5); p,t=weld(p.astype(float),t.astype(int),1e-6); return p,t
def load(who):
    B,TB=weld(*shape(SHAPES+f'{who}-body.glb')); B=B-[(B[:,0].min()+B[:,0].max())/2,B[:,1].min(),0]; k=TALL/B[:,1].max(); B=B*k; B[:,1]+=SOLE
    B,TB=biggest(B,TB); f=np.load(DATA+f'{who}-headfit.npz'); H,TH=weld(*shape(SHAPES+f'{who}-head.glb')); H=f['s']*H@f['R'].T+f['t']; H[:,1]+=SOLE
    return B,TB,H,TH
if __name__=='__main__':
    from scipy.spatial import cKDTree
    for who in ('jonah','wren'):
        B,TB,H,TH=load(who); J=JOINTS[who]; HN=normals(H,TH)
        w=np.clip((B[:,1]-.13)/.06,0,1)*np.clip((J['W'][0]-.03-np.abs(B[:,0]))/.05,0,1); B=smooth(B,TB,w,25)
        # the neck of the body is laid on the neck of the head, so that where the one ends the other goes on
        neck=(np.abs(side_of(B,CUT[who]))<.09)&(np.hypot(B[:,0],B[:,2]+.03)<.12); f=np.clip((side_of(B,CUT[who])+.05)/.035,0,1)*neck; t=cKDTree(H); d,i=t.query(B,k=5); near=H[i].mean(1); f=np.where(d.mean(1)<.015,f,0); B=B+(near-B)*f[:,None]
        b,bt,_,_=clip(B,TB,-side_of(B,HIGH[who])); b,bt=biggest(b,bt); b,bt=simplify(b,bt,6300)
        # the head goes on under the body's neck for two centimetres, drawn in a little, so that there is never a gap
        k=side_of(H,CUT[who]); H2=H-HN*(.0035*np.clip((.004-k)/.012,0,1))[:,None]; h,ht,_,_=clip(H2,TH,k+.022); h,ht=biggest(h,ht); h2,ht2=simplify(h,ht,1950)
        print(who,len(bt),len(ht2),[len(l) for l in loops(bt)],[len(l) for l in loops(ht2)]); np.savez(WORK+f'{who}-light.npz',b=b,bt=bt,h=h2,ht=ht2,H=H,HT=TH)
