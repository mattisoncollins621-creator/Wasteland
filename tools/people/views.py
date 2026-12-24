"""Where each picture lies on its shape: a scale and a place that make the outlines agree best."""
import sys; sys.path.insert(0,'/tmp/nb')
from base import *
from pics import *
from scipy.optimize import minimize
YAW={'front':0,'back':180,'side':90}
def plane(v):
    """The picture's right and up in the world."""
    a=np.radians(YAW[v]); return np.array([np.cos(a),0,-np.sin(a)]),np.array([0,1.,0])
def sil(P,T,v,s,cx,cy,W=1728,H=2304,q=4):
    rt,up=plane(v); V=np.stack([(cx+(P@rt)*s)/q,(cy-(P@up)*s)/q],1); im=np.zeros((H//q,W//q),np.uint8)
    f=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]); a=np.radians(YAW[v]); T=T[f@np.array([np.sin(a),0,np.cos(a)])>0]
    tri=np.round(V[T]*16).astype(np.int32)
    for t in tri: cv2.fillConvexPoly(im,t,1,shift=4)
    return im>0
def fit_view(P,T,v,mask,w=None,q=4,init=None):
    m=cv2.resize(mask.astype(np.uint8),(mask.shape[1]//q,mask.shape[0]//q),interpolation=cv2.INTER_AREA)>0; ww=np.ones(m.shape) if w is None else cv2.resize(w.astype(np.float32),(m.shape[1],m.shape[0]))
    rt,up=plane(v); x0,x1,y0,y1=box(mask); px=P@rt; py=P@up
    if init is None: s=(y1-y0)/np.ptp(py); init=(s,(x0+x1)/2-s*(px.min()+px.max())/2,y1+s*py.min())
    def cost(p):
        a=sil(P,T,v,init[0]*(1+p[0]/100),init[1]+p[1],init[2]+p[2],mask.shape[1],mask.shape[0],q); return -((a&m)*ww).sum()/((a|m)*ww).sum()
    best=None
    for st in ([0,0,0],[1,0,8],[-1,0,-8]):
        r=minimize(cost,st,method='Nelder-Mead',options=dict(initial_simplex=np.array(st)+np.array([[0,0,0],[2,0,0],[0,16,0],[0,0,16]]),maxiter=90,xatol=.05,fatol=1e-5)); 
        if best is None or r.fun<best.fun: best=r
    p=best.x; return (init[0]*(1+p[0]/100),init[1]+p[1],init[2]+p[2],-best.fun)
if __name__=='__main__':
    import json; out={}
    for who in ('jonah','wren'):
        B,TB,H,TH=load(who); out[who]={}
        for v in ('front','back','side'):
            m=subject(pic(f'{who}-body-{v}')); w=np.ones(m.shape,np.float32)
            P,T=B,TB
            if v=='side':     # (his arm hangs in the picture and stands out in the shape: go by the head, the trunk and the legs without it)
                k=np.abs(B[:,0])<.21; T=TB[k[TB].all(1)]
            out[who]['body-'+v]=fit_view(P,T,v,m,w); print(who,'body',v,np.round(out[who]['body-'+v],4))
            m=subject(pic(f'{who}-head-{v}')); out[who]['head-'+v]=fit_view(H,TH,v,m); print(who,'head',v,np.round(out[who]['head-'+v],4))
    json.dump(out,open('/tmp/nb/views.json','w'))
