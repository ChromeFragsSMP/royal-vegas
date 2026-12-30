import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import numpy as np, chario, mocap, mh
from view import render
from PIL import Image, ImageDraw
from concurrent.futures import ProcessPoolExecutor
P2=mh.PARENT+[5,5]
def row(a):
    f,n,who,t0,t1,yaw=a; c=chario.load(who); G,H,dt=mocap.retarget(f,c['J'],.05,None,12)[:3]; T=len(G); a,b=int((t0 or 0)/dt),int((t1 or T*dt)/dt); ks=np.linspace(a,min(b,T)-1,n).astype(int); G,H=mocap.unyaw(G,H)
    F=c['L'][1]; col=np.array([[225,180,150],[60,40,30],[120,20,40],[235,235,235],[60,60,80],[250,250,250],[180,20,30],[20,20,20],[255,255,255],[80,80,80]])[c['part'][F[:,0]]]*(.4+.6*c['ao'][F].mean(1))[:,None]; W,Hh=112,170; im=Image.new('RGB',(W*n,Hh))
    for i,k in enumerate(ks):
        X,_,_=chario.pose(c,G[k],np.zeros(3),None,P2); X=X-[X[:,0].mean()*0,X[:,1].min(),0]; q=render(X,F,col,size=(W,Hh),yaw=yaw,frame=((-.62,-.03),(.62,1.9))); im.paste(q,(i*W,0)); ImageDraw.Draw(im).text((i*W+3,2),f'{k*dt:.1f}',fill=(255,255,0))
    ImageDraw.Draw(im).text((3,14),f,fill=(0,255,255)); return im
if __name__=='__main__':
    out,who,*fs=sys.argv[1:]
    with ProcessPoolExecutor(4) as ex: R=list(ex.map(row,[(q.split(':')[0],16,who,*( [float(x) for x in q.split(':')[1].split('-')] if ':' in q else (None,None)),-.5) for q in fs]))
    M=Image.new('RGB',(R[0].width,sum(r.height for r in R))); y=0
    for r in R: M.paste(r,(0,y)); y+=r.height
    M.save(mh.S+f's/{out}.png'); print(M.size)
