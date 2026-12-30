"""Geräusche: Aufnahmen von Kenney (CC0) zuschneiden, Publikum aus vielen Stimmen schichten, Kugel, Münzen, Regen und Sirene berechnen"""
import sys,os,subprocess,json,glob,numpy as np; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
S='/tmp/claude-0/s/761351522081/scratchpad/'; O=S+'sfx/'; SR=32000; R=np.random.default_rng(11)
K=[d for d in glob.glob(S+'dl/kenney/**/*Casino sounds*',recursive=True) if os.path.isdir(d)][0]+'/'; G=[d for d in glob.glob(S+'dl/kenney/**/*RPG sounds*',recursive=True) if os.path.isdir(d)][0]+'/'
def load(f): return np.frombuffer(subprocess.run(['ffmpeg','-loglevel','error','-i',f,'-ac','1','-ar',str(SR),'-f','f32le','-'],check=True,capture_output=True).stdout,np.float32).copy()
def save(n,x,peak=.8,kb=40,rms=None,lp=False):
    x=np.asarray(x,np.float32); x=x-x.mean(); g=peak/np.abs(x).max()
    if lp: open(O+n+'.len','w').write(str(len(x)/SR)); x=np.concatenate([x,x[:int(.14*SR)]])
    if rms: g=min(g,rms/np.sqrt((x**2).mean()))
    x=np.clip(x*g,-1,1); p=subprocess.run(['lame','--quiet','-t','-r','-s',str(SR/1000),'--bitwidth','16','--signed','--little-endian','-m','m','-b',str(kb),'--cbr','-q','2','-',O+n+'.mp3'],input=(x*32767).astype(np.int16).tobytes(),check=True); (x*32767).astype(np.int16).tofile(O+n+'.raw')
