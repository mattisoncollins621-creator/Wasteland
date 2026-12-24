import sys; sys.path.insert(0,'/tmp/nb')
from paint import *
def head_cams(who):
    """The head pictures' places in the raw shape's numbers (its own units), checked again without the ragged edge of the bust."""
    H,TH=weld(*shape(f'/tmp/nb/raw/{who}-head.glb')); f=np.load(f'/tmp/nb/{who}-headfit.npz'); P=f['s']*H@f['R'].T+f['t']; P[:,1]+=SOLE; out={}
    for v in YAW:
        m=subject(pic(f'{who}-head-{v}')); w=np.ones(m.shape,np.float32); s0=VIEW[who]['head-'+v]; low=int(s0[2]-s0[0]*1.485); w[low:]=0
        out[v]=fit_view(P,TH,v,m,w,4,s0[:3]); 
    return out
if __name__=='__main__':
    R=1024; rows=[]; CAM={}
    for who in ('jonah','wren'):
        d=np.load(f'{who}-light.npz'); H,HT=d['H'],d['HT']; p,t=d['h'],d['ht']; n=normals(p,t); vm,ti,uv,a=unwrap(p,t); P=p[vm]; N=n[vm]
        cams=head_cams(who); CAM[who]=cams; print(who,{k:np.round(v,3).tolist() for k,v in cams.items()})
        o,h=texels(P,N,uv,ti,R); m=h>=0; X=o[m][:,:3].astype(float); Nn=o[m][:,3:6].astype(float); Nn/=np.linalg.norm(Nn,axis=1,keepdims=True)+1e-9
        pics={v:pic(f'{who}-head-{v}') for v in YAW}; masks={v:subject(pics[v]) for v in YAW}
        c,tt,_=cover(pics,masks,cams,H,HT,X,Nn,front=1.6,sharp=2.5,er=(8,8,10)); c=fill(c,tt,X); im=atlas_img(c,h,R); cv2.imwrite(f'{who}-face0.png',im)
        b,bt=d['b'],d['bt']; nb=normals(b,bt); bv,bi,buv,_=unwrap(b,bt); sk=cv2.imread(f'{who}-skin0.png'); y=1.62
        r=[]
        for yaw,pi in ((0,0),(35,0),(65,0),(90,0),(140,0),(180,0),(20,-35)):
            i1=render(P,ti,yaw,pi,cen=(0,y,0),span=.46,W=420,H=560,UV=uv,tex=np.clip(im,0,255).astype(np.uint8)); id1,z1=render.last
            i2=render(b[bv],bi,yaw,pi,cen=(0,y,0),span=.46,W=420,H=560,UV=buv,tex=sk); id2,z2=render.last; k=(z2<z1); i1[k]=i2[k]; r.append(i1)
        rows.append(np.hstack(r))
    json.dump(CAM,open('/tmp/nb/headcams.json','w')); cv2.imwrite('/tmp/a.png',np.vstack(rows))
