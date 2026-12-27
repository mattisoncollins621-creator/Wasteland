"""The townsfolk's own things (build D, D-147): what each piece's pictures are called, which body it is made for, and how a coat
with a skirt, a coat split over the legs and an apron are made. The pictures are the Art chat's, in art/people/."""
from where import *
TOWN=ROOT+'art/people/'; MADE=WORK+'made/'; os.makedirs(MADE,exist_ok=True)
# the pieces' names in the game, and their pictures'
ALIAS={'top-odessa':'coat-odessa','top-lottie':'vest-lottie','top-junie':'vest-junie','top-amos':'coat-amos','top-eli':'coat-eli','top-mouton':'outfit-mouton','armor-watch':'outfit-watch'}
# skirt: it closes over both legs down to there; legs: it hangs straight over each leg; apron: a flat piece in front, from .. to, half as wide; most: how far off the body it may stand
SPEC={
 'armor-vest':dict(most=(.045,.05,.05)), 'armor-diver':dict(most=(.045,.05,.05)), 'armor-watch':dict(most=(.045,.05,.05)),
 'top-odessa':dict(skirt=True), 'top-eli':dict(skirt=True,close=.028,most=(.04,.045,.045)), 'top-amos':dict(legs=True,most=(.045,.05,.045)), 'top-lottie':dict(notch=True,vest=120), 'top-junie':dict(vest=120), 'top-mouton':dict(sash=True,apron=True,right=True,hem=.815),
}
FACES={'jonah':['amos','eli','gus','remy'],'wren':['odessa','faye','lottie','junie','mouton-broad','mouton-thin','nola']}
WHO={'jonah':dict(tops=['amos','eli'],trousers=[],hats=['beanie','oilskin']),'wren':dict(hats=['beanie','headscarf'],tops=['odessa','recruiter','lottie','junie','mouton'],trousers=['recruiter','pressed','harbor','tar'])}
NEW=set(sum((w['tops']+w['trousers'] for w in WHO.values()),[]))
def find(n):
    """The file a picture is in."""
    for d in (PICS,TOWN,ROOT+'art/gloves/'):
        k,v=n.rsplit('-',1); 
        for m in (n,ALIAS.get(k,k)+'-'+v):
            if os.path.exists(d+m+'.jpg'): return d+m+'.jpg'
    return MADE+n+'.png'
def make_pictures():
    """The recruiter's suit is one picture from collar to soles: cut in two at the jacket's hem, each half on the bare body, as the other pieces are."""
    import cv2,numpy as np
    from scipy import ndimage as ndi
    for v in ('front','back','side'):
        a=cv2.imread(find('outfit-recruiter-'+v)); b=cv2.imread(find('jonah-body-'+v)); p=cv2.imread(find('trousers-pressed-'+v)); hsv=cv2.cvtColor(a,cv2.COLOR_BGR2HSV).astype(int)
        # (the trousers are the dark green; everything of the jacket above them is lighter)
        dark=(hsv[...,2]<95)&(hsv[...,0]>40)&(hsv[...,0]<100); dark=ndi.binary_opening(dark,iterations=2); ys=np.where(dark[:, 700:1030].sum(1)>60)[0] if v!='side' else np.where(dark.sum(1)>60)[0]; ys=ys[ys>1150]; hem=int(ys.min()); H=a.shape[0]
        cut=np.arange(H)[:,None]<hem-1; top=np.where(cut[...,None],a,b); d=np.abs(a.astype(int)-b.astype(int)).max(2)>12
        # (the hands hang below the hem: they are his own there already)
        green=np.median(a[hem+40:hem+200][dark[hem+40:hem+200]],0); q=p.astype(np.float32); m=np.abs(p.astype(int)-b.astype(int)).max(2)>12; lum=q.mean(2); mean=np.median(lum[m]); g=np.clip((lum/mean)[...,None]*green,0,255)
        up=np.where((m&cut)[...,None],g,b); legs=np.where(cut[...,None],up,a).astype(np.uint8)
        cv2.imwrite(MADE+f'top-recruiter-{v}.png',top.astype(np.uint8)); cv2.imwrite(MADE+f'trousers-recruiter-{v}.png',legs); print('recruiter',v,'cut at',hem)
if __name__=='__main__': make_pictures()
