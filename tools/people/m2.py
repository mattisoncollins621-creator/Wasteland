
import sys; sys.path.insert(0,'/tmp/nb')
from dress import *
rows=[]
for who in ('jonah','wren'):
    B=Base(who)
    for n in ('denim','canvas'):
        p=Piece('trousers-'+n); G=garment(B,p); im,m=paint_garment(B,p,G); print(who,n,len(G['T']))
        rows.append(np.hstack([render(G['P'],G['T'],y,pp,cen=(.0,.12,0),span=.36,W=420,H=300,UV=G['uv'],tex=np.clip(im,0,255).astype(np.uint8)) for y,pp in ((20,10),(90,0),(60,25),(180,10),(0,-70))]))
cv2.imwrite('/tmp/a.jpg',np.vstack(rows))
