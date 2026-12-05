"""Exercise the public EarForge build with X11 keyboard input and the Orca speech backend."""
import array,hashlib,http.server,json,os,re,shutil,socket,subprocess,threading,time
from functools import partial
from pathlib import Path
import utterances
run=Path(os.environ['ORCA_WORK'])
site=Path(os.environ['EARFORGE_SITE']).resolve()
port=int(os.environ['ORCA_MAR'])
manifest=hashlib.sha256((site/'INTEGRITE.json').read_bytes()).hexdigest()
profile=run/'fire-profile';profile.mkdir(exist_ok=True)
langpack=os.environ.get('EARFORGE_FIREFOX_FR')
if langpack:
 extensions=profile/'extensions';extensions.mkdir(exist_ok=True);shutil.copy2(langpack,extensions/Path(langpack).name)
prefs={'extensions.autoDisableScopes':0,'extensions.enabledScopes':15,'browser.shell.checkDefaultBrowser':False,'browser.aboutwelcome.enabled':False,'browser.startup.homepage_override.mstone':'ignore','app.normandy.enabled':False,'app.update.enabled':False,'datareporting.policy.dataSubmissionEnabled':False,'browser.cache.disk.enable':False,'accessibility.force_disabled':-1,'intl.locale.requested':'fr','marionette.port':port,'remote.active-protocols':1,'network.proxy.type':1,'network.proxy.http':'127.0.0.1','network.proxy.http_port':9,'network.proxy.ssl':'127.0.0.1','network.proxy.ssl_port':9,'network.proxy.no_proxies_on':'localhost,127.0.0.1','network.dns.disablePrefetch':True,'network.captive-portal-service.enabled':False,'media.autoplay.default':0}
(profile/'user.js').write_text(''.join(f'user_pref({json.dumps(k)},{json.dumps(v)});\n' for k,v in prefs.items()))
ff=Path(os.environ.get('EARFORGE_FIREFOX_DIR',Path(os.environ['SRPREFIX'])/'lib/firefox-esr'))
env=dict(os.environ,MOZ_CRASHREPORTER_DISABLE='1',MOZ_ENABLE_WAYLAND='0',MOZ_NO_REMOTE='1',MOZ_DBUS_REMOTE='0',LD_LIBRARY_PATH=str(ff)+':'+os.environ['LD_LIBRARY_PATH'])
class Server(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*_):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),partial(Server,directory=site))
threading.Thread(target=server.serve_forever,daemon=True).start()
origin='http://127.0.0.1:'+str(server.server_port)
if os.environ.get('EARFORGE_FIREFOX_DIR'):
 # A first startup registers the distribution language pack for the next window.
 with (run/'log/locale-init.log').open('w') as locale_log:
  subprocess.run([str(ff/'firefox-esr'),'--headless','-no-remote','--profile',str(profile),'--screenshot',str(run/'locale-init.png'),'about:blank'],env=env,stdout=locale_log,stderr=locale_log,timeout=25,check=True)
proc=subprocess.Popen([str(ff/'firefox-esr'),'-no-remote','-new-instance','--marionette','--profile',str(profile),origin],env=env,stdout=(run/'log/firefox.log').open('w'),stderr=subprocess.STDOUT)
def wait(test,timeout=12):
 end=time.monotonic()+timeout
 while time.monotonic()<end:
  value=test()
  if value:return value
  time.sleep(.1)
 raise RuntimeError('Time limit: '+repr(test))
def connect():
 if proc.poll() is not None:raise RuntimeError('Firefox exited')
 try:return socket.create_connection(('127.0.0.1',port),timeout=1)
 except OSError:return None
def key(k):
 subprocess.run(['xdotool','key','--clearmodifiers',k],check=True)
 time.sleep(.3)
