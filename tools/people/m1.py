import sys; sys.path.insert(0,'/tmp/nb')
from dress import *
V=VIEW['jonah']; print({k:np.round(v,3).tolist() if not isinstance(v,dict) else v for k,v in V.items()})
for who in ('jonah','wren'):
    B=Base(who); g=B.b; m=(g[:,1]<.10)&(g[:,0]>0); print(who,'foot verts',m.sum(),'x',g[m,0].min().round(3),g[m,0].max().round(3),'z',g[m,2].min().round(3),g[m,2].max().round(3),'joints',{n:np.round(B.J[n],3).tolist() for n in ('foot_l','ball_l','ball_leaf_l')}); 
    for y in (.02,.04,.06,.08,.1,.13): k=(np.abs(g[:,1]-y)<.012)&(g[:,0]>0); print('  y',y,'x',g[k,0].min().round(3),g[k,0].max().round(3),'z',g[k,2].min().round(3),g[k,2].max().round(3))
for n in ('canvas','wool','denim','patched'):
    p=Piece('trousers-'+n); s,cx,cy=V['body-front'][:3]; M=p.mask['front']; Ms=p.mask['side']; ss,sx,sy=V['body-side'][:3]
    for y in (-.012,-.005,0,.005,.01,.02,.04,.06,.08,.1,.13):
        r=int(cy-y*s); xs=np.where(M[r,int(cx):])[0]/s if r<2304 else []; r2=int(sy-y*ss); zs=np.where(Ms[r2])[0] if r2<2304 else []
        print(n,y,'x',(round(float(min(xs)),3),round(float(max(xs)),3)) if len(xs) else None,'side px',(int(min(zs)),int(max(zs))) if len(zs) else None, 'sx',round(sx),'ss',round(ss))
