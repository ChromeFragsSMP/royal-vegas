"""Alle Figuren und Bewegungen in einen Datenblock"""
import json,os,base64,sys; S='/tmp/claude-0/s/761351522081/scratchpad/'
names=sys.argv[1:] or [f[:-5] for f in sorted(os.listdir(S+'chars')) if f.endswith('.head') and f!='clips.head']
data=b''; P=[]
def add(b):
    global data; o=len(data); data+=b; return [o,len(b)]
for n in names:
    h=json.load(open(S+f'chars/{n}.head')); h['b']=add(open(S+f'chars/{n}.bin','rb').read()); h['t']=add(open(S+f'chars/{n}.webp','rb').read()); P.append(h)
c=json.load(open(S+'chars/clips.head')); c['b']=add(open(S+'chars/clips.bin','rb').read())
j=json.dumps(dict(p=P,c=c),separators=(',',':')).encode(); out=len(j).to_bytes(4,'little')+j+data; os.makedirs(S+'data',exist_ok=True); open(S+'data/people.b64','wb').write(base64.b64encode(out)); print(len(names),'Figuren',len(out)//1024,'KB, als Text',os.path.getsize(S+'data/people.b64')//1024,'KB')
