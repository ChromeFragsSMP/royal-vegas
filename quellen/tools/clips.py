"""Schneidet die Bewegungen zu, schließt Schleifen und packt sie"""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import numpy as np, json, zlib, mocap, chario, mh
from mocap import BONES
PAR=mh.PARENT; FPS=15; ST=8
# name: Datei, von, bis, Art (l=Schleife, e=einmal, g=Gang), Spielraum für die Naht
C={'steh':('77_02',.6,7.4,'l',1.2),'steh2':('40_11',7.5,15.5,'l',2.0),'wart':('40_10',17.5,31.5,'e',0),
 'rede':('19_08',1.2,8.6,'l',.9),'rede2':('19_08',9.8,17.2,'l',.9),'erkl':('14_24',14.8,21.6,'l',1.2),
 'lach':('79_70',.5,5.9,'e',0),'jubel':('79_69',.7,6.3,'e',0),'klatsch':('80_43',1.7,6.5,'l',.8),'trauer':('79_71',.5,8.3,'e',0),
 'trink':('79_38',.3,4.3,'e',0),'tel':('79_36',.9,4.1,'e',0),'wut':('19_10',.3,7.0,'e',0),'wut2':('18_10',.9,3.6,'e',0),'verb':('111_02',.35,3.2,'e',0),'wink':('141_16',.05,1.95,'e',0),
 'geh':('07_01',.2,3.0,'g',0),'schwer':('17_08',4,9,'g',0),'froh':('82_12',.2,2.4,'g',0),'lahm':('82_10',.3,3.3,'g',0),
 'sitz':('14_30',14.3,17.2,'l',.6),'sitz2':('13_04',23.9,27.4,'l',.7),'denk':('14_30',18.0,20.6,'l',.4),'tanz':('60_08',6.4,13.6,'l',1.2)}
def toq(R):
    t=np.trace(R,axis1=-2,axis2=-1); q=np.zeros(R.shape[:-2]+(4,)); K=np.stack([1+R[...,0,0]-R[...,1,1]-R[...,2,2],1-R[...,0,0]+R[...,1,1]-R[...,2,2],1-R[...,0,0]-R[...,1,1]+R[...,2,2],1+t],-1); i=K.argmax(-1); s=np.sqrt(np.maximum(np.take_along_axis(K,i[...,None],-1)[...,0],1e-12))*2
    a=R[...,2,1]-R[...,1,2]; b=R[...,0,2]-R[...,2,0]; c=R[...,1,0]-R[...,0,1]; d=R[...,0,1]+R[...,1,0]; e=R[...,0,2]+R[...,2,0]; f=R[...,1,2]+R[...,2,1]
    for k,v in ((0,[s/4*s,d,e,a]),(1,[d,s/4*s,f,b]),(2,[e,f,s/4*s,c]),(3,[a,b,c,s/4*s])):
        m=i==k; q[m]=(np.stack(v,-1)/s[...,None])[m]
    q/=np.linalg.norm(q,axis=-1,keepdims=True); q[q[...,3]<0]*=-1; return q
def fromq(q):
    x,y,z,w=np.moveaxis(q,-1,0); return np.stack([1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w),2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w),2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)],-1).reshape(q.shape[:-1]+(3,3))
def nl(a,b,t): b=np.where((a*b).sum(-1,keepdims=True)<0,-b,b); q=a*(1-t)+b*t; return q/np.linalg.norm(q,axis=-1,keepdims=True)
c0=chario.load('jean'); J=c0['J']; SOLE=[(16,J[16]*[1,0,1]+[0,0,-.06]),(17,J[17]*[1,0,1]+[0,0,.03]),(20,J[20]*[1,0,1]+[0,0,-.06]),(21,J[21]*[1,0,1]+[0,0,.03]),(17,J[17]*[1,0,1]+[0,0,.10]),(21,J[21]*[1,0,1]+[0,0,.10])]
def feet(G):
    """tiefster Sohlenpunkt bei Hüfte im Ursprung"""
    T=np.zeros((len(G),len(BONES),3))
    for b in range(1,len(BONES)): p=PAR[b]; T[:,b]=T[:,p]+(G[:,p]@(J[b]-J[p]))
    return np.stack([(T[:,b]+G[:,b]@(p-J[b]))for b,p in SOLE],1),T
