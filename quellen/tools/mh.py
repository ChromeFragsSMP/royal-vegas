"""Menschen aus MakeHuman-Daten (CC0): formen, ankleiden, Skelett, Gewichte."""
import numpy as np, json, os, functools
S='/tmp/claude-0/s/761351522081/scratchpad/'
MH=S+'dl/mh/makehuman/data/'; MD=S+'dl/mhd/usr/share/makehuman/data/'; MP=S+'dl/mpfb2/src/mpfb/data/'

@functools.lru_cache(None)
def base():
    V=[];VT=[];F=[];FT=[];G=[];cur=''
    for l in open(MH+'3dobjs/base.obj'):
        if l.startswith('v '): V.append([float(x) for x in l.split()[1:4]])
        elif l.startswith('vt '): VT.append([float(x) for x in l.split()[1:3]])
        elif l.startswith('g '): cur=l.split()[1]
        elif l.startswith('f '):
            p=[x.split('/') for x in l.split()[1:]]
            if len(p)==3: p.append(p[2])
            F.append([int(a[0])-1 for a in p]); FT.append([int(a[1])-1 for a in p]); G.append(cur)
    return np.array(V),np.array(VT),np.array(F),np.array(FT),np.array(G)

@functools.lru_cache(None)
def target(path):
    f=MH+'targets/'+path+'.target'
    if not os.path.exists(f): return None
    a=[l.split() for l in open(f) if l.strip() and l[0]!='#']
    a=[x for x in a if len(x)==4]
    return np.array([int(x[0]) for x in a],int),np.array([[float(y) for y in x[1:]] for x in a],float).reshape(-1,3)

def macro(s):
    """s: gender age muscle weight height prop race cup firm -> {Ziel: Gewicht}"""
    g,a,m,w,h,p=[s.get(k,d) for k,d in (('gender',1),('age',.5),('muscle',.5),('weight',.5),('height',.5),('prop',.7))]
    gen={'male':g,'female':1-g}
    if a<.5:
        young=max(0,(a-.1875)*3.2); baby=max(0,1-a*5.333); child=max(0,min(1,5.333*a)-young); old=0
    else: old=max(0,a*2-1); young=1-old; baby=child=0
    ages={'young':young,'old':old,'child':child,'baby':baby}
    tri=lambda x,n:{'max'+n:max(0,x*2-1),'min'+n:max(0,1-x*2),'average'+n:1-abs(x*2-1)}
    mu,we=tri(m,'muscle'),tri(w,'weight'); race=s.get('race',{'caucasian':1}); T={}
    def add(k,v):
        if v>1e-4: T[k]=T.get(k,0)+v
    for gn,gv in gen.items():
        for an,av in ages.items():
            for rn,rv in race.items(): add(f'macrodetails/{rn}-{gn}-{an}',gv*av*rv)
            for mn,mv in mu.items():
                for wn,wv in we.items():
                    q=gv*av*mv*wv; add(f'macrodetails/universal-{gn}-{an}-{mn}-{wn}',q)
                    for hn,hv in (('maxheight',max(0,h*2-1)),('minheight',max(0,1-h*2))): add(f'macrodetails/height/{gn}-{an}-{mn}-{wn}-{hn}',q*hv)
                    for pn,pv in (('idealproportions',max(0,p*2-1)),('uncommonproportions',max(0,1-p*2))): add(f'macrodetails/proportions/{gn}-{an}-{mn}-{wn}-{pn}',q*pv)
                    if gn=='female':
                        cu,fi=tri(s.get('cup',.5),'cup'),tri(s.get('firm',.6),'firmness')
                        for cn,cv in cu.items():
                            for fn,fv in fi.items(): add(f'breast/{gn}-{an}-{mn}-{wn}-{cn}-{fn}',q*cv*fv)
    return T

def shape(s):
    V=base()[0].copy(); T=macro(s)
    for k,v in s.get('detail',{}).items():
        ks=[k] if '/l-' not in k else [k,k.replace('/l-','/r-')]
        for q in ks: T[q]=T.get(q,0)+v
    miss=[]
    for k,v in T.items():
        t=target(k)
        if t is None: miss.append(k); continue
        V[t[0]]+=t[1]*v
    miss=[m for m in miss if not m.startswith('breast') and 'average' not in m.split('/')[-1]]
    if miss: print('fehlt:',miss[:6])
    return V

