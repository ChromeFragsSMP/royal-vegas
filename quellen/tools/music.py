"""Vier eigene Stücke für die Hausband; Noten hier, Klang aus einer frei verwendbaren Instrumentensammlung (MIT-Lizenz)"""
import sys,os,random,subprocess,struct,json; S='/tmp/claude-0/s/761351522081/scratchpad/'; O=S+'music/'; os.makedirs(O,exist_ok=True)
SF='/usr/share/sounds/sf3/MuseScore_General_Lite.sf3'; PPQ=480
N={'C':0,'D':2,'E':4,'F':5,'G':7,'A':9,'B':11}
def p(s):
    """Note wie F#5 oder Bb4"""
    a=N[s[0]]; i=1
    while s[i] in '#b': a+=1 if s[i]=='#' else -1; i+=1
    return a+12*(int(s[i:])+1)
Q={'maj7':[0,4,7,11,14],'maj9':[0,4,7,11,14],'6':[0,4,7,9,14],'7':[0,4,7,10,14],'9':[0,4,7,10,14],'13':[0,4,7,10,14,21],'7b9':[0,4,7,10,13],'7#5':[0,4,8,10,14],'m7':[0,3,7,10,14],'m9':[0,3,7,10,14],'m6':[0,3,7,9,14],'mM7':[0,3,7,11,14],'m7b5':[0,3,6,10,13],'dim7':[0,3,6,9],'7alt':[0,4,8,10,13,15]}
def ch(s):
    r=s[0]+(s[1] if len(s)>1 and s[1] in '#b' else ''); return (p(r+'0')-12)%12,Q[s[len(r):]]
class Song:
    def __init__(s,bpm,bars,swing=0.,seed=1): s.bpm=bpm; s.bars=bars; s.sw=swing; s.ev=[]; s.r=random.Random(seed); s.prog={}
    def inst(s,c,pr,vol=100,pan=64,rev=40,bank=0): s.prog[c]=(pr,vol,pan,rev,bank)
    def t(s,b):
        """Schlag -> Tick, Achtel geswingt"""
        f=b-int(b); w=int(b)
        if s.sw and abs(f-.5)<.02: f=.5+s.sw
        return int((w+f)*PPQ)
    def n(s,c,b,d,k,v,hum=1,art=.92):
        if v<=0: return
        a=max(0,s.t(b)+int(s.r.gauss(0,5)*hum)); e=max(a+30,s.t(b+d)-int((1-art)*d*PPQ)-4); v=max(1,min(127,int(v+s.r.gauss(0,4)*hum))); s.ev+= [(a,1,bytes([0x90|c,k,v])),(e,0,bytes([0x80|c,k,0]))]
    def cc(s,c,b,k,v): s.ev.append((int(b*PPQ),0,bytes([0xB0|c,k,max(0,min(127,int(v)))])))
    def swell(s,c,b,d,a,z):
        for i in range(9): s.cc(c,b+d*i/8,11,a+(z-a)*i/8)
    def write(s,f,reps=2):
        L=s.bars*4*PPQ; ev=[(0,-1,b'\xff\x51\x03'+struct.pack('>I',int(6e7/s.bpm))[1:])]
        for c,(pr,vol,pan,rev,bank) in s.prog.items():
            for k,v in ((0,bank),(7,vol),(10,pan),(91,rev),(11,115)): ev.append((0,-1,bytes([0xB0|c,k,v])))
            ev.append((0,-1,bytes([0xC0|c,pr])))
        for r in range(reps): ev+=[(t+r*L,o,m) for t,o,m in s.ev]
        ev.append(((reps*L)+PPQ*2,9,b'\xff\x2f\x00')); ev.sort(key=lambda x:(x[0],x[1])); d=b''; last=0
        for t,o,m in ev:
            x=t-last; last=t; v=[x&127]; x>>=7
            while x: v.insert(0,(x&127)|128); x>>=7
            d+=bytes(v)+m
        open(f,'wb').write(b'MThd'+struct.pack('>IHHH',6,0,1,PPQ)+b'MTrk'+struct.pack('>I',len(d))+d)
    # ---- Begleitung
    def walk(s,c,chords,lo=28,hi=50,v=92):
        """Gehender Bass: Grundton auf den Wechsel, Akkordtöne, chromatisch zum nächsten Ziel"""
        seq=[]; 
        for b,d,nm in chords: seq.append((b,d,*ch(nm)))
        cur=36
        near=lambda pc,ref:min((k for k in range(lo,hi+1) if k%12==pc%12),key=lambda k:(abs(k-ref),k))
        for i,(b,d,r,q) in enumerate(seq):
            nx=seq[(i+1)%len(seq)][2]; root=near(r,cur if abs(cur-40)<9 else 38); line=[root]
            if d>=2:
                tgt=near(nx,root); path=[(r+x)%12 for x in q[1:4]]
                for j in range(1,int(d)-1): line.append(near(s.r.choice(path),line[-1]+s.r.choice([2,4,5,-3])))
                line.append(max(lo,min(hi+2,tgt+s.r.choice([1,-1,-1,1,2,-2]))))
            for j,k in enumerate(line[:max(1,int(d))]):
                s.n(c,b+j,1,k,v+(6 if j%2 else 0),art=.95)
                if s.r.random()<.09 and j%2: s.n(c,b+j+.5,.4,k,v-28)
            cur=line[-1]
    def voic(s,nm,ref=60):
        r,q=ch(nm); pcs=[(r+x)%12 for x in (q[1],q[3] if len(q)>3 else q[2],q[4]%12 if len(q)>4 else q[0],q[2])]; out=[]
        for pc in pcs: out.append(min((k for k in range(ref-7,ref+12) if k%12==pc),key=lambda k:abs(k-ref-3)))
        return sorted(set(out))
    def soli(s,cs,mel,chat,v=96,n=3,drop=0):
        """Bläsersatz: Melodie oben, darunter Akkordtöne"""
        for b,d,k in mel:
            r,q=chat(b); pcs={(r+x)%12 for x in q}; notes=[k]; j=k-1
            while len(notes)<n and j>k-20:
                if j%12 in pcs and notes[-1]-j>=2: notes.append(j)
                j-=1
            if drop and len(notes)>2: notes[1]-=12
            acc=10 if (b%1) else 0; short=.62 if d<=.5 else .86
            for i,x in enumerate(notes): s.n(cs[i%len(cs)],b,d,x,v+acc-(i*5),art=short)
