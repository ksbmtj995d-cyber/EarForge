from pathlib import Path
from statistics import median
import hashlib,json,math,sys
d=Path(sys.argv[1]) if len(sys.argv)>1 else Path(__file__).resolve().parent
p=json.loads((d/'mesures.json').read_text()); off=p['offline'];cap=p['capture'];stim=p['stimulus'];sample=1/cap['sampleRate'];notes=cap['observation']['notes']
assert len(notes)==len(stim['notes']) and cap['trackReleased']
assert hashlib.sha256((d/'stimulus.wav').read_bytes()).hexdigest()==stim['sha256']
def quant(a,f):a=sorted(a);return a[math.ceil(f*len(a))-1]
rates={}
for o in off:
 tracks=o['notes'];frames=[f for n in tracks for f in n['trace']];signed=[f['cents'] for f in frames if f['cents'] is not None];errors=list(map(abs,signed)); assert not any(n['signal']['clip'] for n in tracks)
 assert o['silence']['peak']==0 and o['silence']['pitchDetector']=='silence'
 rates[o['rate']]={'conditions':len(tracks),'trames':len(frames),'voisées':len(errors),'dans50cents':sum(e<=50 for e in errors),'centsAbsolusMédiane':median(errors),'centsAbsolusP95':quant(errors,.95),'centsAbsolusMax':max(errors),'maximumPCM':max(n['signal']['peak'] for n in tracks),'silenceNumérique':o['silence']['peak'],'faussesDétectionsSurSilenceInitial':int(o['silence']['pitchDetector']!='silence'),'conditionsAvecMoinsDeLaMoitiéDesTramesVoisées':[{'instrument':r['instrument'],'midi':r['pitch'],'niveau':r['level'],'voisées':r['voiced'],'trames':r['frames']}for r in tracks if r['voiced']*2<r['frames']]}
live=[];deltas=[]
for authored,obs in zip(stim['notes'],notes):
 matching=[f for f in cap['frames'] if f['frequency'] and authored['onset']-.4<f['time']<authored['onset']+1.25 and abs(1200*math.log2(f['frequency']/(440*2**((authored['pitch']-69)/12))))<=50]
 assert matching
 delta=matching[0]['time']-authored['onset'];deltas.append(delta)
 live.append(dict(instrument=authored['instrument'],noteMIDI=authored['pitch'],cents=100*(obs['midi']-authored['pitch']),duréeAttendue=.85,duréeSegmentée=obs['duration'],différenceDuréeMs=(obs['duration']-.85)*1000,débutPremièreTrameStable=matching[0]['time'],décalageBrutMs=1000*delta))
assert max(abs(row['cents']) for row in live)<50
captureFirst=cap['timeAfterStart'];quietBefore=[f for f in cap['frames'] if f['time']<stim['notes'][0]['onset']-.2];assert quietBefore and all(not f['frequency'] for f in quietBefore)
timeSteps=[1000*(b['time']-a['time']) for a,b in zip(cap['frames'],cap['frames'][1:])]
out={'schema':'earforge.boucle-audio78.v1','version':p['inventory']['release'],'manifestSha256':p['manifestSha256'],'navigateur':p['browser'],'méthode':'Graphe AudioEngine complet, volume 0,64, gain 0,16 et 0,50, vélocité 0,76, scène sèche, formes déterministes. Dix-sept couples timbre/registre. PCM natif OfflineAudioContext et 17 fenêtres de 4096 échantillons par condition. Conversion PCM16 mono du témoin distinct de quatre notes. Le navigateur ouvre ce WAV comme périphérique MediaDevices et le module de chant public effectue la capture, la FFT, la segmentation et la fermeture du périphérique.','pcmParFréquence':rates,'microphone':{'source':cap['trackLabel'],'réglages':cap['settings'],'fréquenceAnalyser':cap['sampleRate'],'voixDétectées':live,'intervalleMinuteurMs':{'min':min(timeSteps),'médiane':median(timeSteps),'max':max(timeSteps)},'duréeFenêtreFFTms':4096/cap['sampleRate']*1000,'calmeInitialTrames':len(quietBefore),'fauxPositifsCalmeInitial':0,'décalagesBrutsInterHorlogesMs':[1000*x for x in deltas],'dispersionDesÉcartsEntreAttaquesMs':1000*(max(deltas)-min(deltas)),'libérationPiste':cap['trackReleased']},'stimulus':stim['sha256'],'limites':['Le détecteur mesure le son des instruments numériques EarForge. Les résultats ne mesurent pas des chanteurs humains.','Les oscillateurs, enveloppes, analyseur et MediaDevices sont natifs du navigateur. Le microphone reçoit un fichier WAV sans conversion air/micro, bruit ambiant ni haut-parleur physique.','Le lancement du périphérique virtuel et l’horloge du contexte ne partagent pas une origine physique étalonnée. Les décalages bruts et la dispersion entre attaques sont observables. Une latence acoustique absolue ne peut pas en être déduite.','La durée segmentée compte les trames vocalisées et dépend du seuil et de la décroissance du timbre. Le seuil de 50 cents est celui de la comparaison vocale.']}
(d/'synthese.json').write_text(json.dumps(out,ensure_ascii=False,indent=2)+'\n');print(json.dumps({'rates':rates,'mic':live},ensure_ascii=False)[:360])
