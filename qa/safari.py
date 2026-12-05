"""Fresh automation sessions against the actual release, with its serving socket closed."""
from pathlib import Path
import ssl,json,os,hashlib,subprocess,urllib.request,urllib.error,http.server,threading,time,socket,functools,sys,traceback
base=Path(__file__).resolve().parent.parent
app=base/'application';out=base/'results';out.mkdir(exist_ok=True)
candidate=json.loads((base/'qa/candidate.json').read_text());platform=sys.argv[1];count=int(sys.argv[2])
sha=lambda data:hashlib.sha256(data).hexdigest()
def wire(method,path,data=None):
 req=urllib.request.Request('http://127.0.0.1:4444'+path,method=method,data=None if data is None else json.dumps(data).encode(),headers={'Content-Type':'application/json'})
 try:
  with urllib.request.urlopen(req,timeout=100) as result:res=json.load(result)
 except urllib.error.HTTPError as exc:raise RuntimeError(exc.read().decode(errors='replace')) from exc
 return res['value']
def until(fn,sec=45):
 end=time.monotonic()+sec;last=None
 while time.monotonic()<end:
  try:
   value=fn()
   if value:return value
  except Exception as e:last=str(e)
  time.sleep(.2)
 raise TimeoutError(last or str(fn))
assert sha((app/'INTEGRITE.json').read_bytes())==candidate['manifest']
for item in json.loads((app/'INTEGRITE.json').read_text())['files']:
 assert sha((app/item['path']).read_bytes())==item['sha256']
for field,rev in [('commit','HEAD'),('tree','HEAD^{tree}')]:
 assert subprocess.check_output(['git','-C',str(app),'rev-parse',rev],text=True).strip()==candidate[field]
