"""Sprecher-Manuskript. Eintrag: Kennung -> (Stimme, Text für die Untertitel, Lautschrift falls nötig)
Stimmen: m Croupier, f Croupière, A Ansager amüsiert, N Ansager neutral, S Ansager überrascht, B Bruno, P Polizei"""
Z=['Null','Eins','Zwei','Drei','Vier','Fünf','Sechs','Sieben','Acht','Neun','Zehn','Elf','Zwölf','Dreizehn','Vierzehn','Fünfzehn','Sechzehn','Siebzehn','Achtzehn','Neunzehn','Zwanzig','Einundzwanzig','Zweiundzwanzig','Dreiundzwanzig','Vierundzwanzig','Fünfundzwanzig','Sechsundzwanzig','Siebenundzwanzig','Achtundzwanzig','Neunundzwanzig','Dreißig','Einunddreißig','Zweiunddreißig','Dreiunddreißig','Vierunddreißig','Fünfunddreißig','Sechsunddreißig']
ROT={1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36}
L={}
def add(v,**k):
    for i,t in k.items(): L[i]=(v,)+((t,) if isinstance(t,str) else tuple(t))
# ---- Roulette
add('m',rt_open='Bitte das Spiel zu machen.',rt_open2='Meine Damen und Herren, bitte setzen Sie.',rt_spin='Die Kugel läuft.',rt_nmb='Nichts geht mehr.',rt_plein='Volle Zahl! Fünfunddreißig zu eins.',rt_n0='Die Null! Grün.')
for n in range(1,37): add('m',**{f'rt_n{n}':f'{Z[n]}. {"Rot" if n in ROT else "Schwarz"}.'})
# ---- Blackjack
add('f',bj_open='Ihr Einsatz, bitte.',bj_open2='Willkommen am Tisch. Bitte setzen Sie.',bj_bj=('Blackjack! Herzlichen Glückwunsch!','<blˈɛkdʒɛk>! Herzlichen Glückwunsch!'),bj_bust='Leider überkauft.',bj_ask='Noch eine Karte?',bj_hb='Das Haus hat sich überkauft.',bj_push='Gleichstand. Niemand gewinnt.',bj_win='Sie gewinnen. Glückwunsch.',bj_lose='Das Haus gewinnt.',bj_split='Das Paar wird geteilt.',bj_dbl='Der Einsatz ist verdoppelt.')
for n in range(5,22): add('f',**{f'bj_n{n}':f'Das macht {Z[n].lower()}.'})
for n in range(17,22): add('f',**{f'bj_h{n}':f'Das Haus hat {Z[n].lower()}.'})
# ---- Baccarat
add('m',bac_open='Spieler oder Bank? Bitte setzen Sie.',bac_p='Der Spieler gewinnt.',bac_b='Die Bank gewinnt.',bac_t='Gleichstand.',bac_3='Eine dritte Karte.')
for n in range(10): add('m',**{f'bac_p{n}':f'Spieler {Z[n].lower()}.',f'bac_b{n}':f'Bank {Z[n].lower()}.'})
# ---- Craps
add('m',cr_open='Neue Würfel. Ihre Einsätze, bitte.',cr_roll='Die Würfel rollen.',cr_hit='Punkt getroffen! Die Pass Line zahlt.',cr_out='Sieben! Die Pass Line verliert.',cr_win='Die Pass Line gewinnt sofort.',cr_2='Eine Zwei. Die Schlangenaugen.',cr_3='Eine Drei.',cr_7='Die Sieben!',cr_11='Eine Elf!',cr_12='Eine Zwölf. Zweimal sechs.')
L['cr_hit']=('m','Punkt getroffen! Die Pass Line zahlt.','Punkt getroffen! Die <pˈaːs lˌaɪn> zahlt.'); L['cr_out']=('m','Sieben! Die Pass Line verliert.','Sieben! Die <pˈaːs lˌaɪn> verliert.'); L['cr_win']=('m','Die Pass Line gewinnt sofort.','Die <pˈaːs lˌaɪn> gewinnt sofort.')
for n in (4,5,6,8,9,10): add('m',**{f'cr_{n}':f'Eine {Z[n]}.',f'cr_p{n}':f'Der Punkt ist {Z[n].lower()}.'})
# ---- Poker
add('m',pk_open='Nehmen Sie Platz. Die Blinds sind zehn und zwanzig.',pk_deal='Karten kommen.',pk_flop='Der Flop.',pk_turn=('Der Turn.','Der <tˈœːɾn>.'),pk_river=('Der River.','Der <rˈɪvɜ>.'),pk_show='Die Karten, bitte.',pk_you='Der Pot geht an Sie.',pk_split='Der Pot wird geteilt.')
L['pk_open']=('m','Nehmen Sie Platz. Die Blinds sind zehn und zwanzig.','Nehmen Sie Platz. Die <blˈaɪnts> sind zehn und zwanzig.')
for n in ('Lena','Boris','Mia'):
    k=n[0].lower(); add('m',**{f'pk_{k}c':f'{n} geht mit.',f'pk_{k}k':f'{n} schiebt weiter.',f'pk_{k}r':f'{n} erhöht.',f'pk_{k}f':f'{n} steigt aus.',f'pk_{k}a':(f'{n} ist all-in!',f'{n} ist <ˌɔːl ˈɪn>!'),f'pk_{k}w':f'Der Pot geht an {n}.'})
