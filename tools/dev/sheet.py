import cv2, numpy as np, sys
pre,cols,scale=sys.argv[1],int(sys.argv[2]),float(sys.argv[3]); sel=[int(x) for x in sys.argv[4].split(',')]
ims=[]
for i in sel:
    im=cv2.imread(f'{pre}-{i:02d}.jpg')[60:610,110:890]
    im=cv2.resize(im,None,fx=scale,fy=scale,interpolation=cv2.INTER_AREA)
    cv2.putText(im,str(i),(8,30),0,1,(0,0,255),2); ims.append(im)
while len(ims)%cols: ims.append(np.zeros_like(ims[0]))
cv2.imwrite(pre+'.jpg', np.vstack([np.hstack(ims[k:k+cols]) for k in range(0,len(ims),cols)]))
