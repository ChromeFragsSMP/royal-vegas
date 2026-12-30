"""Baut fertige Figuren: Körper + Kleidung + Haare -> ein Netz, ein Texturatlas, Mimik, Umgebungsverdeckung"""
import numpy as np, sys, os, json, zlib, subprocess, functools
from PIL import Image, ImageFilter
sys.path.insert(0,os.path.dirname(__file__))
import mh
from mh import MD,MP,BONES,PARENT,S
SKIN,HAIR,TOP,SLEEVE,PANTS,SHIRT,TIE,SHOE,EYE,HAT=range(10)
B2=BONES+['eye_l','eye_r']; P2=PARENT+[5,5]
OUT=S+'chars/'; os.makedirs(OUT,exist_ok=True)

@functools.lru_cache(None)
def img(path,mode='RGBA'): return np.asarray(Image.open(path).convert(mode)).astype(np.float32)/255
lum=lambda a:a[...,0]*.3+a[...,1]*.59+a[...,2]*.11
def tri(F): return np.concatenate([F[:,[0,1,2]],F[:,[0,2,3]]]) if F.shape[1]==4 else F
def clean(F,FT):
    ok=(F[:,0]!=F[:,1])&(F[:,1]!=F[:,2])&(F[:,2]!=F[:,0]); return F[ok],FT[ok]
def islands(FT,n):
    p=np.arange(n)
    def find(a):
        while p[a]!=a: p[a]=p[p[a]]; a=p[a]
        return a
    for t in FT:
        a=find(t[0])
        for q in t[1:]:
            b=find(q)
            if a!=b: p[b]=a
    return np.array([find(t[0]) for t in FT])
def sample(tex,uv):
    h,w=tex.shape[:2]; x=np.clip((uv[...,0]*w).astype(int),0,w-1); y=np.clip(((1-uv[...,1])*h).astype(int),0,h-1); return tex[y,x]

def uvmask(P,F,FT,VT,val,size=1024):
    """Wert je Körperpunkt in die Hauttextur malen"""
    m=np.zeros((size,size),np.float32); T=tri(F); TT=tri(FT)
    for t,tt in zip(T,TT):
        if val[t].max()<=.01: continue
        u=VT[tt]*[size,-size]+[0,size]; x0,y0=np.maximum(np.floor(u.min(0)).astype(int)-1,0); x1,y1=np.minimum(np.ceil(u.max(0)).astype(int)+1,size-1)
        gx,gy=np.meshgrid(np.arange(x0,x1+1),np.arange(y0,y1+1)); (ax,ay),(bx,by),(cx,cy)=u; d=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy)
        if abs(d)<1e-9: continue
        a=((by-cy)*(gx-cx)+(cx-bx)*(gy-cy))/d; b=((cy-ay)*(gx-cx)+(ax-cx)*(gy-cy))/d; q=(a>=-.15)&(b>=-.15)&(a+b<=1.15); s=m[y0:y1+1,x0:x1+1]; v=a*val[t[0]]+b*val[t[1]]+(1-a-b)*val[t[2]]; s[q]=np.maximum(s[q],v[q])
    return m

def pack(rects,W,H):
    """einfacher MaxRects-Packer"""
    free=[(0,0,W,H)]; pos=[None]*len(rects)
    for i in sorted(range(len(rects)),key=lambda i:-max(rects[i])*1000-min(rects[i])):
        w,h=rects[i]; best=None
        for (x,y,fw,fh) in free:
            if w<=fw and h<=fh:
                s=(min(fw-w,fh-h),max(fw-w,fh-h),y,x)
                if best is None or s<best[0]: best=(s,x,y)
        if best is None: return None
        _,x,y=best; pos[i]=(x,y); nf=[]
        for (fx,fy,fw,fh) in free:
            if x>=fx+fw or x+w<=fx or y>=fy+fh or y+h<=fy: nf.append((fx,fy,fw,fh)); continue
            if x>fx: nf.append((fx,fy,x-fx,fh))
            if x+w<fx+fw: nf.append((x+w,fy,fx+fw-x-w,fh))
            if y>fy: nf.append((fx,fy,fw,y-fy))
            if y+h<fy+fh: nf.append((fx,y+h,fw,fy+fh-y-h))
        free=[a for k,a in enumerate(nf) if not any(j!=k and b[0]<=a[0] and b[1]<=a[1] and b[0]+b[2]>=a[0]+a[2] and b[1]+b[3]>=a[1]+a[3] and (b!=a or j<k) for j,b in enumerate(nf))]
    return pos

EXPR={ # Mimik aus den Ausdrucks-Zielen
 'blink':{'eye-left-closure':1,'eye-right-closure':1},
 'open':{'mouth-open':.75},
 'smile':{'mouth-corner-puller':.75,'mouth-part-later':.35,'eye-left-slit':.25,'eye-right-slit':.25},
 'angry':{'eyebrows-left-down':1,'eyebrows-right-down':1,'mouth-compression':.5,'mouth-depression':.45},
 'up':{'eyebrows-left-up':1,'eyebrows-right-up':1,'eye-left-opened-up':.6,'eye-right-opened-up':.6}}

