from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer,BaseHTTPRequestHandler
from functools import partial
import os,subprocess,threading,json,time
p=Path(__file__).resolve().parent.parent;out=p/'evidence'
events={'fieldset':[],'radiogroup':[]};guard=threading.Lock()
class Site(SimpleHTTPRequestHandler):
 def body(self,b,mime):
  self.send_response(200);self.send_header('Content-Type',mime);self.send_header('Content-Length',str(len(b)));self.end_headers();self.wfile.write(b)
 def do_GET(self):
  path=self.path.split('?')[0]
  if path=='/qa-radio.html':
   html=(Path(self.directory)/'index.html').read_bytes().replace(b'</body>',b'<script src="./qa-radio.js" defer></script></body>')
   return self.body(html,'text/html; charset=utf-8')
  if path=='/qa-radio.js':return self.body((p/'ios/qualification.js').read_bytes(),'text/javascript; charset=utf-8')
  return super().do_GET()
 def do_POST(self):
  if self.path!='/qa/observation':return self.send_error(404)
  event=json.loads(self.rfile.read(int(self.headers['Content-Length'])));kind=event['kind'];assert kind in events
  with guard:
   events[kind].append(event);(out/('interactions-'+kind+'.json')).write_text(json.dumps(events[kind],ensure_ascii=False,indent=2))
  self.body(b'OK','text/plain')
for port,folder in [(8765,'ancienne'),(8767,'application')]:threading.Thread(target=ThreadingHTTPServer(('127.0.0.1',port),partial(Site,directory=str(p/folder))).serve_forever,daemon=True).start()
class Control(BaseHTTPRequestHandler):
 def send(self,value):
  data=json.dumps(value,ensure_ascii=False).encode();self.send_response(200);self.send_header('Content-Length',str(len(data)));self.end_headers();self.wfile.write(data)
 def do_GET(self):
  name=self.path.lstrip('/');path=name.split('/')
  if name=='ready':return self.send({'ok':True})
  if len(path)!=2 or path[1] not in events:return self.send_error(404)
  op,kind=path;port=8767 if kind=='radiogroup' else 8765
  if op in ('open','reload'):
   before=sum(r['phase']=='prêt' for r in events[kind])
   try:subprocess.run(['xcrun','simctl','openurl',os.environ['SIM_ID'],f'http://127.0.0.1:{port}/qa-radio.html?x='+str(time.monotonic_ns())],timeout=45,check=True)
   except Exception as e:return self.send({'error':str(e)})
   end=time.monotonic()+40
   while time.monotonic()<end and sum(r['phase']=='prêt' for r in events[kind])<=before:time.sleep(.25)
  return self.send({'observations':events[kind]})
 def do_POST(self):
  name=self.path.lstrip('/');assert name in ('etalonnage','fieldset','radiogroup')
  obj=json.loads(self.rfile.read(int(self.headers['Content-Length'])));(out/('radio-'+name+'.json')).write_text(json.dumps(obj,ensure_ascii=False,indent=2));self.send({'ok':True})
ThreadingHTTPServer(('127.0.0.1',8766),Control).serve_forever()
