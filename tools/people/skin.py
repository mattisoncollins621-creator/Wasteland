from where import *
from dress import *
from headpaint import head_cams
CAMF=DATA+'headcams.json'
REFSKIN={'jonah':(231,179,147),'wren':(239,183,153)}      # (a lit cheek of each, RGB: the jointed hand's own colour is this)
def arms(who,c,X):
    """The bare arms evened out (Matt, Dec 27: "a weird thing on my guys arm"). The drawing has the underside of a forearm in deep red shadow, and what is under an arm in the
    pictures is uppermost in front of your own eyes. From above the elbow it is laid on half as strong, and it is gone by the wrist, where the arm goes on into a hand of plain skin."""
    t,a=armness(who,X); k=a*(.55*smoothstep(.12,.36,t)+.45*smoothstep(.78,.90,t))*(1-smoothstep(1.0,1.07,t)); want=np.array(REFSKIN[who],float)[::-1]*.977; k=k[:,None]
    return np.exp(np.log(np.maximum(c,4.))*(1-k)+np.log(want)*k)
def paint_skin(B,R=1024):
    """The body in his underclothes, painted from the body pictures; the neck and the throat from the head's, which are drawn larger."""
    who=B.who; pics={v:pic(f'{who}-body-{v}') for v in YAW}; masks={v:subject(pics[v]) for v in YAW}; cams={v:VIEW[who]['body-'+v] for v in YAW}; P=B.b[B.vm]; N=B.n[B.vm]
    o,h=texels(P,N,B.uv,B.ti,R); m=h>=0; X=o[m][:,:3].astype(float); Nn=o[m][:,3:6].astype(float); Nn/=np.linalg.norm(Nn,axis=1,keepdims=True)+1e-9
    c,t,_=cover(pics,masks,cams,B.B,B.TB,X,Nn,arm_picture(who,pics['side'],is_skin(pics['side'])),who=who); c=fill(c,t,X); import gear; c=arms(who,gear.drawers(B,c,X,Nn,h[m]),X)      # (long drawers: build D)
    hp={v:pic(f'{who}-head-{v}') for v in YAW}; hm={v:subject(hp[v]) for v in YAW}; hc=json.load(open(CAMF))[who]; k=smoothstep(-.075,-.02,side_of(X,CUT[who]))*(np.hypot(X[:,0],X[:,2]+.03)<.14); i=k>0
    c2,t2,_=cover(hp,hm,hc,B.H,B.TH,X[i],Nn[i],front=1.6,sharp=2.5,er=(8,8,10)); c2=fill(c2,t2,X[i]); c[i]=c[i]*(1-k[i])[:,None]+c2*k[i][:,None]; return atlas_img(c,h,R),m
if __name__=='__main__':
    if not __import__('os').path.exists(CAMF) or '--cams' in sys.argv: json.dump({w:head_cams(w) for w in ('jonah','wren')},open(CAMF,'w'))
    for who in ('jonah','wren'): B=Base(who); im,m=paint_skin(B); cv2.imwrite(WORK+f'{who}-skin1.png',np.clip(im,0,255).astype(np.uint8))