def eyes_tex(col): return img(f'{MD}eyes/materials/{col}_eye.png') if os.path.exists(f'{MD}eyes/materials/{col}_eye.png') else img(f'{MD}eyes/materials/brown_eye.png')

def build(name,s,size=1024,quiet=False):
    Vb,VT,F,FT,G=mh.base(); V=mh.shape(s); V0=V.copy(); Vh=mh.curl(V,s.get('curl',(14,20,14)))
    M=mh.weights()[0]; J=mh.joints(V); parts=[]; dele=np.zeros(len(V),bool); body=np.isin(G,['body'])
    race=max(s.get('race',{'caucasian':1}).items(),key=lambda x:x[1])[0]; dV={}
    for e,ts in EXPR.items():
        D=np.zeros_like(V)
        for k,v in ts.items():
            t=mh.target(f'expression/units/{race}/{k}')
            if t is None: print('Mimik fehlt',k); continue
            D[t[0]]+=t[1]*v
        dV[e]=D
    def add(P,F,FT,VT,W,tex,part,q,morph=None,two=False):
        T=tri(F); TT=tri(FT); T,TT=clean(T,TT); part=np.broadcast_to(part,(len(F),)); pp=np.concatenate([part,part]) if F.shape[1]==4 else part
        Fq=tri(F); ok=(Fq[:,0]!=Fq[:,1])&(Fq[:,1]!=Fq[:,2])&(Fq[:,2]!=Fq[:,0]); parts.append(dict(P=P,T=T,TT=TT,VT=VT,W=W,tex=tex,part=pp[ok],q=q,morph=morph,two=two))
    def wear(folder,nm,tex,part,q,edit=None,two=False,W=None):
        g=mh.garment(folder,nm); C=mh.fit(g,V); w=mh.garment_weights(g) if W is None else np.tile(W,(len(C),1)); dele[g['dele']]=True
        mo={e:mh.fit(g,V+d)-C for e,d in dV.items()}
        if edit: C=edit(C,g,w)
        add(C,g['F'],g['FT'],g['VT'],w,tex,part(g,w,C) if callable(part) else part,q,mo,two); return g,C,w
    HEADW=np.zeros(len(BONES)); HEADW[BONES.index('head')]=1
    # ---- Kleidung
    arm=[BONES.index(b) for b in BONES if b.startswith(('upperarm','lowerarm','hand'))]; leg=[BONES.index(b) for b in BONES if b.startswith(('thigh','calf','foot','ball'))]
    def isl_big(g):
        I=islands(g['FT'],len(g['VT'])); u,c=np.unique(I,return_counts=True); d=dict(zip(u,c)); return np.array([d[i]>60 for i in I])
    def isl_part(g,w,fn):
        I=islands(g['FT'],len(g['VT'])); P=np.zeros(len(g['F']),int)
        for i in np.unique(I):
            k=I==i; vs=np.unique(g['F'][k]); P[k]=fn(k,w[vs][:,arm].sum(1).mean(),w[vs][:,leg].sum(1).mean(),g)
        return P
    for o in s.get('wear',[]):
        k=o['k']
        if k=='suit':
            raw=img(MD+'clothes/male_elegantsuit01/male_elegantsuit01_diffuse.png'); L=lum(raw)
            def f(q,a,l,g):
                m=np.median(sample(L,g['VT'][g['FT'][q]].mean(1))); return SHIRT if m>.42 else SLEEVE if a>.5 else PANTS if l>.45 else TOP
            gg=mh.garment('clothes/male_elegantsuit01','male_elegantsuit01'); ww=mh.garment_weights(gg); pp=isl_part(gg,ww,f)
            from PIL import ImageDraw; tm=Image.new('L',(L.shape[1],L.shape[0])); poly=[(383,79),(413,87),(412,108),(401,131),(386,161),(364,189),(358,170),(369,128),(378,108)]; ImageDraw.Draw(tm).polygon([(x*L.shape[1]/1000,y*L.shape[0]/1000) for x,y in poly],fill=255); tm=np.asarray(tm)>0; hit=sample(tm.astype(np.float32),gg['VT'][gg['FT']].mean(1))>.5; pp[(pp==SHIRT)&hit]=TIE
            blur=np.asarray(Image.fromarray((L*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(40))).astype(np.float32)/255
            D=np.clip(.72+(L-blur)*7.0,.25,1.0); D=np.where(L>.42,np.clip(L*1.08,0,1),D); H_,W_=L.shape; yy,xx=np.mgrid[0:H_,0:W_]; box=(xx>W_*.335)&(xx<W_*.505)&(yy<H_*.2); D=np.where(box&(L<=.42),.74,D); D=np.where(tm,np.clip(.62+(L-.32)*.75,.35,1),D); stripes=o.get('stripes',0)
            if stripes:                                                         # Nadelstreifen
                sl=np.zeros_like(tm); I=islands(gg['FT'],len(gg['VT']))
                for q in np.unique(I):
                    if pp[I==q][0]==SLEEVE: uv=gg['VT'][np.unique(gg['FT'][I==q])]; sl[int((1-uv[:,1].max())*H_):int((1-uv[:,1].min())*H_)+1,int(uv[:,0].min()*W_):int(uv[:,0].max()*W_)+1]=True
                st=(np.abs((np.where(sl,yy,xx)%26)-13)<1.3).astype(np.float32); D=np.where((L>.42)|box,D,D+st*stripes)
            tex=np.dstack([D,D,D,np.ones_like(D)])
            def ed(C,g,w):
                if o.get('fit'): 
                    b=(w[:,[BONES.index('spine_01'),BONES.index('pelvis'),BONES.index('spine_02')]]).sum(1); C=C.copy(); C[:,0]*=1-o['fit']*b; 
                return C
            wear('clothes/male_elegantsuit01','male_elegantsuit01',tex,lambda g,w,C:pp,.26,ed)
        elif k in('blouse','jacket','shirt','overall','jeansf','tee'):
            nm={'blouse':'female_elegantsuit01','jacket':'male_casualsuit05','shirt':'male_casualsuit03','overall':'male_worksuit01','jeansf':'female_casualsuit01','tee':'male_casualsuit06'}[k]; d=f'{MD}clothes/{nm}/{nm}'
            raw=img(d+'_diffuse.png').copy(); h,w_=raw.shape[:2]; ao=np.asarray(Image.open(d+'_ao.png').convert('L').resize((w_,h))).astype(np.float32)/255; nr=np.asarray(Image.open(d+'_normal.png').convert('RGB').resize((w_,h),Image.BOX)).astype(np.float32)/127.5-1
            sh=np.clip((.55+.45*ao)*(1+.5*nr[...,1]+.25*nr[...,0]),.2,1.5); L=lum(raw); r,b=raw[...,0],raw[...,2]
            gg=mh.garment('clothes/'+nm,nm); ww=mh.garment_weights(gg); cen=sample(raw,gg['VT'][gg['FT']].mean(1))
            def f(q,a,l,g):
                c=np.median(cen[q],0); jeans=c[2]>c[0]*1.22 and l>.3
                if k=='blouse': return SLEEVE if a>.5 else PANTS if l>.3 or lum(c)>.27 and abs(c[0]-c[2])<.06 else TOP
                if jeans or l>.55: return PANTS
                striped=c[0]>c[2]*1.02 and c[0]>c[1]*1.12
                if k=='jacket': return SHIRT if striped else SLEEVE if a>.5 else TOP
                return SLEEVE if a>.5 else TOP
            pp=isl_part(gg,ww,f)
            # Farbe je Teil: Hosen behalten Jeans-Blau, alles andere wird neutral und lässt sich einfärben
            I=islands(gg['FT'],len(gg['VT'])); keep=np.zeros((h,w_),bool)
            for i in np.unique(I):
                m=I==i; pt=pp[m][0]; uv=gg['VT'][np.unique(gg['FT'][m])]; x0,x1=int(max(0,uv[:,0].min()*w_-6)),int(uv[:,0].max()*w_+6); y0,y1=int(max(0,(1-uv[:,1].max())*h-6)),int((1-uv[:,1].min())*h+6)
                if pt==PANTS and k in('jacket','shirt','jeansf','tee'): keep[y0:y1,x0:x1]=True
            Dn=np.clip((.80 if not o.get('stripes') else .58+.42*np.clip((r-.25)*2.2,0,1))*sh,0,1); neu=np.dstack([Dn]*3); jeans=np.clip(raw[...,:3]*(.65+.35*sh[...,None])*1.15,0,1); g3=lum(jeans)[...,None]; jeans=np.clip(jeans*.55+g3*.45,0,1)
            tex=np.dstack([np.where(keep[...,None],jeans,neu),np.ones((h,w_))]).astype(np.float32); wear('clothes/'+nm,nm,tex,lambda g,w,C:pp,.28)
        elif k=='gown': gown(o,add,V,F,G,M,J,dV,dele,arm,leg)
        elif k=='shoes':
            nm=o.get('n','shoes03'); d=f'{MD}clothes/{nm}/{nm}'; raw=img(d+'_diffuse.png'); L=lum(raw)
            tex=raw if not o.get('neutral') else np.dstack([np.clip(L*2.4+.12,0,1)]*3+[np.ones_like(L)]); wear('clothes/'+nm,nm,tex.astype(np.float32),SHOE,.16)
        elif k=='fedora':
            d=MD+'clothes/fedora01/materials/'; f=sorted(x for x in os.listdir(d) if x.lower().endswith(('.png','.jpg','.jpeg')) and 'normal' not in x.lower() and 'bump' not in x.lower() and 'spec' not in x.lower())
            raw=img(d+f[0]); L=lum(raw); D=np.clip(L/max(np.median(L),.05)*.62,0,1); tex=np.dstack([D,D,D,np.ones_like(D)]).astype(np.float32); wear('clothes/fedora01','fedora',tex,HAT,.35,W=HEADW)
    # ---- Haare, Brauen, Wimpern, Augen, Zähne
    def hairtex(p):
        t=img(p).copy(); a=t[...,3]; L=lum(t); m=L[a>.5].mean() if (a>.5).any() else .3; D=np.clip(.62*(L/m)**.9,0,1); D=np.where(a>.12,D,.6); return np.dstack([D,D,D,a]).astype(np.float32)
    if s.get('hair'):
        d=f"{MD}hair/{s['hair']}/"; p=[x for x in os.listdir(d) if x.endswith('diffuse.png')][0]; wear('hair/'+s['hair'],s['hair'],hairtex(d+p),HAIR,s.get('hairq',.42),two=True)
        if s.get('fringe'):                                                     # Pony kürzen, damit man beide Augen sieht
            g=mh.garment('eyes/low-poly','low-poly'); E_=mh.fit(g,V); ye=E_[:,1].mean(); ze=E_[:,2].max(); hw=.70*s.get('fringew',1)
            def cut(P):
                x=P[:,0]; ln=ye+.36-.30*np.clip((abs(x)-.38)/.30,0,1)**2+.045*np.sin(x*41)+.03*np.sin(x*97+1); return np.maximum.reduce([ze-.62-P[:,2],P[:,1]-ln,(abs(x)-hw)*1.6])
            q=parts[-1]; key=np.stack([q['T'].ravel(),q['TT'].ravel()],1); uq,inv=np.unique(key,axis=0,return_inverse=True); inv=inv.ravel(); ks=list(q['morph']); T2,A=clip(inv.reshape(-1,3),cut(q['P'][uq[:,0]]),[q['P'][uq[:,0]],q['W'][uq[:,0]],q['VT'][uq[:,1]]]+[q['morph'][k][uq[:,0]] for k in ks]); q.update(P=A[0],W=A[1],VT=A[2],T=T2,TT=T2,part=np.full(len(T2),HAIR),morph=dict(zip(ks,A[3:])))
    e=s.get('brow','eyebrow001'); d=f'{MD}eyebrows/{e}/'; p=[x for x in os.listdir(d) if x.endswith('.png')][0]; t=img(d+p).copy(); t=np.dstack([np.full(t.shape[:2],.55)]*3+[np.clip(t[...,3]*s.get('browk',1.25),0,1)]).astype(np.float32); wear('eyebrows/'+e,e,t,HAIR,1.0,W=HEADW,two=True)
    e=s.get('lash','eyelashes02' if s.get('gender',1)<.5 else 'eyelashes01'); d=f'{MD}eyelashes/{e}/'; p=[x for x in os.listdir(d) if x.endswith('.png')][0]; t=img(d+p); t=np.dstack([np.full(t.shape[:2],.05)]*3+[t[...,3]]).astype(np.float32); wear('eyelashes/'+e,e,t,EYE,.8,W=HEADW,two=True)
    g=mh.garment('eyes/low-poly','low-poly'); C=mh.fit(g,V); We=np.zeros((len(C),len(BONES))); add(C,g['F'],g['FT'],g['VT'],We,eyes_tex(s.get('eye','brown')),EYE,.9,{e:C*0 for e in dV}); parts[-1]['eye']=C[:,0]>0
    # ---- Haut
    sk=img(MD+'skins/textures/'+s['skin']+'.png').copy(); hsz=1024
    if s.get('lips'):
        m=np.asarray(Image.open(MP+'textures/mpfb_lips.jpg').convert('L').resize((2048,2048))).astype(np.float32)/255*s['lips'][3]; c=np.array(s['lips'][:3]); L=lum(sk)[...,None]; sk[...,:3]=sk[...,:3]*(1-m[...,None])+np.clip(c*(.35+L*1.0),0,1)*m[...,None]
    if s.get('shadow'):
        m=np.asarray(Image.open(MP+'textures/mpfb_eyelids.jpg').convert('L').resize((2048,2048)).filter(ImageFilter.GaussianBlur(6))).astype(np.float32)/255*s['shadow']; sk[...,:3]*=(1-m*.55)[...,None]
    if s.get('beard'):
        hd=M[:,BONES.index('head')]>.35; ey=[V[np.unique(F[G==g])].mean(0) for g in np.unique(G) if g in('joint-l-eye','joint-r-eye')]; e0=np.mean(ey,0); y=V[:,1]-e0[1]; nx=np.abs(V[:,0]); z=V[:,2]-e0[2]
        # Bartzone: Oberlippe, Kinn, Unterkiefer, dünn am Hals, Koteletten bis zum Ohr (Maße in dm ab Auge)
        lim=-.46+.30*np.clip((nx-.36)/.34,0,1); val=np.clip((lim-y)*8,0,1)*np.clip((y+1.75)*2.2,0,1)*np.clip((z+1.05)*4,0,1); val*=1-.75*np.clip((-1.12-y)*4,0,1)
        m=uvmask(V,F[body],FT[body],VT,np.where(np.arange(len(V))<13380,val,0)); lm=np.asarray(Image.open(MP+'textures/mpfb_lips.jpg').convert('L').resize((1024,1024)).filter(ImageFilter.GaussianBlur(2))).astype(np.float32)/255; m=np.clip(m-lm*1.3,0,1); rng=np.random.default_rng(3); nz=rng.random((1024,1024)).astype(np.float32); nz=np.asarray(Image.fromarray((nz*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(.6))).astype(np.float32)/255
        k=np.asarray(Image.fromarray((np.clip(m*(.55+.9*(nz-.3)),0,1)*255).astype(np.uint8)).resize((2048,2048),Image.BICUBIC)).astype(np.float32)/255*s['beard'][3]; sk[...,:3]=sk[...,:3]*(1-k[...,None])+np.array(s['beard'][:3])*k[...,None]
    if s.get('scalp'):                                                          # Haaransatz unter der Frisur abdunkeln
        c=np.array(s['scalp']); hd=M[:,BONES.index('head')]>.5; hy=J['head____head'][1]; top=V[hd&(np.arange(len(V))<13380)][:,1].max(); y=(V[:,1]-hy)/(top-hy); zn=(V[:,2]-V[hd][:,2].min())/(V[hd][:,2].max()-V[hd][:,2].min()); val=np.clip((y-.62-.32*np.clip(zn-.45,0,1))*8,0,1)*hd; val=np.maximum(val,np.clip((.42-zn)*6,0,1)*np.clip((y-.18)*6,0,1)*hd); m=uvmask(V,F[body],FT[body],VT,val); k=np.asarray(Image.fromarray((m*255).astype(np.uint8)).resize((2048,2048),Image.BICUBIC).filter(ImageFilter.GaussianBlur(5))).astype(np.float32)/255*.85; sk[...,:3]=sk[...,:3]*(1-k[...,None])+c*k[...,None]
    sk[...,:3]=np.clip(sk[...,:3]*np.array(s.get('tone',(1,1,1))),0,1)
    fb=np.nonzero(body)[0]; fb=fb[~dele[F[fb]].any(1)]; I=islands(FT[fb],len(VT)); hw=M[:,BONES.index('head')]+M[:,BONES.index('neck_01')]; handw=M[:,BONES.index('hand_l')]+M[:,BONES.index('hand_r')]
    for i in np.unique(I):
        q=fb[I==i]; vs=np.unique(F[q]); isH=hw[vs].mean()>.4; isF=handw[vs].mean()>.5; inner=len(q)<260 and isH
        uvc=VT[np.unique(FT[q])]; inner=(uvc[:,0].max()<.17) or (uvc[:,1].max()<.14 and uvc[:,0].min()>.70) or (isH and len(q)<330)
        if inner: add(Vh,F[q],FT[q],VT,M,sk,SKIN,.12,dV); continue
        if isH and s.get('hair'):                                               # Hinterkopf liegt unter der Frisur: eigene, kleine Insel
            zc=V[F[q]].mean(1); hv=V[M[:,BONES.index('head')]>.5]; zz=(zc[:,2]-hv[:,2].min())/(hv[:,2].max()-hv[:,2].min()); yy=(zc[:,1]-J['head____head'][1])/(hv[:,1].max()-J['head____head'][1]); bk=(zz<.40)&(yy>.05)|(yy>.93)
            for m,d in ((~bk,1.),(bk,.28)):
                if m.any(): add(Vh,F[q[m]],FT[q[m]]+0,VT,M,sk,SKIN,d,dV)
            continue
        add(Vh,F[q],FT[q],VT,M,sk,SKIN,1. if isH else .34 if isF else .2,dV)
    # ================= zusammensetzen =================
    dens={}; H=[]; allP=[]; allT=[]; UV=[]; Wt=[]; PT=[]; MO={e:[] for e in dV}; rects=[]; ref=[]
    for pi,p in enumerate(parts):
        I=islands(p['TT'],len(p['VT'])); p['I']=I; h,w=p['tex'].shape[:2]; p['isl']={}
        for i in np.unique(I):
            uv=p['VT'][np.unique(p['TT'][I==i])]; x0,x1=np.floor(uv[:,0].min()*w)-2,np.ceil(uv[:,0].max()*w)+2; y0,y1=np.floor((1-uv[:,1].max())*h)-2,np.ceil((1-uv[:,1].min())*h)+2; r=(x0,y0,x1,y1); same=None
            for rr,(a,b) in enumerate(ref):
                if a==pi and all(abs(b[k]-r[k])<8 for k in range(4)): same=rr; break
            if same is None: ref.append((pi,r)); same=len(ref)-1
            p['isl'][i]=same
            m=I==i; a=p['P'][p['T'][m]]; A3=np.linalg.norm(np.cross(a[:,1]-a[:,0],a[:,2]-a[:,0]),axis=1).sum()/2; b=p['VT'][p['TT'][m]]*[w,h]; e1,e2=b[:,1]-b[:,0],b[:,2]-b[:,0]; A2=np.abs(e1[:,0]*e2[:,1]-e1[:,1]*e2[:,0]).sum()/2; dens[same]=max(dens.get(same,0),p['q']*np.sqrt(A3/max(A2,1e-6)))
    lo,hi=5.,400.
    def sizes(k): return [(max(6,int(np.ceil((r[2]-r[0])*min(1.15,dens[n]*k)))+4),max(6,int(np.ceil((r[3]-r[1])*min(1.15,dens[n]*k)))+4)) for n,(a,r) in enumerate(ref)]
    for _ in range(14):
        k=(lo+hi)/2; q=pack(sizes(k),size,size)
        if q: lo=k; best=(k,q)
        else: hi=k
    k,pos=best; sz=sizes(k); atlas=np.zeros((size,size,4),np.float32); atlas[...,:3]=.5; atlas[...,3]=1
    for (a,r),(x,y),(w,h) in zip(ref,pos,sz):
        t=parts[a]['tex']; H_,W_=t.shape[:2]; x0,y0,x1,y1=[int(v) for v in r]; ys=np.clip(np.arange(y0,y1),0,H_-1); xs=np.arange(x0,x1); xs=xs%W_ if x1>W_+4 else np.clip(xs,0,W_-1); cr=t[ys][:,xs]
        ch=[Image.fromarray(cr[...,c]).resize((w-4,h-4),Image.BOX if cr.shape[0]>h else Image.BICUBIC) for c in range(4)]; c=np.dstack([np.asarray(q) for q in ch]); c=np.pad(c,((2,2),(2,2),(0,0)),'edge'); atlas[y:y+h,x:x+w]=np.clip(c,0,1)
    n=0; keyall={}
    for pi,p in enumerate(parts):
        h,w=p['tex'].shape[:2]; I=p['I']; T,TT=p['T'],p['TT']; r=np.array([ref[p['isl'][i]][1] for i in I]); ps=np.array([pos[p['isl'][i]] for i in I]); s2=np.array([sz[p['isl'][i]] for i in I])
        uv=p['VT'][TT]; px=np.stack([uv[...,0]*w,(1-uv[...,1])*h],-1); f=(px-r[:,None,:2])/(r[:,None,2:]-r[:,None,:2]); U=(ps[:,None]+2+f*(s2[:,None]-4))/size
        key=np.stack([T.ravel(),TT.ravel(),np.repeat(p['part'],3),np.repeat([p['isl'][i] for i in I],3)],1); uq,first,inv=np.unique(key,axis=0,return_index=True,return_inverse=True); inv=inv.ravel()
        vi=uq[:,0]; allP.append(p['P'][vi]); W=p['W'][vi]; We=np.zeros((len(vi),len(B2))); We[:,:len(BONES)]=W
        if 'eye' in p: We[:]=0; e=p['eye'][vi]; We[e,B2.index('eye_l')]=1; We[~e,B2.index('eye_r')]=1
        Wt.append(We); UV.append(U.reshape(-1,2)[first]); PT.append(uq[:,2]); allT.append(inv.reshape(-1,3)+n); H.append(vi+pi*100000)
        for e in dV: MO[e].append((p['morph'][e][vi] if p['morph'] else np.zeros((len(vi),3))))
        n+=len(vi)
    P=np.concatenate(allP); T=np.concatenate(allT); UV=np.concatenate(UV); Wt=np.concatenate(Wt); PT=np.concatenate(PT); wid=np.concatenate(H); MO={e:np.concatenate(v) for e,v in MO.items()}
    # Normalen über Texturnähte hinweg glatt
    _,wi=np.unique(wid,return_inverse=True); wi=wi.ravel(); Pw=np.zeros((wi.max()+1,3)); Pw[wi]=P; N=vnormals(Pw,wi[T])[wi]
    ao=occlusion(P,T,N)
    ground=P[:,1].min(); sc=s.get('scale',.097); P=(P-[0,ground,0])*sc; Jp=[(J[b+'____head']-[0,ground,0])*sc for b in BONES]
    for sd in 'lr':
        g=[x for x in np.unique(G) if x==f'joint-{sd}-eye']; vs=np.unique(F[G==f'joint-{sd}-eye']) if g else None; c=V[vs].mean(0) if vs is not None and len(vs) else C[(C[:,0]>0)==(sd=='l')].mean(0); Jp.append((c-[0,ground,0])*sc)
    return dict(name=name,P=P,T=T,N=N,UV=UV,W=Wt,part=PT,ao=ao,morph={e:v*sc for e,v in MO.items()},J=np.array(Jp),atlas=atlas,texk=k,top=P[:,1].max())

def clip(T,d,A):
    """Dreiecke an der Linie d=0 sauber abschneiden; A: Felder je Punkt werden mitgeführt"""
    new={}; ex=[[] for _ in A]; n=len(d); out=[]
    def cut(i,j):
        k=(min(i,j),max(i,j))
        if k not in new:
            a,b=k; t=d[a]/(d[a]-d[b]); new[k]=n+len(new)
            for e,x in zip(ex,A): e.append(x[a]*(1-t)+x[b]*t)
        return new[k]
    for t in T:
        s=[d[i]>0 for i in t]; c=sum(s)
        if c==3: out.append(t)
        elif c==1: k=s.index(True); a,b_,c_=t[k],t[(k+1)%3],t[(k+2)%3]; out.append([a,cut(a,b_),cut(a,c_)])
        elif c==2: k=s.index(False); a,b_,c_=t[k],t[(k+1)%3],t[(k+2)%3]; p,q=cut(a,b_),cut(a,c_); out+=[[p,b_,c_],[p,c_,q]]
    return np.array(out,int),[np.concatenate([x,np.array(e).reshape((-1,)+x.shape[1:])]) if e else x for x,e in zip(A,ex)]
def cyl_uv(P,T,rep=1.):
    """Zylinder-Abwicklung mit Naht hinten; liefert eigene Texturpunkte"""
    u=np.unique(T); c=P[u].mean(0); a=np.arctan2(P[:,0]-c[0],P[:,2]-c[2])/(2*np.pi)+.5; y0,y1=P[u][:,1].min(),P[u][:,1].max(); uv=np.stack([a,np.clip((P[:,1]-y0)/(y1-y0),0,1)],1); TT=T.copy(); add2=[]
    for i in np.nonzero(a[T].max(1)-a[T].min(1)>.5)[0]:
        for q in range(3):
            if uv[T[i,q],0]<.5: add2.append(uv[T[i,q]]+[1,0]); TT[i,q]=len(uv)+len(add2)-1
    VT=np.vstack([uv,np.array(add2)]) if add2 else uv; return VT/[1.25,1],TT
def gown(o,add,V,F,G,M,J,dV,dele,arm,leg):
    from scipy.spatial import cKDTree
    ti=np.nonzero(G=='helper-tights')[0]; sk=np.nonzero(G=='helper-skirt')[0]; body=np.unique(F[G=='body']); lo=V[body][:,1].min(); sv=np.unique(F[sk]); Q=V.copy(); top=np.percentile(Q[sv][:,1],97); bot=Q[sv][:,1].min(); up=J['upperarm_l____head']; xs=abs(up[0]); aw=M[:,arm].sum(1)
    # Oberteil: Körperhülle, leicht abgehoben, Ausschnitt und Armloch als glatte Kurven
    tv=np.unique(F[ti]); Nn=vnormals(V,tri(F[ti])); P=V.copy(); P[tv]+=Nn[tv]*.045; x,y,z=P[:,0],P[:,1],P[:,2]; front=z>J['spine_03____head'][2]+.2
    neck=np.where(front,up[1]-o.get('neck',.35)-o.get('v',.0)*np.clip(1-abs(x)/.62,0,1)+o.get('sweet',.0)*np.exp(-((abs(x)-.62)/.4)**2),up[1]-o.get('back',.35)*np.clip(1-abs(x)/1.4,0,1)); d=neck-y
    if o.get('strap'): d=np.maximum(d,np.minimum(o['strap']/2-abs(abs(x)-xs*.70),up[1]+.9-y))
    if o.get('high'): d=np.maximum(d,J['neck_01____head'][1]+.12-y)
    if o.get('sleeve'): L=o['sleeve']; e,h=(J['lowerarm_l____head'],J['hand_l____head']); ax=(h-e)/np.linalg.norm(h-e); Pm=P*[1,1,1]; Pm[:,0]=abs(Pm[:,0]); s=((Pm-e)@ax)/np.linalg.norm(h-e); d=np.where(aw>.25,np.where(s>-.4,(L-s)*2,.8),d)
    else: d=np.minimum(d,np.where(y>up[1]-1.9,(.46-aw)*2.2,(.5-aw)*2.2))
    d=np.minimum(d,y-(top-.30)); T,(P2,W2)=clip(tri(F[ti]),d,[P,M]); VTc,TTc=cyl_uv(P2,T); n=256; rng=np.random.default_rng(2); nz=np.asarray(Image.fromarray((rng.random((n,n))*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.2))).astype(np.float32)/255-.5; yy,xx=np.mgrid[0:n,0:n]/n
    f1=np.clip(.80+nz*.5+.035*np.sin(xx*np.pi*2*9+np.sin(yy*7)*1.5)*np.clip(yy*2-.6,0,1),0,1); tx1=np.dstack([f1,f1,f1,np.ones_like(f1)]).astype(np.float32); zero={e:P2*0 for e in dV}
    add(P2,T,TTc,VTc,W2,tx1,TOP,.2,zero,True)
    # Rock: vom Bund bis knapp über den Boden, unten weit
    t=np.clip((top-Q[sv][:,1])/(top-bot),0,1); hem=lo+o.get('hem',.10); Q[sv,1]=np.where(t>0,top-(top-hem)*t,Q[sv][:,1]); c0=Q[sv].mean(0); a=np.arctan2(Q[sv][:,2]-c0[2],Q[sv][:,0]-c0[0]); fl=1+o.get('flare',.30)*t**1.6; wav=1+.055*t*np.cos(a*9)+.02*t*np.cos(a*4+1); Q[sv,0]=c0[0]+(Q[sv][:,0]-c0[0])*fl*wav; Q[sv,2]=c0[2]+(Q[sv][:,2]-c0[2])*fl*1.12**t*wav+.12*t
    kd=cKDTree(P[tv]); near=t<.45; ds,ix=kd.query(Q[sv]); Np=Nn[tv[ix]].copy(); Np[:,1]*=.2; Np/=np.linalg.norm(Np,axis=1,keepdims=True); gap=((Q[sv]-P[tv[ix]])*Np).sum(1); push=np.where(near,np.maximum(0,.085-gap),0); Q[sv]+=Np*push[:,None]
    n=512; yy,xx=np.mgrid[0:n,0:n]/n; f2=.78+(.15*np.sin(xx*np.pi*2*21+3*np.sin(yy*4))+.06*np.sin(xx*np.pi*2*9+1))*np.clip(yy*1.5-.05,0,1); f2=np.clip(f2,0,1); tx2=np.dstack([f2,f2,f2,np.ones_like(f2)]).astype(np.float32); Ts=tri(F[sk]); VTs,TTs=cyl_uv(Q,Ts); add(Q,Ts,TTs,VTs,M,tx2,PANTS,.16,{e:Q*0 for e in dV},True)
    # Gürtel über der Naht
    ed={}
    for q in F[sk]:
        for i in range(4): k=(min(q[i],q[(i+1)%4]),max(q[i],q[(i+1)%4])); ed[k]=ed.get(k,0)+1
    rim=[k for k,v in ed.items() if v==1 and Q[list(k)][:,1].mean()>top-.8]
    if rim:
        rv=np.unique(rim); c1=Q[rv].mean(0); rn=Q[rv]-c1; rn[:,1]=0; rn/=np.maximum(np.linalg.norm(rn,axis=1,keepdims=True),1e-6); m=len(rv); idx={v:i for i,v in enumerate(rv)}; PB=np.concatenate([Q[rv]+rn*.01+[0,.05,0],Q[rv]+rn*.045+[0,.02,0],Q[rv]+rn*.055-[0,.13,0],Q[rv]+rn*.02-[0,.17,0]]); TB=[]
        for a_,b_ in rim:
            i,j=idx[a_],idx[b_]
            if np.cross(rn[i],rn[j])[1]<0: i,j=j,i
            for r in range(3): TB+=[[i+r*m,i+(r+1)*m,j+(r+1)*m],[i+r*m,j+(r+1)*m,j+r*m]]
        TB=np.array(TB); add(PB,TB,TB,np.tile([[.5,.5]],(len(PB),1))+np.random.default_rng(1).random((len(PB),2))*.4,np.tile(M[rv],(4,1)),np.full((16,16,4),(.8,.8,.8,1),np.float32),TIE,.1,{e:PB*0 for e in dV},True)
    cov=np.zeros(len(V),bool); dd=np.minimum(neck-.55-y,(.18-aw)*3); 
    if o.get('sleeve'): dd=np.where(aw>.25,d-.3,neck-.55-y) if not o.get('high') else np.where(aw>.25,d-.3,J['neck_01____head'][1]-.4-y)
    cov[:13380]=(dd>0)[:13380]&((y>lo+1.2)[:13380]); dele|=cov

def vnormals(P,T):
    n=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]); N=np.zeros_like(P)
    for k in range(3): np.add.at(N,T[:,k],n)
    return N/np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-12)
def occlusion(P,T,N,rays=72,dist=2.6):
    from embreex.rtcore_scene import EmbreeScene
    from embreex.mesh_construction import TriangleMesh
    sc=EmbreeScene(); TriangleMesh(sc,P[T].astype(np.float32)); rng=np.random.default_rng(1); hit=np.zeros(len(P)); t=np.where(np.abs(N[:,:1])<.9,[[1.,0,0]],[[0,1.,0]]); a=np.cross(N,t); a/=np.maximum(np.linalg.norm(a,axis=1,keepdims=True),1e-9); b=np.cross(N,a); O=(P+N*.035).astype(np.float32)
    for i in range(rays):
        r=np.sqrt((i+.5)/rays); ph=i*2.399963+rng.random(len(P))*.6; d=a*(r*np.cos(ph))[:,None]+b*(r*np.sin(ph))[:,None]+N*np.sqrt(max(0,1-r*r)); q=sc.run(O,d.astype(np.float32),query='DISTANCE'); hit+=np.clip(1-np.asarray(q)/dist,0,1)*(np.asarray(q)<dist)
    return np.clip(1-hit/rays*1.25,.12,1)
