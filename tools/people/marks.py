import sys; sys.path.insert(0,'/tmp/nb')
from export import *
G3=lambda n:[(n[i],(i%3)/3,(i%3+1)/3,(i//3)/2,(i//3+1)/2) for i in range(6)]
SHEETS={'tattoos-1-harbor':[('anchor',0,.32,0,.42),('eel',.32,.64,0,.42),('knot',.64,1,0,.42),('compass',.12,.48,.42,.80),('oars',.48,.85,.42,.80),('waves',0,1,.82,1)],
 'tattoos-2-marsh':G3(['heron','crab','moth','cattails','snake','fish']),'tattoos-3-home':G3(['lantern','saltwheat','candle','swallow','hand','wreath']),
 'tattoos-4-bands':[('thick',0,1,.03,.17),('lines',0,1,.19,.36),('diamonds',0,1,.375,.56),('shapes',0,.37,.6,1),('ladder',.37,.62,.57,1),('sun',.62,.95,.57,1)],
 'scars-arms':G3(['cut','burn','bite','rope','stitches','claws']),'marks-hooks':[('hook',.1,.55,0,1),('thief',.6,.9,0,1)]}
def cut_marks():
    out='/home/claude/ww/public/assets/characters/marks/'; os.makedirs(out,exist_ok=True); asp={}
    for sh,cells in SHEETS.items():
        im=pic(sh).astype(np.float32); H,W=im.shape[:2]; gray='tattoo' not in sh
        for n,x0,x1,y0,y1 in cells:
            c=im[int(y0*H):int(y1*H),int(x0*W):int(x1*W)]; lum=c@np.array([.114,.587,.299],np.float32); d=np.abs(lum-128) if gray else 255-lum; m=d>(10 if gray else 60); m=ndi.binary_opening(m,iterations=1); ys,xs=np.where(m); a,b,e,f=xs.min(),xs.max()+1,ys.min(),ys.max()+1; band=n in('waves','thick','lines','diamonds','rope')
            p=0 if band else 6; a,b,e,f=max(0,a-p),min(c.shape[1],b+p),max(0,e-6),min(c.shape[0],f+6); k=c[e:f,a:b]; asp[n]=(b-a)/(f-e); w=1024 if band and not gray else 256 if b-a>=f-e else max(16,int(256*asp[n])); h=max(16,int(w/asp[n]))
            if gray:
                # (to nothing at the edges of its place)
                k=cv2.resize(k,(w,h),interpolation=cv2.INTER_AREA); g=k@np.array([.114,.587,.299],np.float32); mm=cv2.GaussianBlur((np.abs(g-128)>5).astype(np.float32),(0,0),1.2); g=128+(g-128)*np.clip(mm*1.6,0,1); cv2.imwrite(out+n+'.webp',np.clip(np.dstack([g]*3),0,255).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,90])
            else:
                al=np.clip((255-(k@np.array([.114,.587,.299],np.float32)))/200*255,0,255); al=cv2.resize(al,(w,h),interpolation=cv2.INTER_AREA); cv2.imwrite(out+n+'.webp',np.dstack([np.full((h,w,3),(74,54,40),np.float32),al]).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,90])
    print({k:round(v,2) for k,v in asp.items()}, sum(os.path.getsize(out+f) for f in os.listdir(out))//1024,'KB')
def shaved():
    """A shaved head: the shadow of the short crop's own hairline on the bare scalp."""
    for who in ('jonah','wren'):
        hd=Head(who); X,N,h=texel_points(hd.p[hd.vm],hd.n[hd.vm],hd.uv,hd.ti,1024); hj=Head('jonah'); Y,M=X,N
        if who=='wren': m=(hd.H[:,1]>1.50)&(hd.H[:,2]>-.02); s,R,t,_=icp(hd.H[m],hj.H,50,.9); Y=s*Y@R.T+t
        pp={}; 
        for v in YAW: k=cv2.GaussianBlur(cv2.erode(lift('hair-cropped','jonah-head',v,300,2500).astype(np.uint8),np.ones((15,15),np.uint8)).astype(np.float32),(0,0),9); pp[v]=(1-.40*k[...,None]*np.array([1.,.92,.86],np.float32)).astype(np.float32)
        r,t_,_=cover(pp,{v:np.ones((2304,1728),bool) for v in YAW},hj.cams,hj.H,hj.HT,Y,M,front=1.2,sharp=2.,er=(0,0,0)); webp(OUT+who+'/shaved.webp',atlas_img(np.where(t_[:,None]>1e-4,r/np.maximum(t_,1e-9)[:,None],1.),h,1024)*255,82)
if __name__=='__main__': cut_marks(); shaved()
