"""Liest BVH-Aufnahmen und überträgt sie auf unser Skelett (alle Ruhelagen achsparallel)"""
import numpy as np, sys, os, functools
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from mh import S
BONES=['pelvis','spine_01','spine_02','spine_03','neck_01','head']+[f'{b}_{s}' for s in 'lr' for b in('clavicle','upperarm','lowerarm','hand')]+[f'{b}_{s}' for s in 'lr' for b in('thigh','calf','foot','ball')]
def rotm(ax,a):
    c,s=np.cos(a),np.sin(a); o,z=np.ones_like(a),np.zeros_like(a)
    return np.stack({'X':[o,z,z,z,c,-s,z,s,c],'Y':[c,z,s,z,o,z,-s,z,c],'Z':[c,-s,z,s,c,z,z,z,o]}[ax],-1).reshape(a.shape+(3,3))
@functools.lru_cache(8)
def load(f):
    L=open(S+f'dl/bvh/{f}.bvh').read().split('\n'); nm=[];par=[];off=[];ch=[];st=[];i=0;end=False
    while True:
        t=L[i].split(); i+=1
        if not t: continue
        if t[0] in('ROOT','JOINT'): nm.append(t[1]); par.append(st[-1] if st else -1); off.append(None); ch.append([]); st.append(len(nm)-1)
        elif t[0]=='End': nm.append(nm[st[-1]]+'_end'); par.append(st[-1]); off.append(None); ch.append([]); st.append(len(nm)-1)
        elif t[0]=='OFFSET': off[st[-1]]=[float(x) for x in t[1:]]
        elif t[0]=='CHANNELS': ch[st[-1]]=t[2:]
        elif t[0]=='}': st.pop()
        elif t[0]=='MOTION': break
    n=int(L[i].split()[1]); dt=float(L[i+1].split()[2]); D=np.array([[float(x) for x in l.split()] for l in L[i+2:i+2+n]]); return nm,par,np.array(off),ch,D,dt
def fk(f,a=0,b=None,step=1):
    """globale Drehungen und Orte je Gelenk; Zeitfenster in Sekunden"""
    nm,par,off,ch,D,dt=load(f); a=int(a/dt); b=len(D) if b is None else int(b/dt); D=D[a:b:step]; R={};P={}; c=0
    for i,n in enumerate(nm):
        r=np.broadcast_to(np.eye(3),(len(D),3,3)); t=np.broadcast_to(off[i],(len(D),3)).copy()
        for q in ch[i]:
            v=D[:,c]; c+=1
            if q.endswith('position'): t[:,'XYZ'.index(q[0])]+=v if par[i]<0 else 0
            else: r=r@rotm(q[0],np.radians(v))
        if par[i]<0: R[n],P[n]=r,t
        else: p=nm[par[i]]; R[n]=R[p]@r; P[n]=P[p]+(R[p]@t[...,None])[...,0]
    return nm,par,off,R,P,dt*step
MAP={'pelvis':'Hips','spine_01':'LowerBack','spine_02':'Spine','spine_03':'Spine1','neck_01':'Neck1','head':'Head'}
for s,S_ in(('l','Left'),('r','Right')): MAP.update({f'clavicle_{s}':S_+'Shoulder',f'upperarm_{s}':S_+'Arm',f'lowerarm_{s}':S_+'ForeArm',f'hand_{s}':S_+'Hand',f'thigh_{s}':S_+'UpLeg',f'calf_{s}':S_+'Leg',f'foot_{s}':S_+'Foot',f'ball_{s}':S_+'ToeBase'})
CH={'clavicle':'upperarm','upperarm':'lowerarm','lowerarm':'hand','thigh':'calf','calf':'foot','foot':'ball'}
def between(a,b):
    a=a/np.linalg.norm(a); b=b/np.linalg.norm(b); v=np.cross(a,b); c=a@b; K=np.array([[0,-v[2],v[1]],[v[2],0,-v[0]],[-v[1],v[0],0]]); return np.eye(3)+K+K@K/(1+c)
def retarget(f,J,a=0,b=None,step=10):
    nm,par,off,R,P,dt=fk(f,a,b,step); G=np.zeros((len(R['Hips']),len(BONES),3,3)); I={n:i for i,n in enumerate(BONES)}
    for n in BONES:
        s=MAP[n]; base,_,sd=n.partition('_'); Q=np.eye(3)
        if base in CH and sd in 'lr' and sd:
            d_t=J[I[CH[base]+'_'+sd]]-J[I[n]]; kid=MAP[CH[base]+'_'+sd]; o=off[nm.index(kid)]
            q=par[nm.index(kid)]
            while nm[q]!=s: o=o+off[q]; q=par[q]
            Q=between(d_t,o)
        elif base=='hand':
            o=off[nm.index(MAP[n])]; Q=between(J[I[n]]-J[I['lowerarm_'+sd]],o)
        if base=='foot':                                                        # Fuß: im Stand flach
            y=P[s][:,1]; low=y<np.percentile(y,60)+.05; z=(R[s]@np.array([0,0,1.]))[low]; pt=np.median(np.arcsin(np.clip(z[:,1],-1,1))); Q=rotm('X',np.array(pt))
        if base=='clavicle':                                                    # Vorlage bewegt das Schlüsselbein nicht: Hebung aus der Armhöhe ableiten
            u=MAP['upperarm_'+sd]; v=(np.swapaxes(R[s],1,2)@(P[MAP['lowerarm_'+sd]]-P[u])[...,None])[...,0]; el=np.degrees(np.arcsin(np.clip(v[:,1]/np.linalg.norm(v,axis=1),-1,1))); Q=rotm('Z',np.radians((el+48)*.2)*(1 if sd=='l' else -1))
        G[:,I[n]]=R[s]@Q
    # Schienbeinlänge der Vorlage für den Hüftweg
    leg=abs(off[nm.index('LeftLeg')]).max()+abs(off[nm.index('LeftFoot')]).max(); return G,P['Hips']/leg,dt,{k:v/leg for k,v in P.items()}

def unyaw(G,Hp,yaw=None):
    f=G[:,0]@np.array([0,0,1.]); y=np.arctan2(f[:,0].mean(),f[:,2].mean()) if yaw is None else yaw; Q=rotm('Y',np.array(-y)); return Q@G,(Q@Hp[...,None])[...,0]