def bars(txt,start=0):
    out=[]; b=start*4
    for bar in txt.split('|'):
        c=bar.split(); d=4/len(c)
        for x in c: out.append((b,d,x)); b+=d
    return out
def chat_of(chords): return lambda b: ch([c for a,d,c in chords if a<=b+.51][-1])
def M(s0,txt):
    """Melodie: 'Takt:Schlag Note Dauer' je Eintrag, Schläge ab 1"""
    out=[]
    for e in txt.split(','):
        a,n_,d=e.split(); bar,bt=a.split(':'); out.append(((s0+int(bar)-1)*4+float(bt)-1,float(d),p(n_)))
    return out
KICK,SNARE,SIDE,CLOSED,PEDAL,OPEN,CRASH,RIDE,BELL,TOML,TOMM,TOMH,CLAP,SHAKE,TAMB=36,38,37,42,44,46,49,51,53,45,47,50,39,82,54
def swingdrums(s,nb,v=74,brush=False,fills=(),crash=()):
    for b in range(nb):
        t=b*4
        for q,a in ((0,0),(1,8),(1.5,-14),(2,0),(3,8),(3.5,-14)):
            if (q%1)==0 or s.r.random()<.93: s.n(9,t+q,.4,RIDE,v+a)
        for q in (1,3): s.n(9,t+q,.3,PEDAL,v-8)
        for q in range(4): s.n(9,t+q,.3,KICK,v-34)
        if b in fills:
            for i,(q,k) in enumerate(((2,SNARE),(2.5,SNARE),(3,TOMH),(3.33,TOMM),(3.66,TOML))): s.n(9,t+q,.3,k,v+4+i*6)
            s.n(9,t+3.5,.3,KICK,v+10)
        elif s.r.random()<.55: q=s.r.choice([.5,1.5,2.5,3.5]); s.n(9,t+q,.2,SNARE,v-24+s.r.randint(0,14)); 
        if b in crash: s.n(9,t,1.5,CRASH,v+14); s.n(9,t,.4,KICK,v+14)