@functools.lru_cache(None)
def garment(folder,name):
    """mhclo + npz -> Netz und Bindung an den Körper"""
    d=f'{MD}{folder}/'; f=d+name+'.mhclo'; sc={}; rows=[]; dele=[]; mode=0
    for l in open(f):
        p=l.split()
        if not p or p[0].startswith('#'): continue
        if p[0] in('x_scale','y_scale','z_scale'): sc[p[0][0]]=(int(p[1]),int(p[2]),float(p[3])); continue
        if p[0]=='obj_file': obj=p[1]; continue
        if p[0]=='verts': mode=1; continue
        if p[0]=='delete_verts': mode=2; continue
        if p[0]=='weights' or p[0]=='weights_file': mode=0 if p[0]=='weights' else mode; continue
        if mode==1:
            if len(p)==1: rows.append((int(p[0]),0,0,1.,0.,0.,0.,0.,0.))
            elif len(p)==9: rows.append(tuple(int(x) for x in p[:3])+tuple(float(x) for x in p[3:]))
            elif len(p)==6: rows.append(tuple(int(x) for x in p[:3])+tuple(float(x) for x in p[3:])+(0.,0.,0.))
        elif mode==2:
            i=0
            while i<len(p):
                if i+2<len(p) and p[i+1]=='-': dele+=range(int(p[i]),int(p[i+2])+1); i+=3
                else: dele.append(int(p[i])); i+=1
    z=np.load(d+obj.replace('.obj','.npz'))
    n=z['nfaces'] if 'nfaces' in z.files else None
    F=z['fvert'].astype(int); FT=z['fuvs'].astype(int)
    R=np.array(rows)
    return dict(F=F,FT=FT,VT=z['texco'].astype(float),idx=R[:,:3].astype(int),w=R[:,3:6],off=R[:,6:9],scale=sc,dele=np.array(sorted(set(dele)),int),name=name,dir=d)

def fit(g,V):
    s=[abs(V[g['scale'][a][0],i]-V[g['scale'][a][1],i])/g['scale'][a][2] for i,a in enumerate('xyz')] if g['scale'] else [1,1,1]
    return (V[g['idx']]*g['w'][:,:,None]).sum(1)+g['off']*np.array(s)

RIG=json.load(open(MD+'rigs/game_engine.mhskel'))
def joints(V): return {k:V[v].mean(0) for k,v in RIG['joints'].items()}
BONES=['pelvis','spine_01','spine_02','spine_03','neck_01','head','clavicle_l','upperarm_l','lowerarm_l','hand_l','clavicle_r','upperarm_r','lowerarm_r','hand_r','thigh_l','calf_l','foot_l','ball_l','thigh_r','calf_r','foot_r','ball_r']
PARENT=[-1,0,1,2,3,4,3,6,7,8,3,10,11,12,0,14,15,16,0,18,19,20]
@functools.lru_cache(None)
def weights():
    W=json.load(open(MP+'rigs/standard/weights.game_engine.json'))['weights']; n=len(base()[0]); M=np.zeros((n,len(BONES))); full={}
    for b,l in W.items():
        full[b]=l; t=b
        if b=='Root': t='pelvis'
        elif b.split('_')[0] in('index','middle','ring','pinky','thumb'): t='hand_'+b[-1]
        j=BONES.index(t)
        for v,w in l: M[v,j]+=w
    s=M.sum(1,keepdims=True); M=np.where(s>0,M/np.maximum(s,1e-9),M); M[s[:,0]==0,0]=1
    return M,full
_W0=weights
@functools.lru_cache(None)
def weights():
    """Schulter beruhigen: nahe am Gelenk übernimmt das Schlüsselbein, sonst bläht sich der Ärmel beim Senken"""
    M,X=_W0(); M=M.copy(); V=base()[0]; J=joints(V)
    for s in 'lr':
        a,b=J[f'upperarm_{s}____head'],J[f'lowerarm_{s}____head']; u=(b-a)/np.linalg.norm(b-a); t=((V-a)@u)/np.linalg.norm(b-a); k=np.clip((t+.12)/.40,0,1); k=k*k*(3-2*k); i,c=BONES.index(f'upperarm_{s}'),BONES.index(f'clavicle_{s}'); mv=M[:,i]*(1-k); M[:,i]-=mv; M[:,c]+=mv
    return M,X
