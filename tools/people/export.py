from where import *
from hair import *
from town import WHO, FACES, make_pictures
import loose, worn, gear
import base64, os
OUT=ROOT+'public/assets/characters/base/'
TOPS=['sweater','coat','shirt','jacket']; TROUSERS=['canvas','wool','denim','patched']
SCARS={'cheek':('front','side'),'jaw':('front','side'),'eyebrow':('front',),'lip':('front',)}
REFSKIN={'jonah':(231,179,147),'wren':(239,183,153)}
MARK={'jonah':dict(eye=876,nose=1152,mouth=1304,chin=1563,eyex=204,brow=(690,832)),'wren':dict(eye=959,nose=1226,mouth=1370,chin=1596,eyex=195,brow=(760,905))}
bits=lambda b: base64.b64encode(np.packbits(np.asarray(b,bool),bitorder='little').tobytes()).decode()
class Glb:
    def __init__(s): s.v=[];s.b=b'';s.a=[];s.nodes=[];s.meshes=[]
    def view(s,arr,target=None):
        d=arr.tobytes(); s.v.append({'buffer':0,'byteOffset':len(s.b),'byteLength':len(d),**({'target':target} if target else {})}); s.b+=d+b'\0'*((-len(d))%4); return len(s.v)-1
    def acc(s,arr,ct,typ,norm=False,mm=False,target=34962):
        i=s.view(arr,target); s.a.append({'bufferView':i,'componentType':ct,'count':len(arr) if typ!='SCALAR' else arr.size,'type':typ,**({'normalized':True} if norm else {}),**({'min':arr.min(0).tolist(),'max':arr.max(0).tolist()} if mm else {})}); return len(s.a)-1
    def mesh(s,name,P,N,uv,T,J=None,W=None,extras=None):
        at={'POSITION':s.acc(P.astype(np.float32),5126,'VEC3',mm=True)}; n=np.zeros((len(N),4),np.int8); n[:,:3]=np.round(np.clip(N,-1,1)*127); i=s.view(n,34962); s.v[i]['byteStride']=4; s.a.append({'bufferView':i,'componentType':5120,'normalized':True,'count':len(N),'type':'VEC3'}); at['NORMAL']=len(s.a)-1
        at['TEXCOORD_0']=s.acc(np.round(np.clip(uv,0,1)*65535).astype(np.uint16),5123,'VEC2',True)
        if J is not None:
            w=np.floor(W*255).astype(int); r=255-w.sum(1); w[np.arange(len(w)),W.argmax(1)]+=r; at['JOINTS_0']=s.acc(J.astype(np.uint8),5121,'VEC4'); at['WEIGHTS_0']=s.acc(w.astype(np.uint8),5121,'VEC4',True)
        s.meshes.append({'name':name,'primitives':[{'attributes':at,'indices':s.acc(T.astype(np.uint16).ravel(),5123,'SCALAR',target=34963)}]}); s.nodes.append({'name':name,'mesh':len(s.meshes)-1,**({'extras':extras} if extras else {})}); return len(s.nodes)-1
    def write(s,path,nodes,scene,skin):
        g={'asset':{'version':'2.0','generator':'wasteland tools/people'},'extensionsUsed':['KHR_mesh_quantization'],'extensionsRequired':['KHR_mesh_quantization'],'scene':0,'scenes':[{'nodes':scene}],'nodes':nodes,'meshes':s.meshes,'skins':[skin],'accessors':s.a,'bufferViews':s.v,'buffers':[{'byteLength':len(s.b)}]}
        js=json.dumps(g,separators=(',',':')).encode(); js+=b' '*((-len(js))%4); open(path,'wb').write(struct.pack('<III',0x46546C67,2,28+len(js)+len(s.b))+struct.pack('<II',len(js),0x4E4F534A)+js+struct.pack('<II',len(s.b),0x004E4942)+s.b)