def comp(s,c,chords,ref=60,v=66,pat=None):
    P=[[(0,1.2),(1.5,.4)],[(.5,.4),(2,1.)],[(1.5,.5),(3.5,.4)],[(0,.4),(2.5,1.)],[(1,.4),(2.5,.5)]]
    by={}; 
    for a,d,x in chords: by.setdefault(int(a//4),[]).append((a%4,d,x))
    for b in sorted(by):
        for q,d in (pat or s.r.choice(P)):
            x=[e for e in by[b] if e[0]<=q+.01][-1][2]
            for k in s.voic(x,ref): s.n(c,b*4+q,d,k,v,art=.8)
# ============ 1 Abendgarderobe: Bigband-Swing ============
def abend():
    s=Song(140,32,.165,3); A='Fmaj7 D7b9|Gm7 C13|Am7 D7|Gm7 C7|Cm7 F7|Bbmaj7 Eb9|Am7 D7|G7 C7'; A2='Fmaj7 D7b9|Gm7 C13|Am7 D7|Gm7 C7|Cm7 F7|Bbmaj7 Eb9|Am7 D7 Gm7 C7|F6 C7#5'; B='Cm7|F7|Bbmaj7|Bb6|Dm7|G7|Gm7|C7#5'
    c=bars(A)+bars(A2,8)+bars(B,16)+bars(A2,24); at=chat_of(c); s.inst(0,32,112,60,28); s.inst(1,0,84,44,34); s.inst(2,26,62,86,30); s.inst(3,56,92,52,46); s.inst(4,65,78,76,46); s.inst(5,57,88,84,46); s.inst(6,66,104,58,54); s.inst(9,32,96,64,30); s.inst(7,61,78,64,50)
    s.walk(0,c); swingdrums(s,32,76,fills=(7,15,23,31),crash=(0,8,16,24)); comp(s,1,c,62,60)
    for a,d,x in c:
        for q in range(int(d)):
            for k in s.voic(x,55)[:3]: s.n(2,a+q,.5,k,50+(10 if (a+q)%2 else 0),art=.5)
    a1='1:1.5 C5 .5,1:2 D5 .5,1:2.5 F5 1,1:4 A5 .5,1:4.5 G5 .5,2:1 F5 .5,2:1.5 D5 1,2:3 C5 .5,2:3.5 D5 1,3:1.5 C5 .5,3:2 D5 .5,3:2.5 E5 1,3:4 C6 .5,3:4.5 A5 .5,4:1 G5 1.5,4:3 F5 .5,4:3.5 E5 1,5:1.5 Eb5 .5,5:2 F5 .5,5:2.5 A5 1,5:4 C6 .5,5:4.5 Bb5 .5,6:1 D5 .5,6:1.5 F5 1,6:3 Db5 .5,6:3.5 F5 1,7:1.5 C5 .5,7:2 E5 .5,7:2.5 G5 1,7:4 F#5 .5,7:4.5 A5 .5'
    s.soli([3,4,3,5],M(0,a1+',8:1 B5 1,8:2.5 G5 .5,8:3 E5 1,8:4.5 C5 .5'),at,96,4); s.soli([3,4,3,5],M(8,a1+',8:1 F5 2'),at,98,4); s.soli([3,4,3,5],M(24,a1+',8:1 F5 1.5,8:3.5 G#5 .5,8:4 C6 1'),at,103,4,1)
    for b,d,k in M(16,'1:1 G5 1.5,1:2.5 F5 .5,1:3 Eb5 1,1:4 D5 .5,1:4.5 C5 .5,2:1 A4 1.5,2:2.5 C5 .5,2:3 Eb5 2,3:1 D5 2.5,3:3.5 F5 .5,3:4 A5 1,4:1 G5 3,4:4.5 E5 .5,5:1 A5 1.5,5:2.5 G5 .5,5:3 F5 1,5:4 E5 .5,5:4.5 D5 .5,6:1 B4 1.5,6:2.5 D5 .5,6:3 F5 2,7:1 Bb5 2,7:3 A5 .5,7:3.5 G5 1.5,8:1 E5 1,8:2 G#5 1,8:3 C6 1.5'): s.n(6,b,d,k-12 if k>84 else k,92,art=.97)
    for bar in (16,18,20,22):                                                  # Einwürfe der Posaunen in der Brücke
        for q in (1.5,3.5): 
            for k in s.voic([x for a,d,x in c if a<=bar*4+q][-1],53)[:3]: s.n(5,bar*4+4+q-4+2 if q<2 else bar*4+q,.45,k,70,art=.6)
    for bar in (7,15,31):
        for q in (2.5,3.5):
            for k in s.voic([x for a,d,x in c if a<=bar*4+q][-1],65): s.n(7,bar*4+q,.4,k,92,art=.55)
    return s
# ============ 2 Samt und Seide: Bossa für die Tische ============
def samt():
    s=Song(128,32,0,5); c=bars('Ebmaj9|Ebmaj9|Cm9|Cm9|Fm9|Bb13|Gm7 C7b9|Fm9 Bb13|Ebmaj9|Ebmaj9|Bbm7|Eb13|Abmaj7|Abm6|Gm7 C7b9|Fm9 Bb13|Abmaj7|Bb13|Gm7|C7b9|Fm9|Db13|Cm9|F13|Fm9|Bb13|Gm7|C7b9|Fm9|Bb7b9|Ebmaj9 C7b9|Fm9 Bb13'); at=chat_of(c)
    s.inst(0,32,104,62,26); s.inst(1,4,78,46,44); s.inst(2,24,92,84,38); s.inst(3,11,96,54,58); s.inst(4,73,82,74,58); s.inst(5,48,46,64,60); s.inst(9,0,84,64,30)
    for b in range(32):
        t=b*4; nm=[x for a,d,x in c if a<=t][-1]; nm2=[x for a,d,x in c if a<=t+2][-1]; r=ch(nm)[0]; r2_=ch(nm2)[0]; k=28+((r-28)%12); k=k if k>=31 else k+12; f=28+((r2_-28)%12); f=f if f>=31 else f+12; f5=f+7 if nm2==nm else f; f5=f5-12 if f5>47 else f5
        s.n(0,t,1.5,k,92); s.n(0,t+1.5,.5,k,70); s.n(0,t+2,1.5,f5,88); s.n(0,t+3.5,.5,f5,68)
        for q in range(8): s.n(9,t+q/2,.2,SHAKE,38+(14 if q%2 else 0)+(6 if q%4==0 else 0)); 
        for q in ((0,1.5,3),(1,2.5))[b%2]: s.n(9,t+q,.2,SIDE,64)
        for q in (0,1.5,2,3.5): s.n(9,t+q,.2,KICK,48)
        for q,d in ((0,.9),(1.5,.4),(2.5,.9)) if b%2==0 else ((.5,.9),(2,.4),(3,.8)):
            x=nm if q<2 else nm2
            for i,kk in enumerate(s.voic(x,58)): s.n(2,t+q+i*.012,d,kk,62+4*i,art=.85)
        for kk in s.voic(nm,63): s.n(5,t,3.9,kk,40,art=1)
    comp(s,1,c,64,50,[(.5,1.2),(2.5,1.2)])
    s1='1:1 Bb5 1.5,1:2.5 G5 .5,1:3 F5 2,2:1.5 G5 .5,2:2 Bb5 1,2:3.5 D6 1,3:1 C6 1.5,3:2.5 Bb5 .5,3:3 G5 2,4:2 Eb5 1,4:3 F5 .5,4:3.5 G5 1,5:1 Ab5 1.5,5:2.5 G5 .5,5:3 C5 2,6:1.5 D5 .5,6:2 F5 1,6:3.5 G5 1,7:1 F5 1.5,7:2.5 D5 .5,7:3 E5 2,8:1.5 Eb5 .5,8:2 Ab5 .5,8:3 G5 .5,8:3.5 F5 1'
    s2='1:1 G5 1.5,1:2.5 F5 .5,1:3 Bb5 2,2:1.5 G5 .5,2:2 Bb5 1,2:3.5 D6 1,3:1 Db6 1.5,3:2.5 Bb5 .5,3:3 Ab5 2,4:1.5 F5 .5,4:2 G5 1,4:3.5 Bb5 1,5:1 C6 2.5,5:3.5 G5 1.5,6:1 B5 1.5,6:2.5 Ab5 .5,6:3 F5 2,7:1 Bb5 1.5,7:2.5 F5 .5,7:3 E5 1,7:4 G5 1,8:1 Ab5 1,8:2.5 G5 .5,8:3 F5 2'
    s3='1:1 C6 3,1:4 G5 1,2:1 Bb5 2.5,2:3.5 C6 1,3:1 D6 3,3:4 Bb5 1,4:1 Db6 2,4:3.5 C6 1,5:1 Ab5 1.5,5:2.5 C6 .5,5:3 Eb6 2,6:1 F6 1.5,6:2.5 Eb6 .5,6:3 Cb6 2,7:1 D6 1.5,7:2.5 Bb5 .5,7:3 G5 2,8:1 A5 1.5,8:2.5 G5 .5,8:3 D5 2'
    s4='1:1 Eb5 1,1:2 Ab5 1,1:3.5 C6 1.5,2:1.5 D6 .5,2:2 C6 1,2:3.5 Ab5 1,3:1 Bb5 1.5,3:2.5 D6 .5,3:3 F6 1.5,4:1 E6 1.5,4:2.5 Db6 .5,4:3 Bb5 2,5:1.5 Ab5 .5,5:2 C6 1,5:3 Eb6 1.5,6:1 D6 1.5,6:2.5 Cb6 .5,6:3 Ab5 2,7:1 G5 2.5,7:3.5 Bb5 1,8:1 Ab5 1,8:2 G5 1,8:3 F5 1.5'
    for st,m,i in ((0,s1,3),(8,s2,3),(16,s3,4),(24,s4,3)):
        for b,d,k in M(st,m): s.n(i,b,d,k-12 if i==4 else k,88 if i==3 else 80,art=1.0)
    return s
# ============ 3 Alles auf Rot: Spannung in Moll ============
def rot():
    s=Song(112,24,.165,7); c=bars('Cm6|Cm6|Cm6|Cm6|Fm6|Fm6|Cm6|Cm6|Ab7|G7#5|Cm6|G7alt|Cm6|Cm6|Cm6|Cm6|Fm6|Fm6|Cm6|Cm6|Ab7|G7#5|Cm6|G7alt'); at=chat_of(c)
    s.inst(0,32,118,62,22); s.inst(1,0,82,46,36); s.inst(2,11,86,84,60); s.inst(3,59,108,56,56); s.inst(4,44,62,64,66); s.inst(5,57,92,80,46); s.inst(6,66,92,52,50); s.inst(9,40,104,64,34); s.inst(8,61,86,64,54)
    rif={0:[36,None,39,41,None,42,41,39],5:[41,None,44,46,None,47,46,44],8:[44,None,43,41,39,None,38,None],7:[43,None,42,43,None,46,44,41]}
    for b in range(24):
        t=b*4; r=ch([x for a,d,x in c if a<=t][-1])[0]; L=rif.get(r,rif[0])
        for i,k in enumerate(L):
            if k: s.n(0,t+i/2,.5,k,96+(8 if i==0 else 0),art=.8)
        for q in (1,3): s.n(9,t+q,.2,CLAP if b%12>7 else SIDE,58); s.n(9,t+q,.2,PEDAL,60)
        for q in (0,1,1.5,2,3,3.5): s.n(9,t+q,.3,RIDE,44+(8 if q%2 else 0))
        s.n(9,t,.3,KICK,60)
        if b>=12: s.n(9,t+2.5,.3,KICK,52)
        for k in s.voic([x for a,d,x in c if a<=t][-1],67): s.n(4,t,3.95,k,46 if b<12 else 56,art=1)
        if b%4==3:
            for i,q in enumerate((2,2.5,3,3.5)): s.n(2,t+q,.5,[72,75,78,79][i],66)
    for st,o in ((0,0),(12,1)):
        for b,d,k in M(st,'1:1.5 G5 .5,1:2 F#5 .5,1:2.5 G5 1.5,2:1.5 Eb5 .5,2:2 C5 1,3:1.5 G5 .5,3:2 F#5 .5,3:2.5 G5 .5,3:3 Bb5 1,3:4 G5 1,4:1 C5 1,5:1.5 C6 .5,5:2 B5 .5,5:2.5 C6 1.5,6:1.5 Ab5 .5,6:2 F5 1,7:1.5 G5 .5,7:2 Eb5 .5,7:2.5 C5 1.5,9:1 Eb6 1,9:2.5 C6 .5,9:3 Ab5 1,9:4 F#5 1,10:1 G5 1.5,10:3 B4 1,11:1.5 C5 .5,11:2 Eb5 .5,11:2.5 F#5 .5,11:3 G5 1.5'): s.n(3,b,d,k-(0 if k<84 else 12),90,art=.9)
        if o:
            for b,d,k in M(st,'1:4 Eb5 .5,2:3 G4 .5,2:3.5 Bb4 .5,2:4 C5 1,4:2.5 G4 .5,4:3 Bb4 .5,4:3.5 C5 1,6:3 C5 .5,6:3.5 Eb5 .5,6:4 F5 1,8:2 G5 .5,8:2.5 F#5 .5,8:3 F5 .5,8:3.5 Eb5 .5,8:4 C5 1'): s.n(6,b,d,k,84)
    for bar in (3,7,9,11,15,19,21,23):
        for q in ((3.5,) if bar%2 else (2,)):
            for k in s.voic([x for a,d,x in c if a<=bar*4+q][-1],60): s.n(8,bar*4+q,.4,k,94,art=.5); 
    s.swell(4,40,8,60,118); s.swell(4,88,8,70,122); s.cc(4,0,11,70); s.cc(4,48,11,80)
    return s
# ============ 4 Regen in der Gasse: langsamer Schlager für traurige Leute ============
def regen():
    s=Song(68,12,.15,9); c=bars('DmM7|Dm6|Gm9|Gm6|Em7b5|A7b9|Dm9|Bbmaj7|Gm9|Em7b5 A7alt|DmM7 Bb13|Em7b5 A7b9'); 
    s.inst(0,32,112,62,34); s.inst(1,4,88,46,56); s.inst(2,66,112,60,74); s.inst(3,48,52,64,80); s.inst(4,59,70,84,76); s.inst(9,40,96,64,40)
    for b in range(12):
        t=b*4; C=[(a-t,d,x) for a,d,x in c if t<=a<t+4]
        for a,d,x in C:
            r=ch(x)[0]; k=28+((r-28)%12); k=k if k>=31 else k+12; s.n(0,t+a,d*.5 if d>2 else 1.4,k,92,art=1); s.n(0,t+a+(2 if d>2 else 1.5),1.8 if d>2 else .5,k+7 if k<41 and d>2 else k,82)
            for i,kk in enumerate(s.voic(x,62)): s.n(1,t+a+i*.03,d-.1,kk,60,art=1); s.n(3,t+a,d-.05,kk+(12 if i==0 else 0),42,art=1)
        for q in (1,3): s.n(9,t+q,.3,SNARE,50); s.n(9,t+q,.2,PEDAL,48)
        for q in (0,1,1.5,2,3,3.5): s.n(9,t+q,.3,RIDE,38)
        s.n(9,t,.3,KICK,44)
    for b,d,k in M(0,'1:1.5 A4 .5,1:2 D5 .5,1:2.5 E5 .5,1:3 F5 1.5,1:4.5 C#5 .5,2:1 E5 2,2:3.5 D5 .5,2:4 B4 1,3:1.5 G4 .5,3:2 Bb4 .5,3:2.5 D5 .5,3:3 A5 1.5,3:4.5 G5 .5,4:1 E5 2.5,4:4 D5 .5,4:4.5 E5 .5,5:1 G5 1.5,5:2.5 F5 .5,5:3 E5 .5,5:3.5 D5 .5,5:4 Bb4 1,6:1 C#5 1.5,6:2.5 E5 .5,6:3 Bb5 1,6:4 A5 1,7:1 F5 3,7:4 E5 .5,7:4.5 C5 .5,8:1 D5 2.5,8:4 F5 1,9:1 A5 1.5,9:2.5 Bb5 .5,9:3 D6 1.5,9:4.5 A5 .5,10:1 G5 1.5,10:2.5 E5 .5,10:3 C#5 1,10:4 F5 1,11:1 E5 1.5,11:3 D5 1.5'): s.n(2,b,d,k-12 if k>=77 else k,90,art=.99)
    for b,d,k in M(0,'2:4 F5 .5,4:3 Bb5 1,8:2.5 A5 .5,8:3 C6 1,12:1 G5 1.5,12:2.5 Bb5 .5,12:3 A5 1.5'): s.n(4,b,d,k,64,art=1)
    return s
# ============ Kurze Einspieler ============
def _band(s):
    s.inst(3,56,110,54,60); s.inst(4,57,104,76,60); s.inst(5,61,96,64,60); s.inst(1,9,84,80,66); s.inst(0,32,112,60,30); s.inst(6,47,112,64,60); s.inst(7,48,74,64,70); s.inst(9,40,100,64,46); s.inst(8,11,92,72,64)
def ch_(s,c,b,d,ns,v,art=.95):
    for x in ns.split(): s.n(c,b,d,p(x),v,.4,art)
def e_win():
    s=Song(150,1); _band(s)
    for i,k in enumerate('C5 F5 A5 C6'.split()): s.n(3,i*.25,.24,p(k),92,.3); s.n(8,i*.25,.8,p(k)+12,70,.3)
    ch_(s,3,1,1.6,'A5 C6 F6',98); ch_(s,4,1,1.6,'F4 A4 D5',86); s.n(0,1,1.4,p('F2'),96); s.n(9,1,1.,CRASH,64); s.n(9,1,.3,KICK,90); return s,2.4
def e_big():
    s=Song(132,3); _band(s)
    for q in (0,.33,.66): ch_(s,3,q,.3,'F4 Bb4 D5',96); s.n(9,q,.2,SNARE,84)
    ch_(s,3,1,1.4,'Bb4 D5 F5 Bb5',106); ch_(s,4,1,1.4,'Bb3 D4 F4',98); s.n(6,1,1,p('Bb2'),108); s.n(9,1,1,CRASH,92)
    for q in (2.5,2.83,3.16): ch_(s,3,q,.3,'Eb5 G5 Bb5',100); s.n(9,q,.2,SNARE,88)
    ch_(s,3,3.5,1.4,'E5 G5 C6',110); ch_(s,4,3.5,1.4,'C4 E4 G4',100); s.n(6,3.5,1,p('C3'),110); s.n(9,3.5,1,CRASH,96)
    for i in range(12): s.n(6,5+i/8,.12,p('F2'),62+i*5)
    for i,k in enumerate('C5 D5 F5 G5 A5 C6 D6 F6'.split()): s.n(1,5+i*.18,.6,p(k),74); s.n(8,5+i*.18,.6,p(k)-12,72)
    ch_(s,3,6.5,3.4,'F5 A5 D6',114,1); ch_(s,4,6.5,3.4,'F3 C4 G4',106,1); ch_(s,7,5,5,'F4 A4 C5 F5 A5',88,1); s.n(0,6.5,3,p('F2'),110); s.n(6,6.5,2,p('F2'),118); s.n(9,6.5,2.5,CRASH,110); s.n(9,6.5,.3,KICK,110); return s,6.6
def e_lose():
    s=Song(104,2); _band(s); s.inst(2,59,112,62,60)
    for i,(k,d) in enumerate((('D5',.7),('C#5',.7),('C5',.7),('B4',2.2))):
        b=i*.75; s.n(2,b,d,p(k),94,.3,1); s.n(4,b,d,p(k)-15,66,.3,1)
        if i==3:
            for j in range(18): s.ev.append((int((b+.35+j*.1)*PPQ),0,bytes([0xE2,0,64+(9 if j%2 else -9)])))
    s.n(0,2.25,1.6,p('G2'),92); s.n(6,2.25,1.6,p('G2'),80); return s,3.2
def e_level():
    s=Song(120,2); _band(s)
    for i,k in enumerate('C5 E5 G5 B5 D6 E6 G6 B6'.split()): s.n(8,i*.125,1.4,p(k)-(12 if p(k)>90 else 0),84,.3); s.n(1,i*.125,1.4,p(k),66,.3)
    ch_(s,7,.0,4.2,'C4 G4 B4 E5',84,1); ch_(s,3,1,2.6,'G4 B4 E5',84,1); ch_(s,4,1,2.6,'C4 E4 D5',74,1); s.n(0,1,2.6,p('C2'),100,1,1); s.n(9,1,2,CRASH,70); return s,3.0
def e_turn():
    s=Song(108,4); _band(s); s.inst(2,44,86,64,70)
    ch_(s,2,0,8,'C4 G4 C5',84,1); [s.n(6,q,.4,p(k),v) for q,k,v in ((0,'C3',112),(.75,'G2',88),(1,'C3',104),(2,'C3',112),(2.75,'G2',88),(3,'C3',104),(4,'Ab2',112),(4.75,'Eb2',88),(5,'Ab2',104),(6,'G2',114),(6.5,'G2',96),(6.75,'G2',104),(7,'G2',112),(7.25,'G2',116),(7.5,'G2',120))]
    for q,d,ns in ((0,.7,'C5 Eb5 G5'),(.75,.24,'C5 Eb5 G5'),(1,1,'D5 F5 Bb5'),(2,1.9,'Eb5 G5 C6'),(4,.7,'Eb5 Ab5 C6'),(4.75,.24,'Eb5 Ab5 C6'),(5,1,'F5 Bb5 D6'),(6,1.9,'D5 G5 B5')): ch_(s,3,q,d,ns,106,.94)
    for q,d,ns in ((0,1.9,'C3 G3 Eb4'),(2,1.9,'C3 G3 Eb4'),(4,1.9,'Ab2 Eb3 C4'),(6,1.9,'G2 D3 B3')): ch_(s,4,q,d,ns,98)
    ch_(s,3,8,3,'E5 G5 C6',114,1); ch_(s,4,8,3,'C3 G3 E4',108,1); ch_(s,7,8,3,'C4 E4 G4 C5 E5',96,1); s.n(6,8,2,p('C3'),122); s.n(9,8,2.4,CRASH,112); s.n(9,0,2,CRASH,90); return s,6.4
def e_troph():
    s=Song(126,2); _band(s)
    for q,ns in ((0,'G5 C6'),(.5,'A5 D6'),(1,'B5 E6'),(1.5,'D6 G6')): ch_(s,1,q,1.2,ns,84,1); ch_(s,8,q,1.2,ns.replace('6','5'),80,1)
    ch_(s,7,0,4,'C4 E4 G4 C5',80,1); ch_(s,3,2,2,'G5 C6 E6',92,1); ch_(s,4,2,2,'C4 G4 E5',84,1); s.n(0,2,2,p('C2'),104); s.n(9,2,2,CRASH,76); return s,2.8
def e_spann():
    s=Song(100,2); s.inst(2,44,112,64,70); s.inst(6,47,112,64,50); s.inst(7,49,70,64,70); ch_(s,2,0,8,'E4 G4 Bb4 C#5',92,1); s.n(7,0,8,p('E5'),70,0,1); s.swell(2,0,8,26,127); s.swell(7,0,8,10,127)
    for i in range(48): s.n(6,i/6,.16,p('A2'),30+int(i*1.7),.5)
    return s,4.8
STINGS=dict(e_win=e_win,e_big=e_big,e_lose=e_lose,e_level=e_level,e_turn=e_turn,e_troph=e_troph,e_spann=e_spann)
def sting(n):
    s,sec=STINGS[n](); s.write(O+n+'.mid',1); subprocess.run(['fluidsynth','-ni','-q','-g','0.6','-r','44100','-o','synth.reverb.room-size=0.7','-o','synth.reverb.level=0.6','-o','synth.chorus.active=no','-F',O+n+'_roh.wav',SF,O+n+'.mid'],check=True,capture_output=True)
    subprocess.run(['ffmpeg','-y','-loglevel','error','-t',str(sec+.6),'-i',O+n+'_roh.wav','-af',f'acompressor=threshold=-18dB:ratio=2:attack=12:release=160:makeup=2,afade=t=out:st={sec-.3}:d=0.9,loudnorm=I=-15:TP=-1.5:LRA=11','-ar','44100',O+n+'.wav'],check=True)
    subprocess.run(['lame','--quiet','-t','--resample','32','-m','j','-b','64','--cbr',O+n+'.wav',O+n+'.mp3'],check=True); os.remove(O+n+'_roh.wav'); print(n,sec,'s',os.path.getsize(O+n+'.mp3')//1024,'KB')
SONGS=dict(abend=abend,samt=samt,rot=rot,regen=regen)
def render(n):
    s=SONGS[n](); s.write(O+n+'.mid'); L=s.bars*4*60/s.bpm
    subprocess.run(['fluidsynth','-ni','-q','-g','0.55','-r','44100','-o','synth.reverb.room-size=0.62','-o','synth.reverb.level=0.55','-o','synth.reverb.damp=0.35','-o','synth.chorus.active=no','-F',O+n+'_roh.wav',SF,O+n+'.mid'],check=True,capture_output=True)
    pre=.15; f='highpass=f=34,equalizer=f=280:t=q:w=1:g=-1.5,equalizer=f=3200:t=q:w=1:g=1.2,acompressor=threshold=-20dB:ratio=2:attack=25:release=220:makeup=2,loudnorm=I=-17:TP=-1.5:LRA=9'
    subprocess.run(['ffmpeg','-y','-loglevel','error','-ss',f'{L-pre:.6f}','-t',f'{L+.5:.6f}','-i',O+n+'_roh.wav','-af',f,'-ar','44100',O+n+'.wav'],check=True)
    subprocess.run(['lame','--quiet','-t','--resample','32','-m','j','-b','72','--cbr',O+n+'.wav',O+n+'.mp3'],check=True); os.remove(O+n+'_roh.wav'); json.dump(dict(len=L,pre=pre),open(O+n+'.json','w')); print(n,round(L,2),'s',os.path.getsize(O+n+'.mp3')//1024,'KB')
if __name__=='__main__': [sting(n) if n in STINGS else render(n) for n in (sys.argv[1:] or SONGS)]
