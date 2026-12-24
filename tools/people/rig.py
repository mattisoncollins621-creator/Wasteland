import sys; sys.path.insert(0,'/tmp/nb')
from paint import *
from scipy.sparse.linalg import spsolve, splu
k=1.80/1.81
def skeleton(who,B):
    """The game's skeleton (its names, its order), its joints where this body's are."""
    a=JOINTS[who]; J={'root':(0,0,0),'pelvis':(0,.944,-.005),'spine_01':(0,1.037,.002),'spine_02':(0,1.127,-.002),'spine_03':(0,1.222,-.016),'neck_01':(0,1.443,a['neck_z']),'Head':(0,1.532,a['head_z'])}
    mid=lambda x,y,rx=.06,ry=.012:(lambda m:(B[m,2].min()+B[m,2].max())/2)((np.abs(B[:,0]-x)<rx)&(np.abs(B[:,1]-y)<ry))
    for s,g in (('l',1),('r',-1)):
        f=lambda p:(g*p[0],p[1],p[2]); J['clavicle_'+s]=(g*.03,1.42,a['neck_z']+.012); J['upperarm_'+s]=f(a['S']); J['lowerarm_'+s]=f(a['E']); J['hand_'+s]=f(a['W']); J['tip_'+s]=f(a['T'])
        hx=.105; J['thigh_'+s]=(g*hx,.958,-.012); J['calf_'+s]=(g*.117,.530,mid(g*.117,.530)); J['foot_'+s]=(g*.150,.090,mid(g*.148,.115)-.004)
        z=J['foot_'+s][2]; m=(np.abs(B[:,0]-g*.17)<.08)&(B[:,1]<.05); toe=B[m,2].max(); tx=B[m&(B[:,2]>toe-.03),0].mean(); J['ball_'+s]=(g*(.150+(abs(tx)-.150)*.62),.022,z+(toe-z)*.62); J['ball_leaf_'+s]=(tx,.022,toe)
    return {n:tuple(float(x) for x in v) for n,v in J.items()}
PARENT={'pelvis':'root','spine_01':'pelvis','spine_02':'spine_01','spine_03':'spine_02','neck_01':'spine_03','Head':'neck_01'}
for sd in 'lr': PARENT.update({f'clavicle_{sd}':'spine_03',f'upperarm_{sd}':f'clavicle_{sd}',f'lowerarm_{sd}':f'upperarm_{sd}',f'hand_{sd}':f'lowerarm_{sd}',f'thigh_{sd}':'pelvis',f'calf_{sd}':f'thigh_{sd}',f'foot_{sd}':f'calf_{sd}',f'ball_{sd}':f'foot_{sd}',f'ball_leaf_{sd}':f'ball_{sd}'})
ORDER=['root']+list(PARENT)
def segments(J):
    S=[('pelvis',J['pelvis'],J['spine_01']),('spine_01',J['spine_01'],J['spine_02']),('spine_02',J['spine_02'],J['spine_03']),('spine_03',J['spine_03'],J['neck_01']),('neck_01',J['neck_01'],J['Head']),('Head',J['Head'],(0,1.75,J['Head'][2]))]
    for s in 'lr': S+=[(f'clavicle_{s}',J[f'clavicle_{s}'],J[f'upperarm_{s}']),(f'upperarm_{s}',J[f'upperarm_{s}'],J[f'lowerarm_{s}']),(f'lowerarm_{s}',J[f'lowerarm_{s}'],J[f'hand_{s}']),(f'hand_{s}',J[f'hand_{s}'],J[f'tip_{s}']),(f'thigh_{s}',J[f'thigh_{s}'],J[f'calf_{s}']),(f'calf_{s}',J[f'calf_{s}'],J[f'foot_{s}']),(f'foot_{s}',J[f'foot_{s}'],J[f'ball_{s}']),(f'ball_{s}',J[f'ball_{s}'],J[f'ball_leaf_{s}'])]
    # (the hips are as wide as the thigh joints: the pelvis reaches out to them)
    for s in 'lr': S.append(('pelvis',J['pelvis'],tuple(np.array(J['pelvis'])*.35+np.array(J['thigh_'+s])*.65)))
    return S
