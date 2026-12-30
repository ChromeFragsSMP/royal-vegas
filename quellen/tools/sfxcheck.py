import numpy as np,glob,os,subprocess
from PIL import Image,ImageDraw
S='/tmp/claude-0/s/761351522081/scratchpad/'; fs=[S+f'sfx/{n}.mp3' for n in 'applaus1 applaus2 jubel ohh staun raunen regenmuenz rollen walzen regen_ sirene wisch wumm herz kasse stopp'.split()]+[S+f'music/{n}.mp3' for n in 'e_win e_big e_lose e_level e_turn e_troph e_spann'.split()]
W,H=460,150; C=4; im=Image.new('RGB',(W*C,(H+14)*((len(fs)+C-1)//C)),(0,0,0)); d=ImageDraw.Draw(im)
for i,f in enumerate(fs):
    x=np.frombuffer(subprocess.run(['ffmpeg','-loglevel','error','-i',f,'-ac','1','-ar','24000','-f','f32le','-'],capture_output=True).stdout,np.float32); F=1024; h=max(1,(len(x)-F)//W); X=np.lib.stride_tricks.sliding_window_view(x,F)[::h][:W]*np.hanning(F); P=20*np.log10(np.abs(np.fft.rfft(X))[:,:H*3]+1e-4); P=P.reshape(len(P),H,3).max(2); a=np.clip((P+35)/75,0,1); x0,y0=(i%C)*W,(i//C)*(H+14); im.paste(Image.fromarray((a.T[::-1]*255).astype(np.uint8)),(x0,y0+14)); d.text((x0+4,y0+1),f'{os.path.basename(f)} {len(x)/24000:.1f}s Sp {np.abs(x).max():.2f} rms {np.sqrt((x**2).mean()):.3f}',fill=(255,220,120))
im.save(S+'s/sfx.png')
