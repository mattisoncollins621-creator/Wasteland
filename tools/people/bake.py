import sys; sys.path.insert(0,'/tmp/nb')
from views import *
import xatlas, json, ctypes
L2=ctypes.CDLL('/tmp/nb/rast2.so'); VIEW=json.load(open('/tmp/nb/views.json')) if __import__('os').path.exists('/tmp/nb/views.json') else {}
def spread(T,XY,A,W,H,grow=0.):
    A=np.ascontiguousarray(A,np.float32); T=np.ascontiguousarray(T,np.int32); XY=np.ascontiguousarray(XY,np.float32); k=A.shape[1]; out=np.zeros((H,W,k),np.float32); hit=np.full((H,W),-1,np.int32); p=lambda a,t:a.ctypes.data_as(ctypes.POINTER(t))
    L2.spread(len(T),p(T,ctypes.c_int),p(XY,ctypes.c_float),p(A,ctypes.c_float),k,W,H,p(out,ctypes.c_float),p(hit,ctypes.c_int),ctypes.c_float(grow)); return out,hit
def padded(im,mask,er=5):
    """The picture with the person's own colours carried on past his outline."""
    m=cv2.erode(mask.astype(np.uint8),cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*er+1,2*er+1)))>0
    i=ndi.distance_transform_edt(~m,return_distances=False,return_indices=True); return im[i[0],i[1]]
def depth(P,T,v,cam,W=1728,H=2304,q=2):
    s,cx,cy=cam[:3]; rt,up=plane(v); a=np.radians(YAW[v]); d=np.array([np.sin(a),0,np.cos(a)])
    V=np.stack([(cx+(P@rt)*s)/q,(cy-(P@up)*s)/q,-(P@d)],1).astype(np.float32); W//=q;H//=q
    out=np.zeros((H,W,3),np.uint8); zb=np.full((H,W),1e9,np.float32); T=np.ascontiguousarray(T,np.int32); C=np.ones((len(P),3),np.float32); U=np.zeros((len(P),2),np.float32); p=lambda a,t:a.ctypes.data_as(ctypes.POINTER(t))
    L.rast(len(T),p(T,ctypes.c_int),p(np.ascontiguousarray(V),ctypes.c_float),p(C,ctypes.c_float),p(U,ctypes.c_float),None,0,0,W,H,p(out,ctypes.c_ubyte),p(zb,ctypes.c_float),0,None); return -zb,q
def samp(img,x,y):
    H,W=img.shape[:2]; x=np.clip(x-.5,0,W-1.001); y=np.clip(y-.5,0,H-1.001); i=x.astype(int); j=y.astype(int); a=(x-i)[:,None]; b=(y-j)[:,None]; g=lambda j,i:img[j,i].astype(np.float32).reshape(len(i),-1)
    return (g(j,i)*(1-a)+g(j,i+1)*a)*(1-b)+(g(j+1,i)*(1-a)+g(j+1,i+1)*a)*b
def look(img,cam,v,X):
    s,cx,cy=cam[:3]; rt,up=plane(v); x=(cx+(X@rt)*s).astype(np.float32); y=(cy-(X@up)*s).astype(np.float32); return x,y,samp(img,x,y)
def unwrap(P,T,R=1024,pad=8,scale=None):
    a=xatlas.Atlas(); a.add_mesh((P if scale is None else P*scale).astype(np.float32),T.astype(np.uint32)); c=xatlas.ChartOptions(); c.max_iterations=4; c.normal_deviation_weight=2.; c.max_cost=4.; o=xatlas.PackOptions(); o.resolution=R; o.padding=pad; o.bilinear=True; o.create_image=False; o.bruteForce=True if hasattr(o,'bruteForce') else None
    a.generate(c,o); vm,ti,uv=a[0]; return vm.astype(int),ti.astype(int),uv,a
if __name__=='__main__':
    for who in ('jonah','wren'):
        d=np.load(f'{who}-light.npz')
        for n,(p,t) in dict(body=(d['b'],d['bt']),head=(d['h'],d['ht'])).items():
            vm,ti,uv,a=unwrap(p,t); print(who,n,len(p),'->',len(vm),'charts',a.chart_count,'size',a.width,a.height,'use',a.utilization)
