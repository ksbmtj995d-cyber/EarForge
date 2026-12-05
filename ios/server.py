from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer,BaseHTTPRequestHandler
from functools import partial
import os,subprocess,threading,json,re
p=Path(__file__).resolve().parent.parent
threading.Thread(target=ThreadingHTTPServer(('127.0.0.1',8765),partial(SimpleHTTPRequestHandler,directory=str(p/'application'))).serve_forever,daemon=True).start()
class Control(BaseHTTPRequestHandler):
 def send(self,data):
  self.send_response(200);self.send_header('Content-Type','text/plain');self.send_header('Content-Length',str(len(data)));self.end_headers();self.wfile.write(data)
 def do_GET(self):
  if self.path.startswith('/open'):
   subprocess.run(['xcrun','simctl','openurl',os.environ['SIM_ID'],'http://127.0.0.1:8765/?lecture='+self.path.split('?',1)[-1]],check=True,timeout=45)
  self.send(b'OK')
 def do_POST(self):
  label=self.path.lstrip('/')
  if not re.fullmatch('[a-z0-9-]+',label):return self.send_error(400)
  obj=json.loads(self.rfile.read(min(int(self.headers['Content-Length']),2000000)));(p/'evidence'/('ios-'+label+'.json')).write_text(json.dumps(obj,ensure_ascii=False,indent=2))
  self.send(b'OK')
ThreadingHTTPServer(('127.0.0.1',8766),Control).serve_forever()
