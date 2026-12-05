from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer,BaseHTTPRequestHandler
from functools import partial
import os,subprocess,threading,json,re
p=Path(__file__).resolve().parent.parent
for port,folder in [(8765,'application'),(8767,'ancienne')]:
 threading.Thread(target=ThreadingHTTPServer(('127.0.0.1',port),partial(SimpleHTTPRequestHandler,directory=str(p/folder))).serve_forever,daemon=True).start()
class Control(BaseHTTPRequestHandler):
 def send(self,status):
  self.send_response(status);self.send_header('Content-Length','2');self.end_headers();self.wfile.write(b'OK')
 def do_GET(self):
  name=self.path.lstrip('/')
  if name in ('ancienne','candidate','candidate2'):
   port=8767 if name=='ancienne' else 8765
   subprocess.run(['xcrun','simctl','openurl',os.environ['SIM_ID'],f'http://127.0.0.1:{port}/?lecture='+name],check=True,timeout=50)
  self.send(200)
 def do_POST(self):
  name=self.path.lstrip('/')
  if name not in ('ancienne','candidate','candidate2','etalonnage'):return self.send(400)
  obj=json.loads(self.rfile.read(int(self.headers['Content-Length'])));(p/'evidence'/('paire-'+name+'.json')).write_text(json.dumps(obj,ensure_ascii=False,indent=2));self.send(200)
ThreadingHTTPServer(('127.0.0.1',8766),Control).serve_forever()