@functools.lru_cache(None)
def _achsel():
    """Körperpunkte und Gelenkmitten für weiche Nähte: Achseln und Schritt"""
    from scipy.spatial import cKDTree
    Vb,VT,F,FT,G=base(); V=Vb; J=joints(V); v=np.unique(F[np.isin(G,['body'])]) if len(G)==len(F) else np.arange(len(V)); u=np.linalg.norm(J['upperarm_l____head']-J['lowerarm_l____head'])/.27
    Z=[(J[f'upperarm_{q}____head']-np.array([0,.02*u,0]),J[f'upperarm_{q}____head']-np.array([0,.14*u,0]),.10*u,.17*u) for q in 'lr']
    a=(J['thigh_l____head']+J['thigh_r____head'])/2; Z.append((a-np.array([0,.04*u,0]),a-np.array([0,.12*u,0]),.07*u,.13*u)); return cKDTree(V[v]),v,Z,u
def garment_weights(g,sig=.034):
    """Gewichte vom Körper; an Achseln und Schritt über alle nahen Körperpunkte gemittelt. Beide Stofflagen lesen dasselbe Feld und laufen deshalb nicht ineinander"""
    M=weights()[0]; w=np.clip(g['w'],0,None); w/=np.maximum(w.sum(1,keepdims=True),1e-9); W=(M[g['idx']]*w[:,:,None]).sum(1)
    tr,v,Z,u=_achsel(); X=fit(g,base()[0]); k=np.zeros(len(X))
    for a,b,r0,r1 in Z:
        d=b-a; t=np.clip(((X-a)@d)/(d@d),0,1); q=np.linalg.norm(X-a-t[:,None]*d,axis=1); h=np.clip((r1-q)/(r1-r0),0,1); k=np.maximum(k,h*h*(3-2*h))
    for i in np.nonzero(k>.001)[0]:
        n=np.asarray(tr.query(X[i],240)[1]); q=((tr.data[n]-X[i])**2).sum(1); e=np.exp(-(q-q.min())/(2*(sig*u)**2)); W[i]=(1-k[i])*W[i]+k[i]*(e@M[v[n]])/e.sum()
    return W

def rot(axis,a):
    x,y,z=axis/np.linalg.norm(axis); c,s=np.cos(a),np.sin(a); C=1-c
    return np.array([[c+x*x*C,x*y*C-z*s,x*z*C+y*s],[y*x*C+z*s,c+y*y*C,y*z*C-x*s],[z*x*C-y*s,z*y*C+x*s,c+z*z*C]])
def curl(V,deg=(16,24,18),spread=0.):
    """Finger entspannt beugen, direkt ins Netz gerechnet"""
    J=joints(V); full=weights()[1]; P=V.copy()
    for sd in 'lr':
        h=J[f'hand_{sd}____head']; i1=J[f'index_01_{sd}____head']; p1=J[f'pinky_01_{sd}____head']; fwd=(i1+p1)/2-h; side=i1-p1; nrm=np.cross(side,fwd); nrm/=np.linalg.norm(nrm)
        for fi in ('index','middle','ring','pinky','thumb'):
            js=[J[f'{fi}_0{k}_{sd}____head'] for k in(1,2,3)]; d=J[f'{fi}_03_{sd}____tail']-js[0]
            ax=side/np.linalg.norm(side) if fi!='thumb' else np.cross(np.cross(d,fwd),d)
            if fi=='thumb': ax=np.cross(d,side); 
            sg=-1 if sd=="l" else 1
            A=np.eye(4)
            for k in range(3):
                an=np.radians(deg[k])*(sg if fi!='thumb' else 0)*(1+.12*('index','middle','ring','pinky','thumb').index(fi))
                R=np.eye(4); R[:3,:3]=rot(ax,an); T=np.eye(4); T[:3,3]=js[k]; Ti=np.eye(4); Ti[:3,3]=-js[k]; A=A@T@R@Ti
                for v,w in full[f'{fi}_0{k+1}_{sd}']:
                    q=A[:3,:3]@V[v]+A[:3,3]; P[v]+=(q-V[v])*w
    return P
