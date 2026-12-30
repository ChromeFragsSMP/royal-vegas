import sys,os,re,difflib,wave,numpy as np; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from lines import L; import sherpa_onnx as so
S='/tmp/claude-0/s/761351522081/scratchpad/'; W=S+'dl/v/whisper/sherpa-onnx-whisper-base/'
r=so.OfflineRecognizer.from_whisper(encoder=W+'base-encoder.int8.onnx',decoder=W+'base-decoder.int8.onnx',tokens=W+'base-tokens.txt',language='de',task='transcribe',num_threads=1)
Z={}; 
import lines
for i,z in enumerate(lines.Z): Z[str(i)]=z.lower()
norm=lambda t:re.sub(r'[^a-zäöüß ]','',re.sub(r'\d+',lambda m:Z.get(m[0],m[0]),t.lower())).strip()
p,n=int(sys.argv[1]),int(sys.argv[2])
for i,k in enumerate(sorted(L)):
    if i%n!=p: continue
    w=wave.open(S+f'voice/{k}.wav'); x=np.frombuffer(w.readframes(w.getnframes()),np.int16).astype(np.float32)/32768; sr=w.getframerate(); x=np.concatenate([np.zeros(sr//3,np.float32),x,np.zeros(sr//2,np.float32)]); s=r.create_stream(); s.accept_waveform(sr,x); r.decode_stream(s); t=s.result.text; q=difflib.SequenceMatcher(None,norm(L[k][1]).replace(' ',''),norm(t).replace(' ','')).ratio()
    print(f'{q:.2f} {k:10s} {len(x)/sr-.83:4.1f}s | {L[k][1]} | {t}',flush=True)
