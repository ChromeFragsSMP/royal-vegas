"""Liest eine fertige Figur wieder ein (Gegenprobe zum Spiel) und stellt sie in Posen"""
import numpy as np, json, zlib, sys, os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from mh import S
B2=None
def load(n):
    H=json.load(open(S+f'chars/{n}.head')); raw=np.frombuffer(zlib.decompress(open(S+f'chars/{n}.bin','rb').read()),np.uint8); o=0; nv,nh=H['nv'],H['nh']
    def planes(n,k,b):
        nonlocal o; out=np.zeros((n,k),np.int64)
        for c in range(k):
            lo=raw[o:o+n].astype(np.int64); o+=n
            if b==2: lo=lo+(raw[o:o+n].astype(np.int64)<<8); o+=n
            out[:,c]=np.cumsum(lo)%(1<<(8*b))
        return out
    q=planes(nv,3,2).astype(np.uint16).astype(np.int16); oc=planes(nv,2,1).astype(np.uint8).astype(np.int8); uv=planes(nv,2,2)/65535; j=planes(nv,4,1); w=planes(nv,3,1); part=planes(nv,1,1)[:,0]; ao=planes(nv,1,1)[:,0]/255; mo=[planes(nh,3,1).astype(np.uint8).astype(np.int8)/127*s for s in H['m']]
    P=q/32767*H['e']+np.array(H['c']); W=np.concatenate([255-w.sum(1,keepdims=True),w],1)/255; L=[]
    for li,l in enumerate(H['l']):
        c=raw[o:o+l].astype(int)+(raw[o+l:o+2*l].astype(int)<<8); o+=2*l; v=np.zeros(l,int)
        if li==0:
            hw=[0,nh]
            for k,x in enumerate(c): g=x&1; v[k]=hw[g]-(x>>1); hw[g]+=v[k]==hw[g]
        else: d=np.where(c&1,-(c+1)//2,c//2); v=np.cumsum(d)
        L.append(v.reshape(-1,3))
    assert o==len(raw),(o,len(raw)); return dict(P=P,UV=uv,jw=(j,W),part=part,ao=ao,mo=mo,L=L,J=np.array(H['J']).reshape(-1,3),H=H)
def pose(c,G,root,bones,parent):
    """G: globale Drehungen je Knochen (Ruhelage = Einheit)"""
    J=c['J']; T=np.zeros((len(J),3)); R=np.zeros((len(J),3,3))
    for b in range(len(J)):
        p=parent[b]; R[b]=G[b] if b<len(G) else R[p]; T[b]=root if p<0 else T[p]+R[p]@(J[b]-J[p])
    j,w=c['jw']; X=np.zeros_like(c['P'])
    for k in range(4): X+=w[:,k:k+1]*(np.einsum('nij,nj->ni',R[j[:,k]],c['P']-J[j[:,k]])+T[j[:,k]])
    return X,T,R
