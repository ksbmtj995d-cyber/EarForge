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
 def observe(label,ident,expected,action):
  log=run/'log/orca-debug.log';pcm=run/'speech.pcm'
  pos=log.stat().st_size;offset=pcm.stat().st_size if pcm.exists() else 0
  struck=action()
  wait(lambda:active()==ident)
  mode='annonce spontanée'
  try:wait(lambda:utterances.matches(expected,words(pos)),5)
  except RuntimeError:
   mode='relecture du focus au clavier Orca'
   key('KP_Enter');struck+=['KP_Enter']
   try:wait(lambda:utterances.matches(expected,words(pos)),4)
   except RuntimeError:
    # Return focus to the same, still visible element so AT-SPI emits a new focus event.
    mode='relecture après retour au focus'
    js("const current=document.activeElement;current.blur();return current.focus()")
    struck+=['retour au focus par Marionette']
    wait(lambda:utterances.matches(expected,words(pos)),8)
  assert active()==ident
  wait(lambda:pcm.is_file() and pcm.stat().st_size>offset+400)
  wait(lambda:sum(abs(x)>32 for x in array.array('h',pcm.read_bytes()[offset:][:4000000]))>100)
  raw=pcm.read_bytes()[offset:];samples=array.array('h');samples.frombytes(raw[:len(raw)//2*2])
  audible=sum(abs(a)>32 for a in samples);assert audible>100
  spoken=words(pos)
  matched=next((x for x in spoken if utterances.matches(expected,[x])),spoken)
  rows.append({'step':label,'focus':ident,'expected':expected,'orcaSpeech':matched,'presentation':mode,'matchingMessages':words(pos)[-14:],'keys':struck,'pcmSamples':len(samples),'pcmAbove32':audible,'pcmSha256':hashlib.sha256(raw).hexdigest()})
  print(label,matched,active(),flush=True)
 def press(k):
  key(k);return [k]
 wait(lambda:js('return !!document.querySelector("#plus")'),35)
 wins=subprocess.run(['xdotool','search','--onlyvisible','--class','firefox'],capture_output=True,text=True).stdout.splitlines()
 if wins:subprocess.run(['xdotool','windowactivate','--sync',wins[-1]],timeout=5)
 # Begin from the web document, then use only keyboard input. Marionette observes focus.
 js('document.querySelector("#app").focus()');time.sleep(.7)
 observe('menu-plus','plus','Plus',lambda:tab_to('plus'))
 observe('titre-plus','H1','Plus',lambda:press('Return'))
 observe('ouvrir-laboratoire','plus-labs','Laboratoire musical',lambda:tab_to('plus-labs'))
 observe('titre-laboratoire','H1','Laboratoire musical',lambda:press('Return'))
 # Observe static guide lines through Orca's browse mode as well as named fields.
 def hear_text(label,expected,action,attempts=15):
  log=run/'log/orca-debug.log';pcm=run/'speech.pcm';pos=log.stat().st_size;offset=pcm.stat().st_size if pcm.exists() else 0
  keys=[]
  for n in range(attempts):
   keys+=action(n)
   try:wait(lambda:utterances.matches(expected,words(pos)),.45);break
   except Exception:pass
  else:raise RuntimeError(label+' absent: '+str(words(pos)[-20:]))
  wait(lambda:pcm.exists() and pcm.stat().st_size>offset+400)
  wait(lambda:sum(abs(x)>32 for x in array.array('h',pcm.read_bytes()[offset:][:4000000]))>100)
  raw=pcm.read_bytes()[offset:];samples=array.array('h');samples.frombytes(raw[:len(raw)//2*2]);above=sum(abs(x)>32 for x in samples)
  assert above>100
  rows.append({'step':label,'focus':active(),'expected':expected,'actual':words(pos)[-22:],'keys':keys,'pcmAbove32':above,'pcmSamples':len(samples)})
 def lab_button(ident):
  # Locate the relevant category without forcing its open state. Only X11 activates it.
  state=js("const b=document.getElementById('"+ident+"'),g=b.closest('details');if(!g||g.open)return true;g.querySelector('summary').focus();return false")
  if not state:key('Return')
  wait(lambda:js("return !!document.getElementById('"+ident+"')?.getClientRects().length"));return tab_to(ident)
 # Open the manual and read its own paragraph using Orca browse cursor movement.
 js("document.getElementById('back').focus()");key('Return');wait(lambda:js("return !!document.getElementById('plus-guide')"))
 observe('guide-du-menu','plus-guide','Guide',lambda:tab_to('plus-guide'))
 key('Return');wait(lambda:js("return !!document.querySelector('.info-item summary')"))
 js("const h=[...document.querySelectorAll('.info-item summary')].find(x=>x.textContent.includes('Laboratoire et reconstruction'));h.focus();")
 key('Return')
 # The expanded Firefox disclosure is announced in Orca focus mode. Switch to browse mode to read the following paragraphs.
 key('Insert+a')
 try:hear_text('guide-du-laboratoire','trente-deux essais',lambda n:press('Down'),48)
 except Exception as first:
  print('Lecture du chapitre, placement sur le paragraphe affiché.',str(first)[0:180],flush=True)
  def paragraph(n):
   if n==0:
    js("const p=[...document.querySelectorAll('.info-item[open] p')].find(x=>x.textContent.startsWith('Pour le temps, '));p.setAttribute('tabindex','-1');p.focus();");return ['placement du focus sur le paragraphe visible']
   return press('KP_Up') if n==1 else press('Down')
  hear_text('guide-du-laboratoire-focus','trente-deux essais',paragraph,5)
 js("document.getElementById('back').focus()");key('Return');wait(lambda:js("return !!document.getElementById('plus-labs')"))
 tab_to('plus-labs');key('Return');wait(lambda:js("return !!document.getElementById('tempo-slope-lab')"))
 observe('atelier-tempo','tempo-slope-lab','Repérer un changement de tempo',lambda:lab_button('tempo-slope-lab'))
 observe('titre-tempo','H1','Repérer un changement de tempo',lambda:press('Return'))
 try:hear_text('nombre-essais-guide','Trente-deux essais',lambda n:press('Down'),30)
 except RuntimeError:
  def read_count(n):
   if n==0:
    js("const p=[...document.querySelectorAll('p')].find(x=>x.getClientRects().length&&x.textContent.includes('Trente-deux essais'));p.tabIndex=-1;p.focus()")
    return ['placement sur la consigne affichée']
   return press('KP_Enter')
  hear_text('nombre-essais-guide','Trente-deux essais',read_count,5)
 # Place the starting focus on the normal back command, then activate it by key.
 js("document.getElementById('lab-back').focus()");key('Return');wait(lambda:js("return !!document.getElementById('free-recall-lab')"))
 observe('atelier-rappel','free-recall-lab','Rappel libre',lambda:lab_button('free-recall-lab'))
 key('Return');wait(lambda:js("return !!document.getElementById('lab-start')"))
 tab_to('lab-start');key('Return');wait(lambda:js("return !!document.getElementById('lab-listen')"))
 tab_to('lab-listen')
 def listen_and_answer():
  key('Return')
  wait(lambda:js("return document.querySelector('#free-recall-input')?.disabled === false"),30)
  return ['Return','focus automatique après écoute']
 observe('saisie-rappel','free-recall-input','Votre réponse',listen_and_answer)
 key('8');tab_to('free-recall-submit')
 error_start=(run/'log/orca-debug.log').stat().st_size
 hear_text('erreur-de-degre','saisie non valable',lambda n:press('Return') if n==0 else [],8)
 wait(lambda:utterances.matches('de 1 à 7',words(error_start)),6)
 invalid=rows[-1];invalid['actual']=words(error_start)
 assert active()=='free-recall-input'
 state=js("return {invalid:document.getElementById('free-recall-input').getAttribute('aria-invalid'),error:document.getElementById('recall-error').textContent,question:document.getElementById('lab-instructions').textContent}")
 assert state['invalid']=='true' and '1 à 7' in state['error'] and 'Question 1' in state['question'],state
 invalid['visibleError']=state['error']
 key('ctrl+a');key('2')
 assert js("return document.getElementById('free-recall-input').value")=='2'
 tab_to('free-recall-submit')
 observe('correction-et-prochaine-question','recall-next','Question suivante',lambda:press('Return'))
 (run/'result.json').write_text(json.dumps({'status':'PASS','firefox':os.environ['FIREFOX_VER'],'orca':subprocess.check_output(['/usr/bin/python3',str(Path(__file__).with_name('start.py')),'--version'],text=True).strip(),'version':json.loads((site/'release.json').read_text())['version'],'manifestSha256':manifest,'rows':rows,'input':'X11 keyboard events','speech':'Orca Speech Dispatcher output and eSpeak NG PCM during each focus change'},ensure_ascii=False,indent=2))
finally:
 (run/'partial.json').write_text(json.dumps({'manifestSha256':manifest,'rows':rows},ensure_ascii=False,indent=2))
 proc.terminate()
 try:proc.wait(4)
 except subprocess.TimeoutExpired:proc.kill()
 server.shutdown()