def arc(a,b):
    a=np.asarray(a,float)/np.linalg.norm(a); b=np.asarray(b,float)/np.linalg.norm(b); v=np.cross(a,b); c=float(a@b)
    if np.linalg.norm(v)<1e-3 and c>0: return np.eye(3)
    x=np.array([[0,-v[2],v[1]],[v[2],0,-v[0]],[-v[1],v[0],0]]); return np.eye(3)+x+x@x/(1+c)
def bones(J):
    """The skeleton's nodes and bind matrices, resting the way the fisherman's does (tools/fit_character.py says why)."""
    REF=json.load(open(ROOT+'tools/skeleton_reference.json'))['directions']; CH={}
    for s in 'lr': CH.update({f'upperarm_{s}':f'lowerarm_{s}',f'lowerarm_{s}':f'hand_{s}',f'thigh_{s}':f'calf_{s}',f'calf_{s}':f'foot_{s}',f'foot_{s}':f'ball_{s}',f'ball_{s}':f'ball_leaf_{s}'})
    pos={n:np.array(J[n],float) for n in ORDER}; R={'root':np.eye(3)}; drawn={'pelvis','spine_01','spine_02','spine_03','neck_01','clavicle_l','clavicle_r','Head'}
    for n in ORDER[1:]: R[n]=np.eye(3) if n in drawn else arc(REF[n],pos[CH[n]]-pos[n]) if n in CH and n in REF else R['lowerarm_'+n[-1]] if n.startswith('hand_') else R[PARENT[n]]
    ib=[]
    for n in ORDER: M=np.eye(4); M[:3,:3]=R[n].T; M[:3,3]=-R[n].T@pos[n]; ib.append((M.T+0.0).astype(np.float32).ravel())
    tr={n:(R[PARENT[n]].T@(pos[n]-pos[PARENT[n]]) if n in PARENT else pos[n]).tolist() for n in ORDER}; return tr,np.array(ib)
webp=lambda path,im,q=86: cv2.imwrite(path,np.clip(im,0,255).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,q])
soft=lambda m: cv2.GaussianBlur(m.astype(np.float32)*255,(0,0),1.6)
def face_layers(who,face=None):
    """The head pictures with two more layers: where they are skin (to be shaded), and where eyebrow (to be dyed)."""
    out={}
    for v in YAW:
        im=pic(f'{face}-{v}' if face and v!='back' else f'{who}-head-{v}'); lum=im.astype(np.float32)@np.array([.114,.587,.299],np.float32); br=np.zeros(lum.shape,bool); a,b=MARK[who]['brow']
        if v!='back': m=(lum<118)&(is_dark_brown(im)); m[:a]=m[b:]=False; m=cv2.morphologyEx(m.astype(np.uint8),cv2.MORPH_CLOSE,np.ones((7,7),np.uint8)); lab,n=ndi.label(m); s=np.bincount(lab.ravel()); s[0]=0; br=ndi.binary_fill_holes((s>900)[lab]&(lum<112))      # (its pale rim is skin: dyed as hair it drew a bright line round the eyebrow on dark skin)
        eye=np.zeros(lum.shape,bool); M=MARK[who]; yy,xx=np.mgrid[0:lum.shape[0],0:lum.shape[1]]
        if v=='front': eye=np.any([((xx-864-g_*M['eyex'])/125.)**2+((yy-M['eye'])/62.)**2<1 for g_ in (-1,1)],axis=0)
        elif v=='side':
            # (the side picture's eye is painted over with the skin round it: the eye comes from the front picture, and this one's white showed beside it)
            x0,x1=(436,592) if who=='jonah' else (450,640); k=(xx>x0)&(xx<x1)&(yy>M['eye']-82)&(yy<M['eye']+66); k&=cv2.dilate((~is_skin(im)|(lum<140)).astype(np.uint8)*k.astype(np.uint8),np.ones((15,15),np.uint8))>0
            im=im.copy(); im[M['eye']-110:M['eye']+95,x0-30:x1+30]=cv2.inpaint(im[M['eye']-110:M['eye']+95,x0-30:x1+30],k[M['eye']-110:M['eye']+95,x0-30:x1+30].astype(np.uint8),12,cv2.INPAINT_TELEA)
        # (somebody else's eyebrow does not lie in the side picture where it does in the front one: its end came out double at the temple. The front one's alone.)
        if v=='side' and face: k=cv2.dilate(br.astype(np.uint8),np.ones((25,25),np.uint8)); im=im.copy(); im[a-40:b+40]=cv2.inpaint(im[a-40:b+40],k[a-40:b+40],9,cv2.INPAINT_TELEA); br[:]=False
        # (everything of a head is skin but the eyes, the eyebrows and the lashes: a highlight is skin too)
        sk=~br&~(eye&~is_skin(im)); out[v]=np.dstack([im.astype(np.float32),soft(sk),soft(br)])
    return out
