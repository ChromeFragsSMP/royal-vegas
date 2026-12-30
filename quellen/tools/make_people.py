import sys,os,json,zlib,subprocess,time; sys.path.insert(0,os.path.dirname(__file__))
import numpy as np, build, people
from PIL import Image
from build import SKIN,HAIR,TOP,SLEEVE,PANTS,SHIRT,TIE,SHOE,EYE,HAT,B2,P2,OUT,EXPR
def one(name,size=1024):
    t=time.time(); c=build.build(name,people.P[name],size); P,T,N,UV,W,PT,ao=[c[k] for k in('P','T','N','UV','W','part','ao')]
    if any(o.get('k') in('suit','jacket') for o in people.P[name]['wear']):                 # Hose unter der Jacke schmaler: drückt sonst beim Beugen durch den Saum
        tv=np.unique(T[PT[T[:,0]]==TOP]); pv=np.unique(T[PT[T[:,0]]==PANTS]); hem=np.percentile(P[tv,1],1.5); st=lambda a,b,x:(lambda k:k*k*(3-2*k))(np.clip((x-a)/(b-a),0,1))
        zc=np.median(P[pv,2]); q=st(hem-.005,hem+.05,P[pv,1])*(.010+.018*st(.03,-.05,P[pv,2]-zc)); P=P.copy(); P[pv]-=N[pv]*q[:,None]; print(name,'Saum bei',round(float(hem),2),'Hosenpunkte schmaler',int((q>.002).sum()))
    hb=[B2.index('head'),B2.index('neck_01')]; hd=W[:,B2.index('hand_l')]+W[:,B2.index('hand_r')]; hw=W[:,hb].sum(1); tp=PT[T[:,0]]; th=hw[T].mean(1)>.5; tf=hd[T].mean(1)>.5; G=[]
    def g(nm,m,t,e=None): 
        if m.any(): G.append(dict(name=nm,n=int(m.sum()*3),t=[int(min(x,m.sum())) for x in t],e=e or [.06,.2,.8],i=T[m]))
    sk=tp==SKIN; cl=np.isin(tp,[TOP,SLEEVE,PANTS]); fem=people.P[name].get('gender',1)<.5
    g('kopf',sk&th,(3600,850,230)); g('hand',sk&tf,(1300,300,60)); g('haut',sk&~th&~tf,(900,300,90)); g('stoff',cl,(3000,1100,420)); g('kragen',np.isin(tp,[SHIRT,TIE]),(420,130,36)); g('haar',(tp==HAIR),(1500,620,260)); g('schuh',tp==SHOE,(320,110,36)); g('auge',tp==EYE,(420,120,0)); g('hut',tp==HAT,(420,160,70))
    G.sort(key=lambda x:['kopf','auge','haar','kragen','hut','hand','haut','stoff','schuh'].index(x['name']))
    f=OUT+name; A=np.concatenate([N,UV,ao[:,None]],1).astype(np.float32); open(f+'.raw','wb').write(P.astype(np.float32).tobytes()+A.tobytes()+b''.join(x['i'].astype(np.uint32).tobytes() for x in G))
    json.dump(dict(name=name,nv=len(P),groups=[{k:v for k,v in x.items() if k!='i'} for x in G]),open(f+'.json','w'))
    print(subprocess.run(['node',os.path.dirname(os.path.abspath(__file__))+'/lod.mjs',f],capture_output=True,text=True).stdout.strip() or 'LOD-Fehler')
    L=[np.array(l,int) for l in json.load(open(f+'.lod'))]
    # nur benutzte Punkte; zuerst die mit Mimik
    used=np.unique(np.concatenate(L)); mm=np.max([np.linalg.norm(c['morph'][e],axis=1) for e in EXPR],0); order=[]; seen=np.zeros(len(P),bool)
    fst=np.concatenate(L); _,ix=np.unique(fst,return_index=True); fo=fst[np.sort(ix)]; k=mm[fo]>2e-4; order=np.concatenate([fo[k],fo[~k]]); nh=int(k.sum()); new=np.full(len(P),-1); new[order]=np.arange(len(order)); L=[new[l] for l in L]
    P,N,UV,W,PT,ao=[a[order] for a in(P,N,UV,W,PT,ao)]; nv=len(P); cen=(P.max(0)+P.min(0))/2; ext=(P.max(0)-P.min(0)).max()/2
    q16=np.round((P-cen)/ext*32767).astype(np.int16)
    n=N/np.maximum(np.abs(N).sum(1,keepdims=True),1e-9); ox,oy=n[:,0].copy(),n[:,1].copy(); m=n[:,2]<0; ox[m]=(1-np.abs(n[m,1]))*np.where(n[m,0]>=0,1,-1); oy[m]=(1-np.abs(n[m,0]))*np.where(n[m,1]>=0,1,-1); oc=np.round(np.stack([ox,oy],1)*127).astype(np.int8)
    uv=np.round(np.clip(UV,0,1)*65535).astype(np.uint16); j=np.argsort(-W,1)[:,:4]; w=np.take_along_axis(W,j,1); w/=w.sum(1,keepdims=True); w8=np.floor(w*255+.5).astype(int); w8[:,0]+=255-w8.sum(1); j[w8==0]=0
    mo=[]; ms=[]
    for e in EXPR: d=c['morph'][e][order[:nh]]; s=max(np.abs(d).max(),1e-6); ms.append(round(float(s),5)); mo.append(np.round(d/s*127).astype(np.int8))
    def planes(a):                                                              # Differenzen zum Vorgänger, Bytes getrennt: packt viel besser
        a=np.asarray(a); d=np.diff(a.astype(np.int64),axis=0,prepend=np.zeros((1,)+a.shape[1:],np.int64)); b=a.dtype.itemsize; d=(d%(1<<(8*b))).astype({1:np.uint8,2:np.uint16}[b]); d=d.reshape(len(d),-1).T
        return b''.join((r&255).astype(np.uint8).tobytes()+((r>>8).astype(np.uint8).tobytes() if b==2 else b'') for r in d)
    raw=planes(q16)+planes(oc)+planes(uv)+planes(j.astype(np.uint8))+planes(w8[:,1:].astype(np.uint8))+planes(PT.astype(np.uint8)[:,None])+planes(np.round(ao*255).astype(np.uint8)[:,None])+b''.join(planes(x) for x in mo)
    for li,l in enumerate(L):
        if li==0:                                                               # Höchststand-Kodierung mit zwei Zählern: neue Punkte ergeben 0
            hw=[0,nh]; cd=np.zeros(len(l),np.uint16)
            for q,v in enumerate(l):
                g_=int(v>=nh); cd[q]=(hw[g_]-v)*2+g_ if v<=hw[g_] else 65535
                assert v<=hw[g_]
                if v==hw[g_]: hw[g_]+=1
            a=cd
        else: a=l
        b=np.asarray(a).astype(np.int64)
        if li: d=np.diff(b,prepend=0); b=np.where(d<0,-2*d-1,2*d)
        raw+=(b&255).astype(np.uint8).tobytes()+(b>>8).astype(np.uint8).tobytes()
    z=zlib.compress(raw,9); im=Image.fromarray((np.clip(c['atlas'],0,1)*255).astype(np.uint8)); im.save(f+'.webp',quality=78,method=6,exact=True); im.save(f+'.png'); tx=open(f+'.webp','rb').read()
    open(f+'.bin','wb').write(z); json.dump(dict(n=name,nv=nv,nh=nh,l=[len(l) for l in L],c=[round(float(x),4) for x in cen],e=round(float(ext),5),J=[round(float(x),4) for x in c['J'].ravel()],m=ms,top=round(float(c['top']),3)),open(f+'.head','w'))
    print(f"{name}: Punkte {nv}, Mimik {nh}, Netz {len(z)//1024} KB, Bild {len(tx)//1024} KB, Höhe {c['top']:.2f}, {time.time()-t:.1f} s",flush=True)
if __name__=='__main__':
    for n in sys.argv[1:]: one(n)