for i,(a,b) in enumerate([('Höchste Karte.',0),('Ein Paar.',0),('Zwei Paare.',0),('Ein Drilling.',0),('Eine Straße.',0),('Ein Flush.','Ein <flˈaʃ>.'),('Full House!','<fˈʊl hˌaʊs>!'),('Ein Vierling!',0),('Straight Flush!','<ʃtrˈeːt flˈaʃ>!'),('Royal Flush!','<rˈɔjəl flˈaʃ>!')]): add('m',**{f'pk_h{i}':(a,b) if b else a})
# ---- Glücksrad
add('f',wh_open='Drehen Sie am Rad. Es beißt nicht.',wh_spin='Das Rad läuft.',wh_0='Niete. Wie schade.',wh_1='Sie bekommen den Einsatz zurück.',wh_2='Das Doppelte! Sehr gut.',wh_3='Das Dreifache! Wunderbar!',wh_5='Das Fünffache! Sehr schön!',wh_10='Das Zehnfache! Unglaublich!',wh_free='Diese Drehung geht aufs Haus.')
# ---- Ansager
add('N',a_hello='Guten Abend, und willkommen im <rˈɔjəl vˈeːɡas>.',a_hello2='Sieben Spiele, ein Saal voller Optimisten, und mittendrin: Sie.',a_back='Da sind Sie ja wieder. Das Haus hat Sie vermisst. Vor allem Ihr Geld.',a_backd='Willkommen zurück. Das Haus erinnert sich an Sie. Die Buchhaltung auch.',
 a_rt='<ruːlˈɛtə>. Siebenunddreißig Zahlen, und genau eine davon ist Ihre.',a_rt2='Die Kugel hat kein Gedächtnis. Das Haus schon.',a_bj=('Blackjack. Einundzwanzig gewinnt, zweiundzwanzig tut weh.','<blˈɛkdʒɛk>. Einundzwanzig gewinnt, zweiundzwanzig tut weh.'),a_bj2='Eine Regel genügt: nicht zu gierig werden. Es hat noch nie jemand auf sie gehört.',
 a_wh='Das Glücksrad. Alles dreht sich, nur selten zu Ihren Gunsten.',a_pk=("Texas Hold'em. Boris lächelt nie. Das ist kein gutes Zeichen.",'<tˈɛksas hˈoːldəm>. Boris lächelt nie. Das ist kein gutes Zeichen.'),a_pk2='Lena blufft. Oder auch nicht. Genau das ist ihr Beruf.',a_bac=('Baccarat. Das Spiel für Leute, die gern zusehen, wie andere zählen.','<bakaˈrɑː>. Das Spiel für Leute, die gern zusehen, wie andere zählen.'),a_cr=('Craps. Zwei Würfel, sechsunddreißig Möglichkeiten, und die Sieben wartet immer.','<krˈɛps>. Zwei Würfel, sechsunddreißig Möglichkeiten, und die Sieben wartet immer.'),
 a_sl=('Lucky Seven. Ein einarmiger Bandit mit tadellosen Manieren.','<lˈaki sˈɛvən>. Ein einarmiger Bandit mit tadellosen Manieren.'),a_st='Frische Luft. Immerhin kostenlos.',a_st2='Von hier an kann es nur noch aufwärts gehen.',
 a_l1='Kopf hoch. Das Haus bedankt sich.',a_l2='Das war teuer.',a_l3='Knapp daneben ist auch vorbei.',a_l4='Die Statistik lässt grüßen.',a_ls3='Drei Niederlagen in Folge. Andere würden jetzt nach Hause gehen.',a_ls5='Fünf verlorene Runden hintereinander. Das ist beinahe eine Leistung.',
 a_bet1='Das ist viel Geld. Sehr viel Geld.',a_bet2='Alles oder nichts. Mein Beileid, vorsorglich.',a_debt='Sie sind im Minus. Das Haus nennt so etwas Kundenbindung.',a_debt2='Zehntausend Euro Schulden. Der Direktor lässt Ihnen Blumen schicken.',
 a_t0='Willkommen zum <rˈɔjəl vˈeːɡas> Pokerturnier.',a_t1='Die Blinds steigen. Jetzt wird es ernst.',a_t2='Nur noch zwei Spieler. Der Saal hält den Atem an.',a_t3='Damit endet Ihr Turnier. Der Notausgang ist beleuchtet.',a_ch='Ein neues Kapitel beginnt.',a_shop='Eine ausgezeichnete Wahl. Es steht Ihnen beinahe.')