rows=[]
try:
 sock=wait(connect,25);sock.settimeout(40)
 def recv():
  data=b''
  while not data.endswith(b':'):
   octet=sock.recv(1)
   if not octet:raise RuntimeError('Firefox closed')
   data+=octet
  size=int(data[:-1]);data=b''
  while len(data)<size:data+=sock.recv(size-len(data))
  return json.loads(data)
 recv();seq=0
 def cmd(name,params):
  global seq
  seq+=1;msg=json.dumps([0,seq,name,params]).encode();sock.sendall(str(len(msg)).encode()+b':'+msg);result=recv()
  if result[2]:raise RuntimeError(result[2])
  return result[3]
 cmd('WebDriver:NewSession',{})
 def js(code):return cmd('WebDriver:ExecuteScript',{'args':[],'script':code,'newSandbox':True,'sandbox':None,'line':0,'filename':'focus-observer.js'})['value']
 def active():return js('return document.activeElement?.id||(document.activeElement?.tagName==="BUTTON"?"BUTTON:"+document.activeElement.textContent.trim():document.activeElement?.tagName);')
 def tab_to(ident,reverse=False):
  pressed=[];step='Shift+Tab' if reverse else 'Tab'
  for _ in range(32):
   if active()==ident:return pressed
   key(step);pressed.append(step)
  raise RuntimeError('Keyboard did not reach '+ident+', actual '+str(active()))
 def words(position):
  with (run/'log/orca-debug.log').open('rb') as f:f.seek(position);return utterances.lines(f.read().decode(errors='replace'))
 wait(lambda:js('return !!document.querySelector("#start")'),45)
 wins=subprocess.run(['xdotool','search','--onlyvisible','--class','firefox'],capture_output=True,text=True).stdout.splitlines()
 if wins:subprocess.run(['xdotool','windowactivate','--sync',wins[-1]],timeout=5)
 checks=[
 ('accueil',[],'start','Séance du jour'),('plus',['plus'],'plus-score','Partition accessible'),('reglages',['settings'],'duration','Temps maximal souhaité'),
 ('progression',['progress'],'back','Retour'),('vocal',['plus','plus-vocal'],'vocal-start','entraînement'),('dictee',['plus','plus-dictation'],'rd-start','Démarrer'),
 ('guide',['plus','plus-guide'],'back','Retour'),('laboratoire',['plus','plus-labs'],'free-recall-lab','Rappel libre'),
 ('partition',['plus','plus-score','score-open-complete'],'score-unit-guided','Dicter puis jouer'),('saisie',['plus','plus-labs','free-recall-lab','lab-start'],'free-recall-input','Votre réponse')]
 log=run/'log/orca-debug.log';pcm=run/'speech.pcm'
 def pathTo(id):
  selector='#'+id;sel=json.dumps(selector)
  wait(lambda:js('return !!document.querySelector('+sel+')'),20)
  opened=js('const n=document.querySelector('+sel+'),d=n.closest("details:not([open])");if(!d)return true;d.querySelector("summary").focus();return false')
  if not opened:key('Return')
  wait(lambda:js('return document.querySelector('+sel+').getClientRects().length'),12)
  js('document.querySelector('+sel+').focus()')
 def snapshot(label,action):
  start=log.stat().st_size
  action();time.sleep(.45)
  obs={'label':label,'history':words(start),'focus':active()}
  row['observations'].append(obs)
  return obs
 def save():
  o={'status':'MESURÉ','reader':'Orca','readerVersion':subprocess.check_output(['/usr/bin/python3',str(Path(__file__).with_name('start.py')),'--version'],text=True).strip(),'browserName':'Firefox ESR Debian','browserVersion':os.environ['FIREFOX_VER'],'manifestSha256':manifest,'rows':rows}
  (run/'result.json').write_text(json.dumps(o,ensure_ascii=False,indent=2))
 for name,steps,id,word in checks:
  row={'name':name,'steps':steps,'word':word,'observations':[]};rows.append(row)
  try:
   cmd('WebDriver:Navigate',{'url':origin+'/?controle='+name})
   wait(lambda:js('return !!document.querySelector("#start")'),35)
   if name=='accueil':
    row['initialFocus']=active();snapshot('premier Tab',lambda:key('Tab'));row['firstTab']={'id':active()}
   for step in steps:
    pathTo(step);snapshot('activer '+step,lambda:key('Return'))
   pathTo(id)
   if name=='saisie':
    if js("return document.getElementById('free-recall-input').disabled"):
     pathTo('lab-listen');snapshot('écouter la question',lambda:key('Return'))
    wait(lambda:js("return !!document.querySelector('#free-recall-input:enabled')"),40)
   row['title']=js('return document.querySelector("h1").textContent')
   snapshot('début du document',lambda:key('ctrl+Home'))
   for i in range(13):snapshot('ligne suivante '+str(i+1),lambda:key('Down'))
   pos=pcm.stat().st_size if pcm.exists() else 0
   def focus_with_keys():
    pathTo(id);key('Shift+Tab');key('Tab')
    if active()!=id:tab_to(id)
    time.sleep(.9)
   check=snapshot('nom du contrôle au focus',focus_with_keys)
   row['positive']=active()==id and utterances.matches(word,check['history'])
   if not row['positive']:
    check=snapshot('répétition par retour au focus',lambda:(key('Shift+Tab'),key('Tab'),time.sleep(1.3)))
    row['positive']=active()==id and utterances.matches(word,check['history'])
   time.sleep(.5)
   with pcm.open('rb') as f:f.seek(pos);data=f.read()
   import wave
   file=run/('parole-'+name+'.wav');samples=array.array('h');samples.frombytes(data[:len(data)//2*2])
   with wave.open(str(file),'wb') as wav:wav.setparams((1,2,22050,0,'NONE','not compressed'));wav.writeframes(data)
   row['pcmFocus']={'available':True,'wav':file.name,'rate':22050,'frames':len(samples),'auDessusDe32':sum(abs(v)>32 for v in samples),'sha256':hashlib.sha256(file.read_bytes()).hexdigest()}
   if name=='saisie':
    pathTo(id);snapshot('saisie par touches',lambda:(key('d'),key('o')));row['typed']=js("return document.getElementById('free-recall-input').value");assert row['typed']=='do'
   if name=='partition':
    pathTo('score-next');snapshot('mesure suivante',lambda:key('Return'));row['selectedMeasure']=js('return document.querySelector("#score-measure-select").value')
    pathTo('score-transcript');snapshot('lecture de la dictée visible',lambda:key('KP_Up'))
    for i in range(4):snapshot('lecture suivante de la mesure '+str(i+1),lambda:key('Down'))
   row['status']='MESURÉ'
  except Exception as error:row['status']='INCOMPLET';row['error']=str(error)
  save()
 assert sum(r.get('positive',False) for r in rows)>=7
finally:
 (run/'partial.json').write_text(json.dumps({'manifestSha256':manifest,'rows':rows},ensure_ascii=False,indent=2))
 proc.terminate()
 try:proc.wait(4)
 except subprocess.TimeoutExpired:proc.kill()
 server.shutdown()
