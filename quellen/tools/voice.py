"""Spricht das Manuskript ein, schneidet Stille weg, gleicht die Lautstärke an und packt kleine MP3-Stücke"""
import sys,os,json,subprocess,numpy as np,re,difflib; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from lines import L; S='/tmp/claude-0/s/761351522081/scratchpad/'; V=S+'dl/v/'; O=S+'voice/'; os.makedirs(O,exist_ok=True)
import onnxruntime as ort
PH={}
def phon(text):
    """Text -> Lautschrift mit Satzzeichen; <...> ist fertige Lautschrift"""
    out=''
    for part in re.findall(r"<[^>]+>|[.,!?;:]|[^<.,!?;:]+",text):
        if part[0]=='<': out+=(' ' if out and out[-1] not in ' ' else '')+part[1:-1]
        elif part in '.,!?;:': out+=part+' '
        elif part.strip():
            if part not in PH: PH[part]=' '.join(subprocess.run(['espeak-ng','-v','de','-q','--ipa',part.strip()],capture_output=True,text=True).stdout.split())
            out+=(' ' if out and out[-1]!=' ' else '')+re.sub(r'\(\w+\)','',PH[part])
    return re.sub(' +',' ',out).strip()
class Tts:
    def __init__(s,d,n):
        p=f'{V}{d}/{n}/'; m=[f for f in os.listdir(p) if f.endswith('.onnx')][0]; s.c=json.load(open(p+m+'.json')); o=ort.SessionOptions(); o.intra_op_num_threads=1; s.s=ort.InferenceSession(p+m,o,providers=['CPUExecutionProvider']); s.multi=len(s.s.get_inputs())>3; s.sr=s.c['audio']['sample_rate']
    def gen(s,text,sid=0,speed=1.0,seed=0):
        M=s.c['phoneme_id_map']; ids=M['^']+M['_']; miss=set()
        for c in phon(text):
            if c in M: ids=ids+M[c]+M['_']
            elif c!='\u200d': miss.add(c)
        ids=ids+M['$']
        if miss: print('ohne Laut:',text,[hex(ord(x)) for x in miss])
        f={'input':np.array([ids],np.int64),'input_lengths':np.array([len(ids)],np.int64),'scales':np.array([.6,1/speed,.75],np.float32)}
        if s.multi: f['sid']=np.array([sid],np.int64)
        return s.s.run(None,f)[0].squeeze()
def tts(d,n): return Tts(d,n)
MODEL={'m':('th-high','vits-piper-de_DE-thorsten-high'),'f':('vits-piper-de_DE-kerstin-low','vits-piper-de_DE-kerstin-low'),'E':('th-emo','vits-piper-de_DE-thorsten_emotional-medium')}
SID=None
def trim(x,sr):
    e=np.convolve(np.abs(x),np.ones(int(sr*.012))/int(sr*.012),'same'); t=max(.012,e.max()*.035); k=np.nonzero(e>t)[0]; return x[max(0,k[0]-int(.03*sr)):min(len(x),k[-1]+int(.11*sr))]
