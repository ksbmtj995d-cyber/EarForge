"""Immutable candidate on localhost. The separate control port closes the origin socket."""
import hashlib
import http.server
import json
import os
import pathlib
import socket
import ssl
import subprocess
import threading
import time
import urllib.parse

root=pathlib.Path.cwd()
results=root/'qa-ios/results'
results.mkdir(parents=True, exist_ok=True)
manifest=json.loads((root/'INTEGRITE.json').read_bytes())
assert manifest['release']=='11.70.0'
assert hashlib.sha256((root/'INTEGRITE.json').read_bytes()).hexdigest()=='a59699fb81edca8509d600700ea04ed595a9624e8299ff16eb865c62f7d07883'
entries={i['path']:i for i in manifest['files']}
for rel,item in entries.items():
    data=(root/rel).read_bytes()
    assert len(data)==item['bytes'] and hashlib.sha256(data).hexdigest()==item['sha256'],rel
identity={'productCommit':'e9dd88fa9119e3929720f3c3685504a1a9447bf0','version':manifest['release'],'files':len(entries),'manifestSHA256':hashlib.sha256((root/'INTEGRITE.json').read_bytes()).hexdigest(),'qaCommit':os.environ.get('GITHUB_SHA')}
(results/'identity.json').write_text(json.dumps(identity,indent=2))
requests=[]
mutex=threading.Lock()
stopped=False
watcher=None

class Product(http.server.BaseHTTPRequestHandler):
    protocol_version='HTTP/1.1'
    def do_GET(self):
        url=urllib.parse.urlsplit(self.path).path
        if not url.startswith('/EarForge/'):
            self.send_error(404);return
        rel=urllib.parse.unquote(url[len('/EarForge/'):]) or 'index.html'
        qa=self.server.server_port in (8767,8768)
        if qa and rel in ('qa-replay.html','qa-diagnostic.js'):
            if rel=='qa-replay.html':
                data=(root/'index.html').read_bytes().replace(b'<script src="./loader.js"', b'<script src="./qa-diagnostic.js"></script><script src="./loader.js"')
                mime='text/html;charset=utf-8'
            else:
                data=(root/'qa-ios/diagnostic.js').read_bytes();mime='application/javascript'
            self.send_response(200);self.send_header('Content-Type',mime);self.send_header('Content-Length',str(len(data)));self.end_headers();self.wfile.write(data);return
        if rel not in entries and rel!='INTEGRITE.json':
            self.send_error(404);return
        data=(root/rel).read_bytes()
        suffix=pathlib.Path(rel).suffix
        types={'.js':'application/javascript','.mjs':'application/javascript','.html':'text/html;charset=utf-8','.webmanifest':'application/manifest+json','.css':'text/css','.json':'application/json','.png':'image/png'}
        self.send_response(200);self.send_header('Content-Type',types.get(suffix,'application/octet-stream'))
        self.send_header('Content-Length',str(len(data)));self.send_header('Cache-Control','no-store');self.end_headers()
        with mutex:
            requests.append(rel)
            with (results/'requests.jsonl').open('a') as log: log.write(json.dumps({'time':time.time(),'port':self.server.server_port,'file':rel})+'\n')
        self.wfile.write(data)
    def do_POST(self):
        port=self.server.server_port
        if port not in (8767,8768) or self.path!='/EarForge/qa-observations':
            self.send_error(404);return
        body=self.rfile.read(min(65536,int(self.headers['Content-Length'])))
        event=json.loads(body)
        with mutex:
            with (results/f'diag-{port}.jsonl').open('a') as f:f.write(json.dumps(event)+'\n')
            if event.get('ready') or event.get('failed'):(results/f'diag-{port}-terminal').write_text(str(event.get('ready')))
        self.send_response(204);self.send_header('Content-Length','0');self.end_headers()
    def log_message(self,*args):pass

class Origin(http.server.ThreadingHTTPServer):
    daemon_threads=True
    request_queue_size=64
origin=Origin(('127.0.0.1',8765),Product)
tls=ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
tls_path=pathlib.Path(os.environ['TEST_TLS_DIR'])
tls.load_cert_chain(tls_path/'leaf.pem',tls_path/'leaf.key')
origin.socket=tls.wrap_socket(origin.socket,server_side=True,do_handshake_on_connect=False)
threading.Thread(target=origin.serve_forever,daemon=True).start()
class PriorTransport(Product):
    protocol_version='HTTP/1.0'
for diagnostic_port in (8767,8768):
    replay=Origin(('127.0.0.1',diagnostic_port),PriorTransport if diagnostic_port==8767 else Product)
    replay.socket=tls.wrap_socket(replay.socket,server_side=True,do_handshake_on_connect=diagnostic_port==8767)
    threading.Thread(target=replay.serve_forever,daemon=True).start()
class Control(http.server.BaseHTTPRequestHandler):
    def do_GET(self):
        global stopped,watcher
        route=urllib.parse.urlsplit(self.path).path
        if route=='/open':
            with (results/'simctl-open.log').open('ab') as output:
                subprocess.Popen(['xcrun','simctl','openurl',os.environ['SIM_ID'],'https://127.0.0.1:8765/EarForge/'],stdout=output,stderr=output)
            response='opened'
        elif route=='/mode':
            response=os.environ.get('QA_MODE','standard')
        elif route=='/watch':
            with (results/'watch.log').open('ab') as output:
                watcher=subprocess.Popen(['node','qa-ios/observe-storage.mjs','background'],stdout=output,stderr=output,env={**os.environ,'QA_INSPECT_MS':'90000'})
            response='watching'
        elif route in ('/inspect','/inspect-cold'):
            stage='before-stop' if route=='/inspect' else 'after-restart'
            with (results/'observer.log').open('ab') as output:
                disk=subprocess.Popen(['python3','qa-ios/storage-db.py',stage],stdout=output,stderr=output)
                if stage=='before-stop' and watcher is not None:
                    try:watcher.wait(timeout=55)
                    except subprocess.TimeoutExpired:watcher.terminate()
                    captured=results/'standalone-background.json'
                    if captured.is_file():(results/'standalone-before-stop.json').write_bytes(captured.read_bytes())
                else:
                    try:subprocess.run(['node','qa-ios/observe-storage.mjs',stage],stdout=output,stderr=output,timeout=55)
                    except subprocess.TimeoutExpired:pass
                try:disk.wait(timeout=16)
                except subprocess.TimeoutExpired:disk.terminate()
            response='observed'
        elif route=='/stop':
            if not stopped:
                origin.shutdown();origin.server_close();stopped=True
            try:
                with socket.create_connection(('127.0.0.1',8765),timeout=2):
                    raise RuntimeError('Origin still listening')
            except ConnectionRefusedError:
                pass
            with mutex: (results/'origin-stopped.json').write_text(json.dumps({'at':time.time(),'originClosed':True,'distinctFiles':sorted(set(requests))},indent=2))
            response='stopped'
        elif route=='/receipts':
            with mutex: response=json.dumps({'stopped':stopped,'files':len(set(requests))})
        else:
            self.send_error(404);return
        data=response.encode();self.send_response(200);self.send_header('Content-Length',str(len(data)));self.end_headers();self.wfile.write(data)
    def log_message(self,*args):pass
http.server.ThreadingHTTPServer(('127.0.0.1',8766),Control).serve_forever()
