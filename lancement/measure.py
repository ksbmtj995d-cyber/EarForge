from pathlib import Path
import json,subprocess,time,wave,base64,hashlib,sys,os
from selenium import webdriver
from selenium.webdriver.common.by import By
from selenium.webdriver.common.keys import Keys
from selenium.webdriver.support.ui import WebDriverWait
p=Path(__file__).resolve().parent.parent;out=p/'evidence';c=json.loads((p/'candidate.json').read_text())
rows=[];source=(p/'lancement/observe.js').read_text()
cases=[('seance',[],'start'),('mains-libres',['hands'],'go'),('vocal',['plus','plus-vocal'],'vocal-start'),('dictee',['plus','plus-dictation'],'rd-start'),('accompagnement',['plus','plus-accompaniment'],'accompaniment-play'),('rappel',['plus','plus-labs','free-recall-lab'],'lab-start'),('partition',['plus','plus-score','score-open-complete'],'score-play-measure')]
servers=[]
def serve(port):
 proc=subprocess.Popen([sys.executable,'-m','http.server',str(port),'--bind','127.0.0.1','--directory',str(p/'application')]);servers.append(proc)
def state():
 return driver.execute_script('''return {url:location.origin,heading:document.querySelector('h1')?.textContent,focus:document.activeElement.id,present:Object.fromEntries(['data-recovery','data-keep','data-restore-copy','rd-start','rd-stage','rd-error','vocal-start','vocal-status','vocal-instruction','free-recall-lab','lab-start','free-recall-input','lab-listen'].map(k=>[k,Boolean(document.getElementById(k))])),recovery:document.querySelector('#data-recovery-message')?.textContent||document.querySelector('#data-recovery')?.textContent||'',stored:Object.keys(localStorage),session:Object.keys(sessionStorage),info:Array.from(document.querySelectorAll('#vocal-status,#vocal-instruction,#rd-stage,#rd-error,#lab-audio-status')).map(x=>[x.id,x.textContent]),body:document.body.innerText.slice(0,550)};''')
mode=os.environ.get('ISOLEMENT','partiel')
serve(8765)
try:
 driver=webdriver.Safari();wait=WebDriverWait(driver,25)
 def launch(id):
  node=wait.until(lambda _:driver.find_element(By.ID,id));closed=driver.execute_script("return arguments[0].closest('details:not([open])')?.querySelector('summary')||null",node)
  if closed:
   closed.click()
   wait.until(lambda _:driver.execute_script("return arguments[0].parentElement.open",closed))
  wait.until(lambda _:node.is_displayed() and node.is_enabled());node.send_keys(Keys.ENTER)
 for idx,(name,journey,button) in enumerate(cases):
  if os.environ.get('CONSIGNE') and name not in ('dictee','rappel'):continue
  if os.environ.get('UN_SEUL_PARCOURS') and name!=os.environ['UN_SEUL_PARCOURS']:continue
  row={'nom':name,'route':journey,'bouton':button,'isolement':mode};rows.append(row)
  try:
   port=8765
   if mode=='vierge' and idx:
    port+=idx;serve(port);time.sleep(.4)
   driver.get('http://127.0.0.1:'+str(port)+'/?parcours='+name)
   if mode=='partiel':driver.execute_script('localStorage.clear()');driver.refresh()
   row['arrivée']=state()
   wait.until(lambda _:driver.find_element(By.ID,'start').is_displayed())
   if os.environ.get('CONSIGNE'):
    launch('settings');control=wait.until(lambda _:driver.find_element(By.ID,'session-guidance-setting'))
    closed=driver.execute_script("return arguments[0].closest('details:not([open])')?.querySelector('summary')||null",control)
    if closed:closed.click()
    wait.until(lambda _:control.is_enabled())
    requested=os.environ['CONSIGNE']=='active'
    row['consigneAvant']=control.is_selected()
    if control.is_selected()==requested and driver.execute_script("return JSON.parse(localStorage.getItem('earforge.state.12')||'{}').settings?.sessionGuidance") is not requested:
     control.click()
     wait.until(lambda _:control.is_selected()!=requested and driver.execute_script("return JSON.parse(localStorage.getItem('earforge.state.12')||'{}').settings?.sessionGuidance") is not requested)
    if control.is_selected()!=requested:
     control.click()
    wait.until(lambda _:control.is_selected()==requested and driver.execute_script("return JSON.parse(localStorage.getItem('earforge.state.12')||'{}').settings?.sessionGuidance") is requested)
    row['consigneAprès']=control.is_selected();launch('back')
   driver.execute_script(source)
   row['dernièreÉtape']='accueil';row['préparationsMesurées']=[]
   for control in journey:
    row['dernièreÉtape']=control
    if name=='rappel':
     node=wait.until(lambda _:driver.find_element(By.ID,control))
     while (closed:=driver.execute_script("return arguments[0].closest('details:not([open])')?.querySelector('summary')||null",node)):
      closed.click();wait.until(lambda _:driver.execute_script("return arguments[0].parentElement.open",closed))
     wait.until(lambda _:node.is_displayed() and node.is_enabled());node.click()
    else:launch(control)
    row['préparationsMesurées'].append(control)
   row['dernièreÉtape']=button
   node=wait.until(lambda _:driver.find_element(By.ID,button))
   row['enabledAtEntry']=node.is_enabled();row['ariaDisabledAtEntry']=node.get_attribute('aria-disabled')
   if name=='accompagnement' and (not node.is_enabled() or node.get_attribute('aria-disabled')=='true'):
    row['preparation']='Générer';launch('accompaniment-generate')
   row['avantAction']=state()
   row['label']=node.get_attribute('aria-label') or node.text
   driver.execute_script('const q=earforgeQALive;q.gestes.length=0;q.sources.length=0;q.appSpeech.length=0;q.time=performance.now()')
   launch(button);time.sleep(.30);row['après300ms']=state();time.sleep(2.70);row['après3s']=state();time.sleep(9);row['après12s']=state()
   data=driver.execute_script("""const q=earforgeQALive;return {events:q.events,gestes:q.gestes,sources:q.sources,appSpeech:q.appSpeech,mesure:performance.now()-q.time,title:document.querySelector('h1')?.textContent,tracks:q.tracks.map(({buffer,...meta})=>{let bytes='';for(const chunk of buffer){const a=new Uint8Array(chunk.buffer);bytes+=String.fromCharCode(...a);}return {...meta,wav:btoa(bytes)};})};""")
   for i,t in enumerate(data['tracks']):
    buf=base64.b64decode(t.pop('wav'))
    if not buf:continue
    f=out/(name+'-'+str(i)+'.wav')
    with wave.open(str(f),'wb') as wav:wav.setparams((1,2,t['rate'],0,'NONE','not compressed'));wav.writeframes(buf)
    t['wav']=f.name;t['sha256']=hashlib.sha256(f.read_bytes()).hexdigest();t['framesConservées']=len(buf)//2
   row.update(data)
  except Exception as error:
   row['error']=str(error)[:1200]
   row['situationErreur']=state()
   row['diagnostic']=driver.execute_script("return {label:document.querySelector('h1')?.textContent,actions:[...document.querySelectorAll('button')].filter(x=>x.getClientRects().length).map(x=>[x.id,x.textContent.trim()]).slice(0,15),gestes:window.earforgeQALive?.gestes}")
  (out/'lancement-safari.json').write_text(json.dumps({'candidate':c,'systeme':driver.capabilities,'rows':rows},ensure_ascii=False,indent=2))
finally:
 if 'driver'in globals():driver.quit()
 for site in servers:site.terminate()