report={'status':'RUNNING',**candidate,'platform':platform,'host':subprocess.check_output(['sw_vers'],text=True),'run':os.environ['GITHUB_RUN_ID'],'qaCommit':os.environ['GITHUB_SHA'],'sessions':[]}
file=out/(platform+'.json')
def save():file.write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
def run(row):
 capabilities={'browserName':'safari','platformName':'iOS' if platform=='ios' else 'macOS'}
 if platform=='ios':capabilities.update({'safari:useSimulator':True,'safari:deviceUDID':os.environ['QA_UDID']})
 d=wire('POST','/session',{'capabilities':{'alwaysMatch':capabilities}})
 sid='/session/'+d['sessionId'];row['session']=d['sessionId'];row['capabilities']=d['capabilities']
 js=lambda body,*args:wire('POST',sid+'/execute/sync',{'script':body,'args':args})
 go=lambda url:wire('POST',sid+'/url',{'url':url})
 find=lambda selector:wire('POST',sid+'/element',{'using':'css selector','value':selector})['element-6066-11e4-a52e-4f735466cecf']
 ready=lambda selector:until(lambda:js('return !!document.querySelector(arguments[0])',selector))
 def finger(x,y):
  payload={'type':'pointer','id':'calibrated-finger','parameters':{'pointerType':'touch'},'actions':[{'type':'pointerMove','duration':0,'origin':'viewport','x':round(x),'y':round(y)},{'type':'pointerDown','button':0},{'type':'pause','duration':100},{'type':'pointerUp','button':0}]}
  wire('POST',sid+'/actions',{'actions':[payload]})
 def calibrate():
  js("let t=document.createElement('div');t.id='native-calibration-surface';const sheet=new CSSStyleSheet();sheet.replaceSync('#native-calibration-surface {position:fixed!important;inset:0!important;z-index:2147483647!important;touch-action:none!important;background:transparent!important}');document.adoptedStyleSheets=[...document.adoptedStyleSheets,sheet];window.qaCalibrationSheet=sheet;document.body.appendChild(t);window.qaCalibration=[];window.qaCalHandler=e=>window.qaCalibration.push({x:e.clientX,y:e.clientY,type:e.type,id:e.target.id,trust:e.isTrusted});document.addEventListener('pointerdown',window.qaCalHandler,true)")
  points=[]
  try:
   for x,y in [(200,260),(500,550)]:
    before=js('return window.qaCalibration.length');finger(x,y);until(lambda:js('return window.qaCalibration.length')>before,3)
    pt=js('return window.qaCalibration.at(-1)');assert pt['trust'],pt;points.append({'requested':[x,y],'observed':pt})
  finally:
   js("document.removeEventListener('pointerdown',window.qaCalHandler,true);document.querySelector('#native-calibration-surface')?.remove();document.adoptedStyleSheets=document.adoptedStyleSheets.filter(s=>s!==window.qaCalibrationSheet)")
  row.setdefault('calibration',[]).append(points)
  return points
 def click(selector):
  ready(selector)
  nativeOption=' option[' in selector
  if platform=='ios' and not nativeOption:
   js("document.querySelector(arguments[0]).scrollIntoView({block:'center',behavior:'instant'})",selector)
   time.sleep(.4)
   def geometry():
    return js("const e=document.querySelector(arguments[0]);if(!e)return null;const r=e.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;return {x,y,hit:e.contains(document.elementFromPoint(x,y)),scroll:scrollY}",selector)
   g=geometry();time.sleep(.15);g2=geometry()
   row.setdefault('hardwareActions',[]).append({'selector':selector,'geometry':g2})
   if not g2 or not g2['hit'] or abs(g2['y']-g['y'])>1:raise RuntimeError('Touch target did not stabilize '+str(g2))
   p1,p2=calibrate()
   def translate(axis,index):
    delta=p2['observed'][axis]-p1['observed'][axis];assert delta>30,p2
    return p1['requested'][index]+(g2[axis]-p1['observed'][axis])*(p2['requested'][index]-p1['requested'][index])/delta
   x=translate('x',0);y=translate('y',1)
   row['hardwareActions'][-1]['correctedDriverPoint']=[x,y]
   finger(x,y)
  else:wire('POST',sid+'/element/'+find(selector)+'/click',{})
 def layout():
  js("""const s=new CSSStyleSheet();s.replaceSync('* {line-height:1.5 !important;letter-spacing:.12em !important;word-spacing:.16em !important} p {margin-bottom:2em !important}');document.adoptedStyleSheets=[...document.adoptedStyleSheets,s];""")
  r=js("return {width:innerWidth,height:innerHeight,spacing:getComputedStyle(document.querySelector('h1')).letterSpacing,scroll:document.documentElement.scrollWidth,controller:navigator.serviceWorker.controller?.scriptURL||null}")
  assert float(r['spacing'].replace('px',''))>1 and r['scroll']<=r['width']+1,r
  row.setdefault('dimensions',[]).append(r)
  if platform=='macos':assert r['width']==768,r
 def open_page():
  ready('#start');layout();assert js('return EarForgeRelease.version')=='11.78.0'
 def snap(label):
  raw=js("return localStorage.getItem('earforge.state.12')")
  tree=json.loads(raw or '{}');settings=tree.get('settings',{})
  value=js("return {ui:document.getElementById('duration')?.value||null,disabled:document.getElementById('duration')?.disabled??null,heading:document.querySelector('h1')?.innerText,notice:document.querySelector('#data-recovery-message')?.textContent||null}")
  public={'length':len((raw or '').encode()),'sha256':sha((raw or '').encode()),'mode':settings.get('practiceMode'),'minutes':settings.get('practiceMinutes'),**value}
  row['snapshots'][label]=public
  if raw:(out/(platform+'-'+str(row['number'])+'-'+label+'.utf8.json')).write_bytes(raw.encode())
  return public
 def controls():
  if platform=='ios':js("window.qaNav=[];for(const n of ['touchstart','touchend','pointerdown','click'])document.addEventListener(n,e=>window.qaNav.push({type:n,id:e.target.closest?.('button')?.id||e.target.id||null,tag:e.target.tagName,x:e.clientX??e.changedTouches?.[0]?.clientX,y:e.clientY??e.changedTouches?.[0]?.clientY,trusted:e.isTrusted}),true)")
  click('#settings')
  try:ready('#duration')
  finally:
   if platform=='ios':row.setdefault('navigation',[]).append(js("return {heading:document.querySelector('h1')?.textContent,active:document.activeElement?.id,events:window.qaNav||[]}"))
  until(lambda:js("return !document.querySelector('#duration').disabled && !document.querySelector('#data-recovery')"))
 def check(label):
  x=snap(label);assert x['ui']=='10' and x['mode']=='manual' and x['minutes']==10,x
 httpd=None
 try:
  handler=functools.partial(http.server.SimpleHTTPRequestHandler,directory=str(app));httpd=http.server.ThreadingHTTPServer(('127.0.0.1',0),handler);port=httpd.server_port
  tls=ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER);tls.load_cert_chain(os.environ['QA_LEAF_PEM'],os.environ['QA_LEAF_KEY']);httpd.socket=tls.wrap_socket(httpd.socket,server_side=True)
  thread=threading.Thread(target=httpd.serve_forever,daemon=True);thread.start()
  url='https://127.0.0.1:'+str(port)+'/';row.update(origin=url,snapshots={})
  go(url)
  if platform=='macos':
   rect=wire('GET',sid+'/window/rect');wire('POST',sid+'/window/rect',{'width':768,'height':900,'x':0,'y':0})
   width=js('return innerWidth')
   if width!=768:
    rect=wire('GET',sid+'/window/rect');wire('POST',sid+'/window/rect',{'width':rect['width']+768-width,'height':rect['height'],'x':0,'y':0})
  open_page()
  row['workerProbe']=js("return {secure:isSecureContext,supported:'serviceWorker' in navigator}");assert row['workerProbe']['supported'],row['workerProbe']
  js("window.qaRegistration=null; navigator.serviceWorker.ready.then(r=>window.qaRegistration=r)")
  until(lambda:js("return window.qaRegistration?.active?.state==='activated'"),60)
  go(url);open_page();until(lambda:js("return !!navigator.serviceWorker.controller"))
  row['cutAt']=time.time();httpd.shutdown();httpd.server_close();httpd=None;thread.join(6)
  with socket.socket() as probe:
   probe.settimeout(2);row['closedSocketErrno']=probe.connect_ex(('127.0.0.1',port));assert row['closedSocketErrno']!=0
  go(url);open_page();controls();before=snap('before')
  assert before['ui']=='adaptive' and before['disabled'] is False,before
  js("""window.qaEvents=[];for (const name of ['click','input','change'])document.addEventListener(name,e=>{if(e.target.closest?.('#duration'))window.qaEvents.push({type:name,trusted:e.isTrusted,value:e.target.value})},true)""")
  click('#duration option[value="10"]')
  row['choiceEvents']=js('return window.qaEvents');assert any(e['type']=='change' and e['trusted'] and e['value']=='10' for e in row['choiceEvents']),row['choiceEvents']
  check('beforeNavigation')
  click('#back');ready('#start');snap('home');click('#progress');ready('#back');snap('progress');click('#back');ready('#start');snap('afterProgress')
  wire('POST',sid+'/refresh',{});open_page();controls();check('reload')
  go('about:blank');go(url);open_page();controls();check('reopened')
  expected=row['snapshots']['beforeNavigation']['sha256']
  row['bytesIdentical']={p:row['snapshots'][p]['sha256']==expected for p in ('home','progress','afterProgress','reload','reopened')}
  row['exactWidth']=all(x['width']==768 for x in row['dimensions']);row['status']='PASS'
 finally:
  if httpd:httpd.shutdown();httpd.server_close()
  try:wire('DELETE',sid)
  except Exception:pass
until(lambda:wire('GET','/status')['ready'],25)
for i in range(count):
 row={'number':i+1,'status':'FAIL'};report['sessions'].append(row);save()
 try:run(row)
 except Exception as error:row['error']=str(error);row['trace']=traceback.format_exc()
 save()
 if not row.get('session') and 'error' in row:break
 if len(report['sessions'])>=2 and all(v.get('error')==row.get('error') and not v.get('snapshots') for v in report['sessions']) and row['status']=='FAIL':break
report['status']='PASS' if len(report['sessions'])==count and all(r['status']=='PASS' for r in report['sessions']) else 'FAIL';save()
print(report['status'],[(v.get('exactWidth'),v['status'],str(v.get('error',''))[:250])for v in report['sessions']],flush=True)
sys.exit(report['status']!='PASS')