def is_dark_brown(im): hsv=cv2.cvtColor(im,cv2.COLOR_BGR2HSV); return (hsv[...,2]<125)
def texel_points(p,n,uv,ti,R): o,h=texels(p,n,uv,ti,R); m=h>=0; X=o[m][:,:3].astype(float); N=o[m][:,3:6].astype(float); return X,N/(np.linalg.norm(N,axis=1,keepdims=True)+1e-9),h
def main(who,HD):
    out=OUT+who+'/'; os.makedirs(out,exist_ok=True); B=Base(who); hd=HD[who]; G=Glb(); info={}
    TS,LS=TOPS+WHO[who]['tops'],TROUSERS+WHO[who]['trousers']; P={**{'top-'+n:PC['top-'+n] for n in TOPS},**{'trousers-'+n:PC['trousers-'+n] for n in TROUSERS},**{'top-'+n:PC['top-'+n] for n in WHO[who]['tops']},**{'trousers-'+n:PC['trousers-'+n] for n in WHO[who]['trousers']}}; under=[P['trousers-'+n] for n in TROUSERS]
    # ---- the body in his underclothes ----
    im,m=paint_skin(B); i8=np.clip(im,0,255).astype(np.uint8); L8=cv2.cvtColor(i8,cv2.COLOR_BGR2LAB).astype(int); cl=(np.abs(L8[...,1]-126)<8)&(np.abs(L8[...,2]-131)<8); cl=cv2.morphologyEx(cl.astype(np.uint8),cv2.MORPH_OPEN,np.ones((5,5),np.uint8)); cl=cv2.morphologyEx(cl,cv2.MORPH_CLOSE,np.ones((7,7),np.uint8)); lab=~(cl>0); webp(out+'body.webp',im); webp(out+'body-skin.webp',np.dstack([soft(lab)]*3),80)
    J4,W4=four(B.W); up=neck_of(B.b,who); vm=B.vm; ex=dict(q=B.n[vm]); bp,bt,(uv,nn,Wx,src),e=clip(B.b[vm],B.ti,-up[vm],(B.uv,B.n[vm],B.W[vm],np.arange(len(vm))[:,None].astype(float))); 
    # (at the cut its points lie on the head's own neck, and face as it does: but not as the underside of it does, where the neck of the picture ends)
    o,i=hd.out(bp[e]); bp[e]+=hd.HN[i]*(-o+.0004)[:,None]; Wx[e]=0; Wx[e,ORDER.index('Head')]=1; like=lambda n_,o_:np.clip(((n_*o_).sum(1)-.5)/.3,0,1)[:,None]; k_=like(nn[e],hd.HN[i]); nn[e]=nn[e]*(1-k_)+hd.HN[i]*k_; near=~e&(side_of(bp,CUT[who])>-.02); o,i=hd.out(bp[near]); k_=like(nn[near],hd.HN[i])*.5; nn[near]=nn[near]*(1-k_)+hd.HN[i]*k_; nn/=np.linalg.norm(nn,axis=1,keepdims=True)
    hide={}; ins={n:p.inside(B.b,B.n) for n,p in P.items()}; body=dict(P=bp,N=nn,uv=uv,T=bt,W=Wx)
    for n,p in P.items():
        s=p.inside(bp,nn)
        if p.kind=='trousers': s=np.where((bp[:,1]<.88)&(np.abs(bp[:,0])<.29),1.,s)      # (nothing of the legs is seen in trousers and boots: a line of skin down each side came through as they bent)
        hide[n]=bits((s[bt]>np.where((p.kind=='top')&(bp[bt][...,1]>1.36),.003,.012)).all(1))
    AR={'armor-'+n:PC['armor-'+n] for n in gear.ARMOR}
    for n,p in AR.items(): hide[n]=bits((p.inside(bp,nn)[bt]>.012).all(1))
    tt_,rr_=gear.reach(who,bp); on_=(np.abs(bp[:,0])>.30)&(rr_<.16)
    for n in gear.GLOVES: s=np.where(on_,.077-tt_,-1.); s=np.where(on_&(tt_<-.05),np.minimum(s,PC['gloves-'+n].inside(bp,nn)-.004),s) if n=='fingerless' else s; hide['gloves-'+n]=bits((s[bt]>.010).all(1))
    j,w=four(Wx); G.mesh('body',bp,nn,uv,bt,j,w,{'hide':hide}); body_i=0
    # (a place on the picture that is plain skin, as light as the player's own jointed hand: his wrist wears it inside a sleeve)
    Wj=np.array(JOINTS[who]['W'],float); k=np.where((np.linalg.norm(bp*[1,1,1]-Wj,axis=1)<.16))[0]; px=np.clip((uv[k]*1024).astype(int),6,1017); sm=cv2.blur(np.clip(im,0,255).astype(np.float32),(9,9)); lin_=lambda c:np.where(c<=10.3,c/12.92/255,((c/255+.055)/1.055)**2.4); ref=np.array(REFSKIN[who],float)[::-1]; want=lin_(ref)*.95; k_=k[np.abs(lin_(sm[px[:,1],px[:,0]])-want).sum(1).argmin()]; info['plain']=[float(v_) for v_ in np.clip((uv[k_]*1024).astype(int),6,1017)/1024.+.5/1024]; print(who,'plain skin',sm[int(info['plain'][1]*1024),int(info['plain'][0]*1024)][::-1].round(),'wanted',((want**(1/2.4)*1.055-.055)*255).round()[::-1])
    # ---- the clothes ----
    GG={}; bare=(texels(bp,nn,uv,bt,1024)[1]>=0).astype(np.uint8)
    for n,p in P.items():
        g=garment(B,p,(under+[P['trousers-'+t] for t in WHO[who]['trousers']] if p.town else under) if p.kind=='top' else ())
        if p.spec.get('apron'): g=loose.relay(g,loose.apron(B,p,g,[GG.get('trousers-'+t) or garment(B,P['trousers-'+t]) for t in LS]))
        im,m=paint_garment(B,p,g)
        if p.spec.get('apron'): im=loose.paint_apron(p,g,im)
        # (the cloth runs on past its seams as far as no skin that shows is there: from a little way off a line of skin colour stood down the side of every boot)
        a=(cv2.dilate(m.astype(np.uint8),np.ones((3,3),np.uint8))|(cv2.dilate(m.astype(np.uint8),np.ones((19,19),np.uint8))&~bare))*255; webp(out+n+'.webp',im if p.kind=='top' else np.dstack([im,a]),84); j,w=four(g['W']); h={}
        if p.kind=='trousers':
            for t in TS:                            # (a coat's skirt is open below: the trousers show for a hand's breadth inside it)
                q=P['top-'+t]; s=q.inside(g['P'],g['N']); far=.03 if q.spec.get('skirt') else .10 if q.spec.get('legs') else .02;      # (a skirt goes where the thighs do: a knee lifted under it came through the front)
                if q.spec.get('skirt'): s=np.where(g['P'][:,1]<.90,g['P'][:,1]-loose.outline(q,who)['hem'],s)
                h['top-'+t]=bits((s[g['T']]>np.where(g['P'][g['T']][...,1]<.86,far,.02)).all(1))
        for a,q in AR.items():
            if not p.town: h[a]=bits((q.inside(g['P'],g['N'])[g['T']]>.02).all(1))      # (what of it is under the armor)
        G.mesh(n,g['P'],g['N'],g['uv'],g['T'],j,w,{'hide':h,**({'rim':bits(g['rim'])} if p.kind=='top' else {})}); GG[n]=g; print(who,n,len(g['T']),flush=True)
    # ---- what goes over them: the vest, the diver's jacket, the apron, gloves (gear.py) ----
    T4=[GG['top-'+t] for t in TOPS]; R4=[GG['trousers-'+t] for t in TROUSERS]
    for n,p in AR.items():
        g=garment(B,p,[P['trousers-'+t] for t in TROUSERS]); im,m=paint_garment(B,p,g); webp(out+n+'.webp',im,86); j,w=four(g['W']); G.mesh(n,g['P'],g['N'],g['uv'],g['T'],j,w,{'rim':bits(g['rim'])}); print(who,n,len(g['T']),flush=True)
    ap=PC['apron']; g=gear.apron(B,ap,T4+R4); webp(out+'armor-apron.webp',g['im'],88); j,w=four(g['W']); G.mesh('armor-apron',g['P'],g['N'],g['uv'],g['T'],j,w); print(who,'armor-apron',len(g['T']),flush=True)
    for t in ['none']+TOPS: a=gear.apron_paint(B,ap,None if t=='none' else GG['top-'+t]); webp(out+f'apron-on-{t}.webp',a,80)
    JB=B if who=='jonah' else Base('jonah')
    for n in gear.GLOVES:
        g=gear.glove(B,JB,PC['gloves-'+n]); m=g['m']; a=(cv2.dilate(m.astype(np.uint8),np.ones((3,3),np.uint8))|(cv2.dilate(m.astype(np.uint8),np.ones((13,13),np.uint8))&~bare))*255; webp(out+f'gloves-{n}.webp',np.dstack([g['im'],a]),88); j,w=four(g['W'])
        h={}
        for k,q in {**{'top-'+t:P['top-'+t] for t in TOPS},**AR}.items(): s=q.inside(g['P'],g['N']); h[k]=bits((s[g['T']]>.012).all(1))      # (its cuff goes up inside a long sleeve)
        G.mesh('gloves-'+n,g['P'],g['N'],g['uv'],g['T'],j,w,{'hide':h}); print(who,'gloves',n,len(g['T']),flush=True)
        if who=='jonah': cv2.imwrite(OUT+f'gloves-{n}-flat.webp',gear.flat('gloves-'+n),[cv2.IMWRITE_WEBP_QUALITY,88])
    # ---- the head ----
    HJ=np.array(B.J['Head']); X,Nn,h=texel_points(hd.p[hd.vm],hd.n[hd.vm],hd.uv,hd.ti,1024); pics=face_layers(who); masks={v:subject(pic(f'{who}-head-{v}')) for v in YAW}; mth=lambda r:(hd.cams['front'][2]-r)/hd.cams['front'][0]; my=mth(MARK[who]['mouth']); e0,e1=mth(MARK[who]['eye']+95),mth(MARK[who]['brow'][0]-10); bst=lambda X_,N_:1+(9*np.exp(-((X_[:,1]-my)/.018)**2)*(np.abs(X_[:,0])<.055)+40*smoothstep(e0-.006,e0+.004,X_[:,1])*(1-smoothstep(e1-.002,e1+.008,X_[:,1]))*(1-smoothstep(.050,.064,np.abs(X_[:,0]))))*smoothstep(.02,.05,X_[:,2]);      # (the mouth, the eyes and the eyebrows from the front picture alone: from two they come out double)
    c,tt,_=cover(pics,masks,hd.cams,hd.H,hd.HT,X,Nn,front=2.2,sharp=2.5,er=(8,8,10),boost=bst); c=fill(c,tt,X); fa=atlas_img5(c,h,1024); webp(out+'face.webp',fa[...,:3],90); webp(out+'face-parts.webp',np.dstack([fa[...,3]*0,fa[...,4],fa[...,3]]),85); hd.im=np.clip(fa[...,:3],0,255).astype(np.uint8)
    for n in FACES[who]:                            # (somebody else's face on the same head: the same places of the same picture)
        pf=face_layers(who,'face-'+n); mf={v:subject(pic(f'face-{n}-{v}' if v!='back' else f'{who}-head-back')) for v in YAW}; c,tt,_=cover(pf,mf,hd.cams,hd.H,hd.HT,X,Nn,front=2.2,sharp=2.5,er=(8,8,10),boost=bst); c=fill(c,tt,X); fa=atlas_img5(c,h,1024); webp(out+f'face-{n}.webp',fa[...,:3],90); webp(out+f'face-{n}-parts.webp',np.dstack([fa[...,3]*0,fa[...,4],fa[...,3]]),85); print(who,'face',n,'eyebrow',int((fa[...,4]>128).sum()),flush=True)
    hh={}; pieces=[]; HX={}
    for kind,style in [('hair',s) for s in HAIR if s not in HERS or who=='wren']+([('beard',s) for s in BEARD] if who=='jonah' else [])+[('hat',s) for s in WHO[who]['hats']]:
        src=HAIR.get(style,'jonah') if kind=='hair' else HATS[style] if kind=='hat' else 'jonah'; S0=SHELL[(kind,style)]; Q,T,pcs,mks=S0; back=Q.copy()
        if src!=who:
            a=HD[src]; k=a.H[:,1]>1.60; s,R,t,_=icp(a.H[k],hd.H,40,.9); Q=s*Q@R.T+t
        Q,ed=fit_on(Q,T,hd); N=normals(Q,T); hh[f'{kind}-{style}']=bits(covered(hd,Q,T)[ht_index(hd)] if False else covered(hd,Q,T)); n0=len(Q); Q,T2,N,sr=edge_in(Q,T,N,hd); bk=np.concatenate([back,back[sr[n0:]]]); v2,t2,u2,_=unwrap(Q,T2,512,6)
        img,m=paint_piece(HD[src],Q,T2,N,u2,t2,v2,pcs,mks,512,bk); lum=(img@np.array([.114,.587,.299])); mean=float(np.median(lum[m])); webp(out+f'{kind}-{style}.webp',img if kind=='hat' else np.dstack([lum/mean*110]*3),86 if kind=='hat' else 84); HX[f'{kind}-{style}']=(Q[v2],N[v2],u2,t2); pieces.append(f'{kind}-{style}'); print(who,kind,style,len(t2),round(mean),flush=True)
    ey,ex=mth(MARK[who]['eye']),MARK[who]['eyex']/hd.cams['front'][0]
    for k,made in [('worn-glasses',lambda:worn.glasses(hd,ey,ex))]+[('hat-cap',lambda:worn.cap(hd,ey)[:5]),('hat-helmet',lambda:gear.helmet(hd,HD['jonah']))]:
        q,n,u,t,im_=made(); HX[k]=(q,n,u,t); webp(out+k+'.webp',im_,95)
        if k.startswith('hat-'): hh[k]=bits(covered(hd,*weld(q,t)))
    # (hair under a hat: what of it lies inside the hat, from the middle of the head, is not drawn)
    hats=[k for k in HX if k.startswith('hat-')]
    for k,(q,n,u,t) in HX.items(): G.mesh(k,q-HJ,n,u,t,extras={'hide':{a:bits(under_hat(q,t,HX[a][0],HX[a][3])) for a in hats}} if hats and k.startswith('hair-') else None)
    # stubble and scars: how much lighter or darker each makes the skin
    ones=np.ones((2304,1728,3),np.float32)
    def ratio(name,vs,mirror=False,only=None):
        pp={v:(cv2.GaussianBlur((pic(f'{name}-{v}').astype(np.float32)+3)/(pic(f'jonah-head-{v}').astype(np.float32)+3),(0,0),.8) if v in vs else ones) for v in YAW}; mm={v:np.ones((2304,1728),bool) for v in YAW}; Y=X*[-1,1,1] if mirror else X; M=Nn*[-1,1,1] if mirror else Nn; hj=HD['jonah']
        if who=='wren': s,R,t=FACE_WJ; Y=s*Y@R.T+t
        r,t_,_=cover(pp,mm,hj.cams,hj.H,hj.HT,Y,M,front=2.2,sharp=2.5,er=(0,0,0),onesided=only); return atlas_img(np.where(t_[:,None]>1e-4,r/np.maximum(t_,1e-9)[:,None],1.),h,1024)
    if who=='jonah': webp(out+'stubble.webp',ratio('beard-stubble',('front','side'))*255,80)
    for n,vs in SCARS.items():
        for sd in (0,1): webp(out+f'scar-{n}-{"lr"[sd]}.webp',ratio('scar-'+n,vs,bool(sd),True)*128,88)
    M=MARK[who]; s,cx,cy,_=hd.cams['front']; y=lambda r:(cy-r)/s-HJ[1]; info['marks']=dict(eye=y(M['eye']),eyeX=M['eyex']/s,nose=y(M['nose']),mouth=y(M['mouth']),chin=y(M['chin']),own=True); info['skin']=REFSKIN[who]
    G.mesh('head',hd.p[hd.vm]-HJ,hd.n[hd.vm],hd.uv,hd.ti,extras={'hide':hh,**info})
    # ---- written out: the skeleton, then every piece ----
    tr,ib=bones(B.J); n0=len(G.nodes); nodes=G.nodes; idx={n:n0+i for i,n in enumerate(ORDER)}
    for n in ORDER: nodes.append({'name':n,'translation':[float(x) for x in tr[n]]})
    for c_,p_ in PARENT.items(): nodes[idx[p_]].setdefault('children',[]).append(idx[c_])
    ibm=G.acc(ib,5126,'MAT4',target=None) if False else (G.v.append({'buffer':0,'byteOffset':len(G.b),'byteLength':ib.nbytes}) or G.a.append({'bufferView':len(G.v)-1,'componentType':5126,'count':len(ORDER),'type':'MAT4'}) or len(G.a)-1); G.b+=ib.astype(np.float32).tobytes()
    skin={'joints':[idx[n] for n in ORDER],'inverseBindMatrices':ibm,'skeleton':idx['root']}
    for nd in nodes[:n0]:
        if nd['name'].split('-')[0] in ('body','top','trousers','armor','gloves'): nd['skin']=0
    G.write(OUT+who+'.glb',nodes,[idx['root']]+list(range(n0)),skin); print(who,'file',round(os.path.getsize(OUT+who+'.glb')/1024),'KB; pictures',round(sum(os.path.getsize(out+f) for f in os.listdir(out))/1024),'KB')
