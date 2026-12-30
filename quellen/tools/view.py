"""Schnelle Vorschau ohne Browser: einfacher z-Puffer-Rasterizer"""
import numpy as np
from PIL import Image
def render(V,F,col=None,size=(420,760),yaw=0,frame=None,light=(.4,.7,.6)):
    c,s=np.cos(yaw),np.sin(yaw); R=np.array([[c,0,s],[0,1,0],[-s,0,c]]); P=V@R.T
    if F.shape[1]==4: T=np.concatenate([F[:,[0,1,2]],F[:,[0,2,3]]]); tc=None if col is None else (np.concatenate([col,col]) if len(col)==len(F) else col)
    else: T=F; tc=col
    lo,hi=(P[np.unique(T)].min(0),P[np.unique(T)].max(0)) if frame is None else frame
    W,H=size; sc=min(W/(hi[0]-lo[0]),H/(hi[1]-lo[1]))*.94; ox=W/2-(lo[0]+hi[0])/2*sc; oy=H/2+(lo[1]+hi[1])/2*sc
    X=P[:,0]*sc+ox; Y=oy-P[:,1]*sc; Z=P[:,2]; img=np.full((H,W,3),40,float); zb=np.full((H,W),-1e9)
    n=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]); n/=np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-9); L=np.array(light)/np.linalg.norm(light); sh=.25+.75*np.clip(n@L,0,1)
    for i,t in enumerate(T):
        if n[i,2]<=0: continue
        x,y,z=X[t],Y[t],Z[t]; x0,x1=int(max(0,x.min())),int(min(W-1,x.max()+1)); y0,y1=int(max(0,y.min())),int(min(H-1,y.max()+1))
        if x1<x0 or y1<y0: continue
        gx,gy=np.meshgrid(np.arange(x0,x1+1),np.arange(y0,y1+1)); d=(y[1]-y[2])*(x[0]-x[2])+(x[2]-x[1])*(y[0]-y[2])
        if abs(d)<1e-9: continue
        a=((y[1]-y[2])*(gx-x[2])+(x[2]-x[1])*(gy-y[2]))/d; b=((y[2]-y[0])*(gx-x[2])+(x[0]-x[2])*(gy-y[2]))/d; q=(a>=-.01)&(b>=-.01)&(a+b<=1.01); zz=a*z[0]+b*z[1]+(1-a-b)*z[2]
        sub=zb[y0:y1+1,x0:x1+1]; m=q&(zz>sub); sub[m]=zz[m]; img[y0:y1+1,x0:x1+1][m]=(np.array([200,190,180]) if tc is None else tc[i])*sh[i]
    return Image.fromarray(np.clip(img,0,255).astype(np.uint8))
