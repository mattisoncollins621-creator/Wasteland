from where import *
from nb import *
from scipy import ndimage as ndi
from town import find
ART=PICS
def pic(n): return cv2.imread(find(n))
def subject(im):
    """The person: whatever is not the white background joined to the edge."""
    m=(im.min(2)<236).astype(np.uint8); m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((5,5),np.uint8)); lab,n=ndi.label(m); s=np.bincount(lab.ravel()); s[0]=0; m=lab==s.argmax()
    return ndi.binary_fill_holes(m) if False else m
def box(m): ys,xs=np.where(m); return xs.min(),xs.max()+1,ys.min(),ys.max()+1
