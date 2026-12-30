"""Alle Klänge in einen Block: 4 Byte Länge + JSON + MP3-Daten"""
import glob,os,json,struct,base64,sys; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from lines import L; S='/tmp/claude-0/s/761351522081/scratchpad/'
T={}; D=b''; V={}
def put(k,f):
    global D
    b=open(f,'rb').read(); T[k]=[len(D),len(b)]; D+=b
for k in sorted(L): put('v_'+k,S+f'voice/{k}.mp3'); V[k]=[L[k][0],L[k][1]]
for f in sorted(glob.glob(S+'sfx/*.mp3')): put(os.path.basename(f)[:-4],f)
for f in sorted(glob.glob(S+'music/*.mp3')): put('m_'+os.path.basename(f)[:-4],f)
M={n:json.load(open(S+f'music/{n}.json'))['len'] for n in ('abend','samt','rot','regen')}
LP={os.path.basename(f)[:-4]:round(float(open(f).read()),5) for f in glob.glob(S+'sfx/*.len')}
H=json.dumps(dict(T=T,V=V,M=M,L=LP),ensure_ascii=False,separators=(',',':')).encode(); B=struct.pack('<I',len(H))+H+D; open(S+'data/sound.b64','w').write(base64.b64encode(B).decode()); print(len(T),'Klänge',round(len(B)/1e6,2),'MB, Text',round(len(B)*4/3e6,2),'MB')
