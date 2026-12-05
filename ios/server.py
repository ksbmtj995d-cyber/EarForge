from pathlib import Path
from http.server import BaseHTTPRequestHandler,SimpleHTTPRequestHandler,ThreadingHTTPServer
from functools import partial
import threading, time, os, json, subprocess, urllib.request, urllib.error, re
p=Path(__file__).resolve().parent.parent;out=p/'evidence'
threading.Thread(target=ThreadingHTTPServer(('127.0.0.1',8765),partial(SimpleHTTPRequestHandler,directory=str(p/'application'))).serve_forever,daemon=True).start()
CASES={
 'partition-lecture':(['plus','plus-score','score-open-complete'],'Parcourir et écouter','#score-measure-select','Choisir la mesure'),
 'partition-unite':(['plus','plus-score','score-open-complete'],'Travailler par unité','#score-unit-guided','Dicter puis jouer'),
 'accompagnement':(['plus','plus-accompaniment'],'Morceau','#accompaniment-play','Jouer'),
 'reconstruction':(['plus','plus-production'],'Exercice','#production-count','Nombre'),
 'voix':(['plus','plus-production'],'Voix inférieure','[data-voice]','Voix inférieure'),
 'dictee':(['plus','plus-dictation'],'Difficulté','input[name=rd-mode]','Adaptatif')
}
sid=None;failed=None;lock=threading.Lock()
def wire(method,path,data=None,timeout=25):
 req=urllib.request.Request('http://127.0.0.1:4444'+path,method=method,data=json.dumps(data).encode() if data is not None else None,headers={'Content-Type':'application/json'})
 try:
  with urllib.request.urlopen(req,timeout=timeout) as result:return json.load(result)['value']
 except urllib.error.HTTPError as e:raise RuntimeError(e.read().decode()[:700]) from e
def js(body,*args):return wire('POST',sid+'/execute/sync',{'script':body,'args':args})
def until(call,seconds=12):
 end=time.monotonic()+seconds
 while time.monotonic()<end:
  value=call()
  if value:return value
  time.sleep(.18)
 raise RuntimeError('Délai de préparation dépassé')
def scroll_word(word,adjacent):
 return js("""const word=arguments[0],near=document.querySelector(arguments[1]);const xs=[...document.querySelectorAll('legend,h1,h2,h3,h4,p,strong,label,span,button,summary')].filter(e=>e.textContent.trim()===word&&e.getClientRects().length);
 const target=xs[0]||near;if(!target)return null;
 target.scrollIntoView({block:'center'});const r=target.getBoundingClientRect();
 return {x:(r.left+r.width/2)/window.innerWidth,y:(r.top+r.height/2)/window.innerHeight,word:target.textContent.trim(),tag:target.tagName,selected:!!xs.length,near:near?.labels?.[0]?.innerText||near?.innerText||near?.getAttribute('aria-label')||'',heading:document.querySelector('h1')?.innerText,viewport:[innerWidth,innerHeight]};""",word,adjacent)
def prepare(name):
 global sid,failed
 route,word,adjacent,witness=CASES[name]
 result={'case':name,'route':route,'word':word,'adjacent':adjacent,'witness':witness,'gestes':[]}
 try:
  if failed:raise RuntimeError(failed)
  if not sid:
   try:
    v=wire('POST','/session',{'capabilities':{'alwaysMatch':{'browserName':'safari','platformName':'iOS','safari:useSimulator':True,'safari:deviceUDID':os.environ['SIM_ID']}}},30)
    sid='/session/'+v['sessionId'];(out/'w3c.json').write_text(json.dumps(v,indent=2))
   except Exception as e:failed=str(e);raise
  wire('POST',sid+'/url',{'url':'http://127.0.0.1:8765/?groupe='+name})
  until(lambda:js("return !!document.querySelector('#start')"),25)
  js("window.qaGroupInput=[];document.addEventListener('click',e=>window.qaGroupInput.push({id:e.target.closest('button')?.id,isTrusted:e.isTrusted}),true)")
  for i,id in enumerate(route):
   selector='#'+id;until(lambda:js('return !!document.querySelector(arguments[0])',selector))
   el=wire('POST',sid+'/element',{'using':'css selector','value':selector})['element-6066-11e4-a52e-4f735466cecf'];wire('POST',sid+'/element/'+el+'/value',{'text':'\ue007','value':['\ue007']})
  until(lambda:js('return !!document.querySelector(arguments[0])',adjacent),14)
  result['point']=scroll_word(word,adjacent);result['gestes']=js('return window.qaGroupInput');result['mode']='Safari WebDriver, clavier natif, centrage de lecture'
 except Exception as error:
  result['erreurW3C']=str(error);result['mode']='parcours tactile Safari'
  try:subprocess.run(['xcrun','simctl','openurl',os.environ['SIM_ID'],'http://127.0.0.1:8765/?tactile='+name],timeout=10,check=True)
  except Exception as fallback:result['erreurRetour']=str(fallback)
 (out/('route-'+name+'.json')).write_text(json.dumps(result,ensure_ascii=False,indent=2));return result
class Control(BaseHTTPRequestHandler):
 def send(self,data):
  data=json.dumps(data,ensure_ascii=False).encode();self.send_response(200);self.send_header('Content-Type','application/json');self.send_header('Content-Length',str(len(data)));self.end_headers();self.wfile.write(data)
 def do_GET(self):
  path=self.path.lstrip('/')
  if path=='ready':return self.send({'ready':True})
  if path.startswith('prepare/') and path[8:] in CASES:
   with lock:r=prepare(path[8:])
   return self.send(r)
  return self.send_error(404)
 def do_POST(self):
  name=self.path.lstrip('/')
  if name not in CASES:return self.send_error(400)
  data=json.loads(self.rfile.read(int(self.headers['Content-Length'])));(out/('ios-'+name+'.json')).write_text(json.dumps(data,ensure_ascii=False,indent=2));self.send({'saved':True})
ThreadingHTTPServer(('127.0.0.1',8766),Control).serve_forever()
