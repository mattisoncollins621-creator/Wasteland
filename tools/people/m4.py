import sys; sys.path.insert(0,'/tmp/nb')
from dress import *
for who in ('jonah','wren'):
    B=Base(who); im=cv2.imread(f'/home/claude/ww/public/assets/characters/base/{who}/body.webp'); E,Wr=(np.array(JOINTS[who][q],float) for q in 'EW'); u=(Wr-E)/np.linalg.norm(Wr-E); P=B.b*[1,1,1]; P=np.where(P[:,:1]<0,P*[-1,1,1],P); a=(P-Wr)@u; r=np.linalg.norm(P-Wr-a[:,None]*u,axis=1)
    for lo,hi in ((-.12,-.05),(-.05,0),(.0,.03),(.03,.12)):
        k=((a>lo)&(a<hi)&(r<.09)&(P[:,1]<1.2)&(P[:,0]>.3))[B.vm]; uv=B.uv[k]; c=im[np.clip((uv[:,1]*1024).astype(int),0,1023),np.clip((uv[:,0]*1024).astype(int),0,1023)][:,::-1]; print(who,lo,hi,k.sum(),'median',np.median(c,0),'mean',c.mean(0).round())
