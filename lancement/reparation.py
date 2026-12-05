from pathlib import Path
import json,time,hashlib,subprocess,sys,urllib.request
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from functools import partial
import threading
from selenium import webdriver
from selenium.webdriver.common.by import By
from selenium.webdriver.common.keys import Keys
from selenium.webdriver.support.ui import WebDriverWait,Select
d=Path(__file__).resolve().parent.parent
c=json.loads((d/'candidate.json').read_text());out=d/'evidence';rows=[]
httpd=ThreadingHTTPServer(('127.0.0.1',8765),partial(SimpleHTTPRequestHandler,directory=str(d/'application')))
threading.Thread(target=httpd.serve_forever,daemon=True).start()
driver=webdriver.Safari();wait=WebDriverWait(driver,60);source=(d/'lancement/observe.js').read_text()
def js(code):
 return driver.execute_script(code)
def label(id):
 return driver.find_element(By.ID,id)
def key(id):wait.until(lambda _:label(id).is_displayed());label(id).send_keys(Keys.ENTER)
def text(id):
 return js("return document.getElementById("+json.dumps(id)+")?.textContent||null")
def record():
 return js("const q=earforgeQALive;return {sources:q.sources.length,clicks:q.gestes,appSpeech:q.appSpeech,blocks:q.tracks.reduce((n,t)=>n+t.blocks,0),active:q.tracks.reduce((n,t)=>n+t.activeBlocks,0),title:document.querySelector('h1')?.textContent,dialog:document.querySelector('#data-recovery-message')?.textContent||null,params:document.querySelector('#duration')?.value||null}")
def stored():
 return js("return localStorage.getItem('earforge.state.12')")
def image(data):
 return {'sha256':hashlib.sha256(data.encode()).hexdigest(),'octets':len(data.encode()),'durée':json.loads(data)['settings'].get('practiceMinutes')}
try:
 for i,(name,choice,button)in enumerate([('vocal','plus-vocal','vocal-start'),('dictee','plus-dictation','rd-start')]):
  row={'nom':name};rows.append(row)
  host=['127.0.0.1','localhost'][i];origin='http://'+host+':8765'
  try:
   with urllib.request.urlopen(origin+'/release.json',timeout=8) as reply:
    row['identitéServie']=json.load(reply)['version']
   assert row['identitéServie']==c['version']
   for _ in range(3):
    driver.get(origin+'/')
    try:WebDriverWait(driver,12).until(lambda _:label('start').is_displayed());break
    except Exception:pass
   key('settings')
   wait.until(lambda _:label('duration').is_enabled())
   Select(label('duration')).select_by_value('10')
   wait.until(lambda _:stored() and json.loads(stored())['settings'].get('practiceMinutes')==10)
   row['original']=image(stored());row['recuOnglet']=js("return sessionStorage.getItem('earforge.state.12.tab-receipt')")
   driver.refresh();wait.until(lambda _:label('start').is_displayed());wait.until(lambda _:stored())
   js("localStorage.removeItem('earforge.state.12')");driver.refresh();start=time.monotonic()
   wait.until(lambda _:text('data-recovery-message'));row['délaiMessageSecondes']=round(time.monotonic()-start,3);row['message']=text('data-recovery-message')
   js(source);key('plus');key(choice);key(button);time.sleep(1.5);row['refus']=record();row['contenuAprèsRefus']=stored()
   key('data-restore-copy');alert=driver.switch_to.alert;row['confirmation']=alert.text;alert.accept()
   wait.until(lambda _:stored() and not js("return !!document.getElementById('data-recovery')"));row['restauré']=image(stored())
   if not driver.find_elements(By.ID,button):
    if not driver.find_elements(By.ID,'plus'):
     key('back')
    key('plus');key(choice)
   js("earforgeQALive.gestes.length=0")
   key(button)
   wait.until(lambda _:record()['active']>=4);row['reprise']=record()
   row['validé']=row['refus']['sources']==0 and row['contenuAprèsRefus'] is None and row['restauré']['durée']==10 and sum(g['id']==button and g['trusted']for g in row['reprise']['clicks'])==1 and row['reprise']['active']>=4
  except Exception as error:row['erreur']=str(error)[:450];row['situation']=js("return document.body.innerText.slice(0,900)")
  (out/'restauration-safari.json').write_text(json.dumps({'candidate':c,'navigateur':driver.capabilities,'rows':rows},ensure_ascii=False,indent=2))
finally:driver.quit();httpd.shutdown()
