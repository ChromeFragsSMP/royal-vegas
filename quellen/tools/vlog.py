import json,glob,sys; sys.path.insert(0,'.')
from lines import L
A={}
for f in glob.glob('../voice/log*.json'): A.update(json.load(open(f)))
A={k:v for k,v in A.items() if k in L and v[2]==L[k][1]}; print(len(A),'von',len(L),'| gut',sum(v[0]>=.8 for v in A.values()),'| Dauer gesamt',round(sum(v[3] for v in A.values())),'s'); n=int(sys.argv[1]) if len(sys.argv)>1 else 40
for k,v in sorted(A.items(),key=lambda x:x[1][0])[:n]: print(v[0],k,v[3],'|',v[2],'|',v[1])
