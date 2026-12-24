
import sys; sys.path.insert(0,'/tmp/nb')
from dress import *
rows=[]
for who in ('jonah','wren'):
    B=Base(who)
    for n in ('sweater','shirt'):
        p=Piece('top-'+n); G=garment(B,p); im,m=paint_garment(B,p,G); W_=B.J['hand_l'] if n=='sweater' else B.J['lowerarm_l']; 
        PP=np.concatenate([B.b[B.vm],G['P']]); TT=np.concatenate([B.ti[~(p.inside(B.b,B.n)[B.vm][B.ti]>.012).all(1)],G['T']+len(B.vm)]); UU=np.concatenate([B.uv,G['uv']]); sk=cv2.imread(who+'-skin1.png').astype(np.float32); sk[m]=im[m]
        rows.append(np.hstack([render(PP,TT,y,pp,cen=tuple(np.array(W_)),span=.24,W=380,H=300,UV=UU,tex=np.clip(sk,0,255).astype(np.uint8)) for y,pp in ((0,0),(60,0),(120,0),(-60,0),(180,0))]))
cv2.imwrite('/tmp/a.jpg',np.vstack(rows))