def solid(B,TB,c=.008):
    """Which little cubes of space are inside the body."""
    lo=B.min(0)-.03; n=((B.max(0)+.03-lo)/c).astype(int)+1; g=np.zeros(n,bool)
    for j in range(n[1]):
        im=np.zeros((n[0],n[2]),np.uint8); L_=[l for l in section(B,TB,(0,lo[1]+(j+.5)*c,0),(0,1,0)) if len(l)>3]
        cv2.fillPoly(im,[np.round((l[:,[2,0]]-lo[[2,0]])/c*16).astype(np.int32) for l in L_],1,shift=4) if L_ else None; g[:,j]=im>0
    return g,lo,c
def cotan(P,T):
    W=coo_matrix((len(P),len(P))).tocsr(); M=np.zeros(len(P))
    for a,b,c in ((0,1,2),(1,2,0),(2,0,1)):
        u=P[T[:,b]]-P[T[:,a]]; v=P[T[:,c]]-P[T[:,a]]; cr=np.linalg.norm(np.cross(u,v),axis=1); cot=np.clip((u*v).sum(1)/np.maximum(cr,1e-12),.02,8)/2; W=W+coo_matrix((np.r_[cot,cot],(np.r_[T[:,b],T[:,c]],np.r_[T[:,c],T[:,b]])),shape=W.shape).tocsr(); np.add.at(M,T[:,a],cr/6)
    return diags(np.asarray(W.sum(1)).ravel())-W,M
def weights(who,b,bt,J,B,TB,heat=1.):
    S=segments(J); g,lo,c=solid(B,TB); n=normals(b,bt); D=np.zeros((len(b),len(S))); ok=np.zeros_like(D,bool); ins=b-n*.012
    for i,(_,a,e) in enumerate(S):
        a,e=np.array(a),np.array(e); ab=e-a; t=np.clip(((b-a)@ab)/(ab@ab),0,1); q=a+t[:,None]*ab; D[:,i]=np.linalg.norm(b-q,axis=1); see=np.ones(len(b),bool)
        for f in np.linspace(0,.92,14):
            p=((ins+(q-ins)*f-lo)/c).astype(int); p=np.clip(p,0,np.array(g.shape)-1); see&=g[p[:,0],p[:,1],p[:,2]]
        ok[:,i]=see
    D2=np.where(ok,D,D+.25); near=D2.min(1); H=np.zeros(len(b)); names=[s[0] for s in S]; W=np.zeros((len(b),len(ORDER)))
    P=(D2<=near[:,None]*1.0001+1e-6); P=P/P.sum(1,keepdims=True); H=heat/np.maximum(near,.012)**2
    Lp,M=cotan(b,bt); A=(Lp+diags(H*M)).tocsc(); lu=splu(A)
    for i,nm in enumerate(names): W[:,ORDER.index(nm)]+=lu.solve(H*M*P[:,i])
    W=np.clip(W,0,None)
    # (a leg moves nothing above the hips: the waist stays with the trunk when he sits)
    th=[ORDER.index('thigh_l'),ORDER.index('thigh_r')]; f=1-smoothstep(.93,1.04,b[:,1]); lost=(W[:,th]*(1-f[:,None])).sum(1); W[:,th]*=f[:,None]; W[:,ORDER.index('pelvis')]+=lost
    # the neck: with the head at the cut, so that the two never part
    o,nn=CUT[who]; nn=np.array(nn)/np.linalg.norm(nn); up=smoothstep(-.055,-.002,(b-o)@nn)*(np.hypot(b[:,0],b[:,2]-J['Head'][2])<.13); W*=1-up[:,None]; W[:,ORDER.index('Head')]+=up
    W/=W.sum(1,keepdims=True); return W
def four(W):
    t=np.argsort(-W,1)[:,:4]; w=np.take_along_axis(W,t,1); w[w<.015]=0; w/=w.sum(1,keepdims=True); t[w==0]=0; return t.astype(np.uint8),w
if __name__=='__main__':
    rows=[]
    for who in ('jonah','wren'):
        d=np.load(f'{who}-light.npz'); B,TB,H,TH=load(who); b,bt=d['b'],d['bt']; J=skeleton(who,B); print(who,{n:np.round(J[n],3).tolist() for n in ('calf_l','foot_l','ball_l','ball_leaf_l')}); W=weights(who,b,bt,J,B,TB)
        rng=np.random.RandomState(3); C=rng.rand(len(ORDER),3)*.8+.2; rows.append(np.hstack([render(b,bt,y,0,cen=(0,.78,0),span=1.6,W=420,H=600,col=W@C) for y in (0,60,120,180)]))
    cv2.imwrite('/tmp/a.png',np.vstack(rows))