def make(n):
    f,a,b,kind,sl=C[n]; G,H,dt,_=mocap.retarget(f,J,.05,None,ST); fps=1/dt; A,B=int(a*fps),int(b*fps)
    B=min(B,len(G)-1); W=max(1,int(sl*fps/2)); leg=J[0][1]-.0
    if kind=='g':                                                               # Gang: ganze Schritte suchen, Laufrichtung nach vorn
        D=G[A:B]; L=G[:,:,:,:].reshape(len(G),-1); best=None
        for p in range(int(.7*fps),int(1.7*fps)):
            for s in range(A,B-p):
                e=np.linalg.norm(L[s]-L[s+p])+np.linalg.norm((L[s+1]-L[s])-(L[min(s+p+1,len(L)-1)]-L[s+p]))*2
                if best is None or e<best[0]: best=(e,s,p)
        e,s,p=best; A,B=s,s+p; mv=H[B]-H[A]; y=np.arctan2(mv[0],mv[2]); G,H=mocap.unyaw(G,H,y); speed=np.hypot(mv[0],mv[2])/(p*dt)
    else:
        if kind=='l':
            L=G.reshape(len(G),-1); best=None
            for s in range(max(0,A-W),A+W+1):
                for t in range(max(B-W,s+10),min(B+W,len(G)-2)+1):
                    e=np.linalg.norm(L[s]-L[t])+2*np.linalg.norm((L[s+1]-L[s])-(L[t+1]-L[t]))
                    if best is None or e<best[0]: best=(e,s,t)
            e,A,B=best
        G,H=mocap.unyaw(G[A:B+1],H[A:B+1]); B-=A; A=0; speed=0; 
    Q=toq(np.concatenate([G[A:B+1,:1],np.stack([np.swapaxes(G[A:B+1,PAR[b]],-1,-2)@G[A:B+1,b] for b in range(1,len(BONES))],1)],1)); X=H[A:B+1].copy(); N=len(Q)-1
    if kind!='e':                                                               # Naht: Rest der Schleife weich auf den Anfang führen
        k=min(N//2,int((.6 if kind=='l' else .35)*fps)); w=np.clip((np.arange(N+1)-(N-k))/k,0,1); w=w*w*(3-2*w)
        # Fehler am Ende gleichmäßig verteilen
        err=nl(Q[-1],Q[0],0); 
        for i in range(N-k,N+1):
            t=w[i]; q0=Q[0]; Qe=Q[N]; cor=np.array([mulq(q0[b],inv(Qe[b])) for b in range(len(BONES))]); idq=np.zeros_like(cor); idq[:,3]=1; c=nl(idq,cor,t); Q[i]=np.array([mulq(c[b],Q[i][b]) for b in range(len(BONES))])
        X-=np.linspace(0,1,N+1)[:,None]*(X[-1]-X[0])
        Q=Q[:-1]; X=X[:-1]
    # Bodenkontakt am Vergleichsskelett
    R=np.zeros((len(Q),len(BONES),3,3)); lr=fromq(Q)
    for b in range(len(BONES)): R[:,b]=lr[:,b] if PAR[b]<0 else R[:,PAR[b]]@lr[:,b]
    F,_=feet(R); y=-F[:,:,1].min(1); k=np.ones(3)/3; ys=np.convolve(np.pad(y,1,'wrap' if kind!='e' else 'edge'),k,'valid'); XZ=(X-X.mean(0))[:,[0,2]]*leg
    if kind=='g': XZ[:,1]=0
    if kind=='l' : XZ-=XZ.mean(0)
    out=np.concatenate([np.stack([XZ[:,0],ys-J[0][1],XZ[:,1]],1)/J[0][1],Q[:,:,:3].reshape(len(Q),-1)],1); return out,kind,speed,(best[0] if kind!='e' else 0)
def mulq(a,b): x,y,z,w=a; X,Y,Z,W=b; return np.array([w*X+x*W+y*Z-z*Y,w*Y-x*Z+y*W+z*X,w*Z+x*Y-y*X+z*W,w*W-x*X-y*Y-z*Z])
def inv(a): return a*[-1,-1,-1,1]
def one(n): return n,make(n)
if __name__=='__main__':
    from concurrent.futures import ProcessPoolExecutor
    with ProcessPoolExecutor(4) as ex: R=dict(ex.map(one,C))
    head={}; raw=b''
    for n,(o,k,sp,e) in R.items():
        q=np.round(o*4095).astype(np.int64); d=np.diff(q,axis=0,prepend=np.zeros((1,q.shape[1]),np.int64)); d=np.where(d<0,-2*d-1,2*d).T
        raw+=(d&255).astype(np.uint8).tobytes()+(d>>8).astype(np.uint8).tobytes(); head[n]=[len(q),{'l':1,'e':0,'g':2}[k],round(float(sp),3)]; print(f'{n:8s} {len(q):4d} Bilder {len(q)/FPS:5.1f} s  Naht {e:.2f}  Tempo {sp:.2f} Beinlängen/s  Boden {o[:,1].min():.2f}..{o[:,1].max():.2f}')
    z=zlib.compress(raw,9); open(mh.S+'chars/clips.bin','wb').write(z); json.dump(dict(fps=FPS,clips=head),open(mh.S+'chars/clips.head','w')); np.savez(mh.S+'chars/clips.npz',**{n:r[0] for n,r in R.items()}); print('gepackt',len(z)//1024,'KB')