def cut(x,th=.012,pre=.003,post=.03,mx=None):
    a=np.abs(x)/np.abs(x).max(); i=np.where(a>th)[0]; x=x[max(0,i[0]-int(pre*SR)):i[-1]+int(post*SR)]; 
    if mx: x=x[:int(mx*SR)]
    f=min(len(x)//3,int(.03*SR)); x[-f:]*=np.linspace(1,0,f); return x
def env(n,a,d): t=np.arange(n)/SR; return np.minimum(1,t/max(a,1e-5))*np.exp(-np.maximum(0,t-a)/d)
def bp(x,lo,hi):
    f=np.fft.rfft(x); q=np.fft.rfftfreq(len(x),1/SR); m=1/(1+(lo/np.maximum(q,1))**4)/(1+(q/hi)**4); return np.fft.irfft(f*np.sqrt(m),len(x))
def add(y,x,at,g=1.):
    i=max(0,int(at*SR))
    if i>=len(y): return
    e=min(len(y),i+len(x)); y[i:e]+=x[:e-i]*g
def room(x,sec=1.1,wet=.25,lo=200,hi=5200,seed=5):
    n=int(sec*SR); r=np.random.default_rng(seed); h=r.normal(size=n)*np.exp(-np.arange(n)/SR/(sec/5)); h=bp(h,lo,hi); h/=np.sqrt((h**2).sum()); m=len(x)+n; w=np.fft.irfft(np.fft.rfft(x,m)*np.fft.rfft(h,m),m); y=np.zeros(m); y[:len(x)]=x; return y*(1-wet)+w*wet
def loop(x,f=.5):
    """Nahtlose Schleife: Anfang mit dem Ende überblenden"""
    n=int(f*SR); a=np.sqrt(np.linspace(0,1,n)); y=x[:-n].copy(); y[:n]=y[:n]*a+x[-n:]*a[::-1]; return y
def ping(f,d,n=6,b=.0,seed=0):
    r=np.random.default_rng(seed); L=int(d*5*SR); t=np.arange(L)/SR; y=np.zeros(L)
    for i,q in enumerate((1,2.76,5.4,8.93,1.51,3.9)[:n]):
        if f*q<SR*.46: y+=np.sin(6.283*f*q*(1+r.normal()*.004)*t+r.random()*6)*np.exp(-t/(d/(1+i*.55)))/(1+i*.7)
    return y*np.minimum(1,t/.0006)
def clap(r):
    n=int(.09*SR); f=np.exp(r.normal(np.log(1250),.32)); x=bp(r.normal(size=n),f*.72,f*1.5)*env(n,.0012,r.uniform(.007,.016)); x+=bp(r.normal(size=n),2600,9000)*env(n,.0006,.004)*.35; return x/np.abs(x).max()
def applaus(sec,ppl,dens,seed,fade=(.35,1.6)):
    r=np.random.default_rng(seed); y=np.zeros(int((sec+.4)*SR)); bank=[clap(r) for _ in range(90)]
    for p in range(ppl):
        rate=r.uniform(3.1,5.2); t=r.uniform(0,.9*fade[0]+.25); g=np.exp(r.normal(-.8,.55)); end=sec-r.exponential(fade[1]*.45); mine=r.integers(0,90,4)
        while t<end: add(y,bank[mine[r.integers(4)]],t,g*r.uniform(.7,1.1)); t+=max(.12,r.normal(1/rate,.018))
    t=np.arange(len(y))/SR; y*=np.minimum(1,.25+t/fade[0])*np.clip((sec+.35-t)/fade[1],0,1)**.8; return room(y,1.3,.34)[:int((sec+.9)*SR)]
VO=None
def voices():
    global VO
    if VO is None:
        from voice import Tts,MODEL; VO={k:Tts(*MODEL[k]) for k in 'mfE'}
    return VO
def rs(x,f): return np.interp(np.arange(0,len(x)-1,f),np.arange(len(x)),x)
def person(text,r,speed=1.,lo=.84,hi=1.14):
    V=voices(); k='mfEE'[r.integers(4)]; T=V[k]; x=T.gen(text,int(r.choice([0,4,6,3,5])) if k=='E' else 0,speed); x=rs(x.astype(np.float64),T.sr/SR*r.uniform(lo,hi)); return x/np.sqrt((x**2).mean()+1e-9)
def crowd(texts,n,sec,seed,spread=.35,speed=.8,wet=.4,clapg=0,ppl=0):
    r=np.random.default_rng(seed); y=np.zeros(int(sec*SR))
    for i in range(n):
        x=person(texts[r.integers(len(texts))],r,speed*r.uniform(.85,1.15)); x=bp(x,140,r.uniform(1800,4200)); add(y,x,abs(r.normal(0,spread)),np.exp(r.normal(-.6,.4)))
    y=room(y,1.4,wet); 
    if clapg: a=applaus(sec-.6,ppl,1,seed+1); a=a/np.sqrt((a**2).mean())*np.sqrt((y[:int(1.2*SR)]**2).mean())*clapg; m=max(len(a),len(y)); y=np.pad(y,(0,m-len(y)))+np.pad(a,(0,m-len(a)))
    y=y[:int(sec*SR)]; f=int(.5*SR); y[-f:]*=np.linspace(1,0,f); return y
def rec():
    for i in range(1,5): save(f'legen{i}',cut(load(K+f'cardPlace{i}.ogg')),.75); save(f'zieh{i}',cut(load(K+f'cardSlide{i*2-1}.ogg')),.7); save(f'stapel{i}',cut(load(K+f'chipsStack{i}.ogg')),.7); save(f'klack{i}',cut(load(K+f'chipsCollide{i}.ogg')),.7)
    for i in range(1,4): save(f'chip{i}',cut(load(K+f'chipLay{i}.ogg')),.75); save(f'spiel{i}',cut(load(K+f'chipsHandle{i}.ogg')),.6); save(f'wurf{i}',cut(load(K+f'diceThrow{i}.ogg')),.8); save(f'schuettel{i}',cut(load(K+f'dieShuffle{i}.ogg'),mx=1.6),.7)
    save('faecher',cut(load(K+'cardFan1.ogg')),.7); save('mischen',cut(load(K+'cardShuffle.ogg')),.7); save('schieb1',cut(load(K+'cardShove1.ogg')),.7); save('schieb2',cut(load(K+'cardShove2.ogg')),.7); save('greif',cut(load(K+'dieGrab1.ogg')),.7)
    for i in range(6): save(f'schritt{i+1}',cut(load(G+f'footstep0{i}.ogg')),.6)
    for a,b in (('tuerauf','doorOpen_1'),('tuerzu','doorClose_1'),('muenz1','handleCoins'),('muenz2','handleCoins2'),('stoff1','cloth1'),('stoff2','cloth3'),('riegel','metalLatch'),('blech','metalPot1'),('hebel','metalClick')): save(a,cut(load(G+b+'.ogg'),mx=1.8),.75)
def synth():
    # Münzregen
    r=np.random.default_rng(3); y=np.zeros(int(3.4*SR)); bank=[ping(r.uniform(1900,4300),r.uniform(.025,.09),5,seed=i) for i in range(40)]
    for t in np.sort(r.beta(1.3,2.0,170)*2.9): add(y,bank[r.integers(40)],t,np.exp(r.normal(-1.2,.6)))
    y+=bp(r.normal(size=len(y)),1800,8000)*.05*np.interp(np.arange(len(y))/SR,[0,.3,1.5,3.2],[0,1,.6,0]); save('regenmuenz',room(y,.7,.22,500,9000),.7,48)
    # Roulettekugel in der Holzrinne: Rollgeräusch mit Umlaufmodulation, als Schleife
    L=int(4.5*SR); t=np.arange(L)/SR; r=np.random.default_rng(8); roll=bp(r.normal(size=L),320,1500)*(1+.35*np.sin(6.283*2.*t))+bp(r.normal(size=L),2200,5200)*.22*(1+.5*np.sin(6.283*2.*t+1)); g=np.zeros(L)
    for q in np.arange(0,4.5,.0125): add(g,bank[5][:260]*.16,q+r.normal()*.001,.3+r.random()*.3)
    save('rollen',loop(roll/roll.std()+g*1.2,.5),.5,40,lp=True)
    # Kugel springt über die Stege
    for i in range(3):
        y=np.zeros(int(.3*SR)); add(y,ping(2300+i*420,.022,4,seed=30+i),0,1); add(y,ping(860+i*70,.03,3,seed=40+i),.0008,.8); add(y,bp(r.normal(size=1200),900,5000)*env(1200,.0005,.006),0,.8); save(f'steg{i+1}',y,.75)
    # Glücksrad-Klöppel, Walzenstopp, Walzenlauf
    y=np.zeros(int(.16*SR)); add(y,bp(r.normal(size=2400),700,3600)*env(2400,.0004,.008),0,1.); add(y,ping(1250,.018,3,seed=51),0,.45); save('kloeppel',y,.75)
    y=np.zeros(int(.4*SR)); n=len(y); tt=np.arange(n)/SR; y+=np.sin(6.283*(95*tt+18*(1-np.exp(-tt*40))/40*6))*np.exp(-tt/.06)*1.1; add(y,bp(r.normal(size=3000),300,2600)*env(3000,.0005,.012),0,1.); add(y,ping(1750,.03,4,seed=52),.004,.25); save('stopp',y,.85)
    L=int(2.4*SR); y=np.zeros(L)
    for q in np.arange(0,2.4,.0375): add(y,bp(r.normal(size=700),900,4200)*env(700,.0004,.004),q+r.normal()*.0008,.5+.2*r.random())
    y+=bp(r.normal(size=L),120,620)*.16; save('walzen',loop(y,.3),.45,32,lp=True)
    # Regen und ferne Stadt, Schleife
    L=int(8.8*SR); y=bp(r.normal(size=L),700,9000)*.5+bp(r.normal(size=L),60,220)*.9
    for q in r.uniform(0,8.7,420): n=int(r.uniform(.003,.012)*SR); add(y,np.sin(6.283*r.uniform(1400,4600)*np.arange(n*3)/SR)*np.exp(-np.arange(n*3)/n),q,np.exp(r.normal(-.6,.7))*1.4)
    for q in (1.4,5.2): c=int(3*SR); add(y,bp(r.normal(size=c),90,700)*np.hanning(c),q,1.3)
    save('regen_',loop(y,.8),.5,40,lp=True)
    # Martinshorn (a-d), zwei Takte als Schleife
    L=int(3.0*SR); t=np.arange(L)/SR; f=np.where((t%1.5)<.75,435.,580.); ph=np.cumsum(f)/SR*6.283; y=sum(np.sin(ph*k)/k**.8 for k in range(1,9)); y*=1-.85*np.exp(-((t%.75)/.012)**2); save('sirene',bp(y,300,3400),.6,40,lp=True)
    # Schnittgeräusche
    n=int(.85*SR); t=np.arange(n)/SR; w=np.zeros(n); src=r.normal(size=n)
    for i in range(12): a=np.exp(-((t-.05-i*.055)/.07)**2); w+=bp(src,250*1.33**i,420*1.33**i)*a*(1-.05*i)
    save('wisch',w*np.sin(np.pi*np.clip(t/.8,0,1))**1.4,.6)
    n=int(2.4*SR); t=np.arange(n)/SR; y=np.sin(6.283*np.cumsum(38+70*np.exp(-t*9))/SR)*np.exp(-t/.55)+bp(r.normal(size=n),50,420)*np.exp(-t/.25)*1.2; save('wumm',room(np.tanh(y*1.6),1.6,.3,60,1800),.85,40)
    n=int(1.0*SR); t=np.arange(n)/SR; h=lambda a,g:np.where(t>a,np.sin(6.283*np.cumsum(46+34*np.exp(-np.maximum(0,t-a)*30))/SR)*np.exp(-np.maximum(0,t-a)/.07)*g*np.minimum(1,np.maximum(0,t-a)/.004),0); save('herz',np.tanh((h(.02,1.)+h(.27,.75))*1.5),.85,32)
    y=np.zeros(int(1.5*SR)); add(y,bp(r.normal(size=2000),600,3000)*env(2000,.0005,.02),0,.7); [add(y,ping(f,.24,5,seed=60+i),.07+i*.003,1.) for i,f in enumerate((2093,2637,3136))]; [add(y,bank[r.integers(40)],.05+q,.3) for q in r.uniform(0,.35,8)]; save('kasse',y,.6,48)
    y=np.zeros(int(1.2*SR)); add(y,ping(2710,.17,6,seed=71),0,1); add(y,ping(3190,.2,6,seed=72),.006,.8); save('glas',y,.55,48)
    n=int(.34*SR); t=np.arange(n)/SR; save('klick',(np.sin(6.283*1700*t)*np.exp(-t/.006)+.5*np.sin(6.283*2550*t)*np.exp(-t/.011))*np.minimum(1,t/.0006),.5)
    save('applaus1',applaus(2.6,10,1,21),.8,48); save('applaus2',applaus(4.6,34,1,22,(.5,2.2)),.8,48)
def walla():
    r=np.random.default_rng(77); L=13.; y=np.zeros(int(L*SR)); from lines import L as T; tx=[v[1] for k,v in T.items() if v[0] in 'fNA' and 25<len(v[1])<70]+['Haben Sie gesehen, wie viel er gesetzt hat?','Ich nehme noch einen Champagner, bitte.','Gestern hatte ich noch so viel Glück.','Kommen Sie oft hierher?','Das ist doch nicht zu glauben.','Wir sollten langsam nach Hause gehen.','Nur noch eine einzige Runde.']; r.shuffle(tx)
    for i in range(30): x=person(tx[i%len(tx)],r,r.uniform(.88,1.12),.8,1.2); x=bp(x,170,r.uniform(900,2300)); add(y,x,r.uniform(0,L-1.5),np.exp(r.normal(-.5,.45)))
    y=room(y,1.8,.62,160,2600)[:int(L*SR)]; add(y,ping(2710,.17,6,seed=71),3.1,1.6); add(y,ping(3090,.16,6,seed=73),8.3,1.2); save('raunen',loop(y,2.),.6,40,lp=True)
def react():
    save('jubel',crowd(['<jaːː>!','Bravo!','<vaʊ>!','<juhˈuː>!','<jaːˈaː>!','Bravo!'],20,3.4,31,.28,.78,.38,.9,26),.8,48)
    save('ohh',crowd(['<oːːː>.','<oːː>.','<aːx nˈaɪn>.','<ʊːː>.'],16,2.2,32,.16,.62,.42),.7,40); save('staun',crowd(['<oːː>!','<vaʊ>!','<aːː>!','<hˈuːː>!'],14,1.9,33,.12,.7,.4),.7,40)
if __name__=='__main__': {'rec':rec,'synth':synth,'walla':walla,'react':react}[sys.argv[1]]()
