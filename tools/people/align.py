import sys; sys.path.insert(0,'/tmp/nb')
from nb import *
from scipy.spatial import cKDTree
def similarity(A,B,w=None):
    """s,R,t taking A to B (least squares)."""
    w=np.ones(len(A)) if w is None else w; w=w/w.sum(); ca=(A*w[:,None]).sum(0); cb=(B*w[:,None]).sum(0); X=A-ca; Y=B-cb
    U,S,Vt=np.linalg.svd((X*w[:,None]).T@Y); D=np.diag([1,1,np.sign(np.linalg.det(Vt.T@U.T))]); R=Vt.T@D@U.T
    s=(S*np.diag(D)).sum()/((X**2).sum(1)*w).sum(); return s,R,cb-s*R@ca
def icp(A,B,n=60,trim=0.7,init=(1,np.eye(3),np.zeros(3)),NB=None,scale=True):
    s,R,t=init; tree=cKDTree(B)
    for k in range(n):
        Q=s*A@R.T+t; d,i=tree.query(Q); cut=np.quantile(d,trim); m=d<=cut
        s2,R2,t2=similarity(A[m],B[i[m]]) ; s,R,t=(s2 if scale else s),R2,t2
    Q=s*A@R.T+t; d,_=tree.query(Q); return s,R,t,d