def atlas_img5(col,hit,R,grow=24):
    im=np.zeros((R,R,col.shape[1]),np.float32); m=hit>=0; im[m]=col; i=ndi.distance_transform_edt(~m,return_distances=False,return_indices=True); return im[i[0],i[1]]
if __name__=='__main__':
    HD={w:Head(w) for w in ('jonah','wren')}; make_pictures(); PC={**{'top-'+n:Piece('top-'+n) for n in TOPS+[t for w in WHO.values() for t in w['tops']]},**{'trousers-'+n:Piece('trousers-'+n) for n in TROUSERS+[t for w in WHO.values() for t in w['trousers']]}}; SHELL={}
    T_=[PC['top-'+n] for n in TOPS]; PC.update({'armor-'+n:gear.armor('armor-'+n,T_) for n in gear.ARMOR}); PC['apron']=Piece('apron'); PC.update({'gloves-'+n:Piece('gloves-'+n) for n in gear.GLOVES})
    for k,st in [('hair',s) for s in HAIR]+[('beard',s) for s in BEARD]+[('hat',s) for s in HATS]: SHELL[(k,st)]=shell(st,k,HD[HAIR.get(st,'jonah') if k=='hair' else HATS[st] if k=='hat' else 'jonah'],count=(1100 if st in NEWER else 900) if k!='beard' else 460)
    a,b=HD['wren'],HD['jonah']; m=(a.H[:,1]>1.50)&(a.H[:,2]>-.02); s,R,t,_=icp(a.H[m],b.H,50,.9); FACE_WJ=(s,R,t)
    for w in sys.argv[1:] or ('jonah','wren'): main(w,HD)      # (one of them alone: python3 export.py wren)