L['a_t1']=('N','Die Blinds steigen. Jetzt wird es ernst.','Die <blˈaɪnts> steigen. Jetzt wird es ernst.')
add('A',a_w1='Na also.',a_w2='Ein Anfang ist gemacht.',a_w3='Das Haus notiert es ungern.',a_w4='Sauber gespielt.',a_ws3='Drei Siege in Folge! Da hat heute jemand einen Lauf.',a_ws5='Fünf Siege hintereinander! Die Direktion wird nervös.',a_rank='Ein Aufstieg! Der Saal applaudiert.',a_tro='Eine neue Trophäe für die Vitrine.',a_even='Schuldenfrei! Ein ungewohntes Gefühl, nicht wahr?')
add('S',a_b1='Das gibt es doch nicht!',a_b2='Großer Gewinn! Der ganze Saal dreht sich um!',a_b3='Meine Damen und Herren, das war meisterhaft!',a_b4='Unfassbar! Davon wird man noch lange erzählen!',a_b5='Und das Haus muss zahlen!',a_x100='Dreimal die Sieben! Das Hundertfache! Ich fasse es nicht!',a_pf='Volle Zahl! Mitten ins Herz des Hauses!',a_rf=('Ein Royal Flush! Das sieht man einmal im Leben!','Ein <rˈɔjəl flˈaʃ>! Das sieht man einmal im Leben!'),a_twin='Turniersieg! Der Pokal gehört Ihnen!')
# ---- Bruno und die Polizei
add('B',b_1='Wir müssen reden.',b_2='Ab jetzt läuft die Uhr.',b_3='Na bitte, geht doch.',b_4='Schade. Sehr schade.',b_5='Da haben Sie Glück gehabt.',b_6='So ein Pech aber auch.',b_7='Das Haus wird ungeduldig.')
add('P',p_1='Polizei! Stehen bleiben!',p_2='Das macht Strafe. Her damit!',p_3='Ich behalte Sie im Auge.',p_4='Haltet den Dieb!')
add('m',s_1='Hier, nehmen Sie.',s_2='Viel Glück im Casino!',s_3='Geh arbeiten!',s_4='Tut mir leid.'); add('f',s_5='Bitte schön, für Sie.',s_6='Ich habe leider nichts dabei.',s_7='Das ist ja unerhört!',s_8='Ich wünsche Ihnen alles Gute!')

for _k in [k for k in L if k.startswith('s_')]: L.pop(_k)
STREET=['Hab nichts dabei, sorry!','Tut mir leid!','Viel Glück, Kumpel!','Nichts für ungut.','Kannst du vergessen.','Lass mich, du Penner!','Verpiss dich, Penner!','Geh arbeiten, du Penner!','Hau ab, Penner!','Du Penner kriegst nichts!','Verschwinde, Penner!','Hier, nimm!','Bitte schön!','Für dich!','Hier, ein bisschen was!','Hier, viel Glück!','Nimm das!','Für dich, viel Glück im Casino!','Hey! Finger weg!','Dieb! Dieb!','Lass das!','Hilfe, ein Dieb!','Hm? Wo ist mein Geld?','Moment mal …','Mein Geldbeutel!']
for _i,_t in enumerate(STREET):
    for _g in 'mf': L[f'x{_g}_{_i}']=(_g,_t,_t.replace(' …','.').replace('sorry','<sˈɔɾi>').replace('Hm?','Moment.'))

IPA={'rˈɔjəl vˈeːɡas':'Royal Vegas','ruːlˈɛtə':'Roulette'}
import re as _re
L={k:(v[0],_re.sub('<([^>]+)>',lambda m:IPA.get(m[1],m[1]),v[1]))+(v[2:] if len(v)>2 else ((v[1],) if '<' in v[1] else ())) for k,v in L.items()}