def finish(x,sr,v,f):
    """Klangbearbeitung und Lautstärke; liefert das fertige Signal bei 24 kHz"""
    (x*32000/max(np.abs(x).max(),1e-4)).astype(np.int16).tofile(f+'.pcm')
    flt={'B':'asetrate=%d*0.86,aresample=24000,bass=g=5:f=140'%sr,'P':'asetrate=%d*1.03,aresample=24000'%sr}.get(v,'aresample=24000')+',highpass=f=70,acompressor=threshold=-18dB:ratio=2.6:attack=6:release=120:makeup=2,treble=g=%s:f=5200'%('3.5' if v=='f' else '2')
    y=np.frombuffer(subprocess.run(['ffmpeg','-loglevel','error','-f','s16le','-ar',str(sr),'-ac','1','-i',f+'.pcm','-af',flt,'-ac','1','-ar','24000','-f','s16le','-'],check=True,capture_output=True).stdout,np.int16).astype(np.float32)/32768; os.remove(f+'.pcm')
    fr=int(.05*24000); r=np.sqrt(np.array([np.mean(y[i:i+fr]**2) for i in range(0,max(1,len(y)-fr),fr)])); lv=np.sqrt(np.mean(np.sort(r)[-max(1,len(r)*2//3):]**2)); return np.clip(y*min(.135/lv,.97/np.abs(y).max()),-1,1)
def asr():
    import sherpa_onnx as so,lines; W=V+'whisper/sherpa-onnx-whisper-base/'; r=so.OfflineRecognizer.from_whisper(encoder=W+'base-encoder.int8.onnx',decoder=W+'base-decoder.int8.onnx',tokens=W+'base-tokens.txt',language='de',task='transcribe',num_threads=1); Z={str(i):z.lower() for i,z in enumerate(lines.Z)}; norm=lambda t:re.sub(r'[^a-zäöüß]','',re.sub(r'\d+',lambda m:Z.get(m[0],m[0]),t.lower()))
    def f(y,text):
        s=r.create_stream(); s.accept_waveform(24000,np.concatenate([np.zeros(8000,np.float32),y.astype(np.float32),np.zeros(12000,np.float32)])); r.decode_stream(s); t=s.result.text; return difflib.SequenceMatcher(None,norm(text),norm(t)).ratio(),t
    return f
def main(part,n,only=None):
    import time,wave; t0=time.time(); T={}; sid=json.load(open(V+'th-emo/vits-piper-de_DE-thorsten_emotional-medium/de_DE-thorsten_emotional-medium.onnx.json')).get('speaker_id_map',{}); hear=asr(); lim=float(os.environ.get('SEK','55')); K=int(os.environ.get('K','4'))
    LOG=O+f'log{part}.json'; old=json.load(open(LOG)) if os.path.exists(LOG) else {}
    todo=[k for i,k in enumerate(sorted(L)) if i%n==part and (not only or k in only)]; todo.sort(key=lambda k:old[k][0] if k in old and old[k][2]==L[k][1] else -1)
    for k in todo:
        if time.time()-t0>lim: break
        e=L[k]; have=old.get(k); have=have if have and have[2]==e[1] else None
        if have and have[0]>=.93: continue
        v=e[0]; say=e[2] if len(e)>2 else e[1]; mod='f' if v=='f' else 'm' if v in 'mBP' else 'E'; s={'A':sid['amused'],'N':sid['neutral'],'S':sid['surprised']}.get(v,0); base={'m':1.0,'f':.95,'A':.97,'N':.98,'S':1.0,'B':.92,'P':1.05}[v]; ln=len(re.sub('<|>','',say)); base*=.80 if ln<12 else .88 if ln<20 else .94 if ln<30 else 1
        if mod not in T: T[mod]=tts(*MODEL[mod])
        best=None
        for c in range(K):
            x=trim(T[mod].gen(say,s,base*(1-.05*(c%3))).astype(np.float32),T[mod].sr); y=finish(x,T[mod].sr,v,O+k); q,t=hear(y,e[1])
            if best is None or q>best[0]: best=(q,t,y)
            if q>=.97: break
        if have and have[0]>=best[0]: continue
        q,t,y=best; w=wave.open(O+k+'.wav','w'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(24000); w.writeframes((y*32767).astype(np.int16).tobytes()); w.close(); subprocess.run(['ffmpeg','-y','-loglevel','error','-i',O+k+'.wav','-c:a','libmp3lame','-b:a','32k','-write_xing','0','-id3v2_version','0','-map_metadata','-1',O+k+'.mp3'],check=True); old[k]=[round(q,2),t,e[1],round(len(y)/24000,2)]; json.dump(old,open(LOG,'w'))
if __name__=='__main__': main(int(sys.argv[1]),int(sys.argv[2]),set(sys.argv[3:]))
