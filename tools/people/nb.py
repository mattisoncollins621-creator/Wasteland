from where import *
import json,struct,numpy as np,cv2,ctypes
L=ctypes.CDLL(LIB)
def glb(path):
    d=open(path,'rb').read(); jl=struct.unpack('<I',d[12:16])[0]; G=json.loads(d[20:20+jl]); B=d[20+jl+8:]
    def acc(i):
        a=G['accessors'][i]; bv=G['bufferViews'][a['bufferView']]; n={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}[a['type']]; dt={5126:np.float32,5125:np.uint32,5123:np.uint16,5121:np.uint8}[a['componentType']]
        off=bv.get('byteOffset',0)+a.get('byteOffset',0); st=bv.get('byteStride',0); sz=n*np.dtype(dt).itemsize
        if st and st!=sz: return np.frombuffer(B,np.uint8)[off+np.arange(a['count'])[:,None]*st+np.arange(sz)[None]].copy().view(dt).reshape(-1,n)
        return np.frombuffer(B,dt,count=a['count']*n,offset=off).reshape(-1,n).copy()
    return G,acc,B
def shape(path):
    G,acc,_=glb(path); p=G['meshes'][0]['primitives'][0]; return acc(p['attributes']['POSITION']).astype(float),acc(p['indices']).reshape(-1,3).astype(int)
def weld(P,T,eps=1e-5):
    _,r,w=np.unique(np.round(P/eps).astype(np.int64),axis=0,return_index=True,return_inverse=True); w=w.ravel(); T=w[T]; T=T[(T[:,0]!=T[:,1])&(T[:,1]!=T[:,2])&(T[:,0]!=T[:,2])]; return P[r],T
def normals(P,T):
    f=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]); N=np.zeros_like(P)
    for k in range(3): np.add.at(N,T[:,k],f)
    return N/(np.linalg.norm(N,axis=1,keepdims=True)+1e-12)
def render(P,T,yaw=0,pitch=0,cen=None,span=2.0,W=500,H=700,UV=None,tex=None,flat=False,light=True,cull=True,col=None,persp=0):
    """yaw 0: from the front (+z towards the camera); 90: from the person's left (+x)."""
    cen=np.array(cen if cen is not None else (P.min(0)+P.max(0))/2); a=np.radians(yaw); b=np.radians(pitch)
    fw=np.array([np.sin(a)*np.cos(b),np.sin(b),np.cos(a)*np.cos(b)]); rt=np.array([np.cos(a),0,-np.sin(a)]); up=np.cross(fw,rt); up=up
    Q=P-cen; s=H/span; x=Q@rt; y=Q@up; z=Q@fw
    if persp: k=persp/(persp-z); x=x*k; y=y*k
    V=np.stack([W/2+x*s,H/2-y*s,-z],1).astype(np.float32)
    if flat: P=P[T.ravel()]; V=V[T.ravel()]; UV=None if UV is None else UV[T.ravel()]; col=None if col is None else col[T.ravel()]; T=np.arange(len(P)).reshape(-1,3)
    N=normals(P,T) if flat else normals(*(P,T))
    ld=fw*0.75+up*0.55+rt*0.35; ld/=np.linalg.norm(ld); sh=(0.45+0.65*np.clip(N@ld,0,1)) if light else np.ones(len(P))
    C=np.repeat(sh[:,None],3,1)
    if col is not None: C=C*col
    elif tex is None: C=C*0.8
    out=np.full((H,W,3),235,np.uint8); zb=np.full((H,W),1e9,np.float32); idb=np.full((H,W),-1,np.int32)
    T32=np.ascontiguousarray(T,np.int32); C=np.ascontiguousarray(C,np.float32); U=np.ascontiguousarray(UV if UV is not None else np.zeros((len(P),2)),np.float32)
    pt=lambda a,t:a.ctypes.data_as(ctypes.POINTER(t))
    tx=None if tex is None else np.ascontiguousarray(tex)
    L.rast(len(T32),pt(T32,ctypes.c_int),pt(np.ascontiguousarray(V),ctypes.c_float),pt(C,ctypes.c_float),pt(U,ctypes.c_float),None if tx is None else pt(tx,ctypes.c_ubyte),0 if tx is None else tx.shape[1],0 if tx is None else tx.shape[0],W,H,pt(out,ctypes.c_ubyte),pt(zb,ctypes.c_float),1 if cull else 0,pt(idb,ctypes.c_int))
    render.last=(idb,zb); return out
