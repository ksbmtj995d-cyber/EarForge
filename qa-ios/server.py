"""Immutable candidate on localhost. The separate control port closes the origin socket."""
import hashlib
import http.server
import json
import os
import pathlib
import re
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
clip_ready=threading.Event()
clip_lock=threading.Lock()
watch_generation=0
expected_paths={f[2:] for f in json.loads(re.search(r'(?m)^const ASSETS=(\[.*\]);', (root/'sw.js').read_text())[1])}
def observe_clip(sequence):
    for tick in range(45):
        with clip_lock:
            if watch_generation!=sequence:return
        stage=f'online-{sequence}-latest'
        try:
            subprocess.run(['python3','qa-ios/storage-db.py',stage],check=True,timeout=21)
            snapshot=json.loads((results/f'standalone-registrations-{stage}.json').read_bytes())
            webclips=[d for d in snapshot['databases'] if d['path'].startswith('Library/WebClips/') and '/ServiceWorkers/' in d['path']]
            ready=False;counts={}
            for d in webclips:
                prefix=d['path'].split('/Storage/')[0].lower()+'/storage/'
                entries=[x for k,x in snapshot['diskCacheURLMatchesByOwner'].items() if prefix in k]
                count=max([len(set(x)&expected_paths) for x in entries],default=0)
                counts[prefix]=count
                records=d['tables'].get('Records',{}).get('testOriginValues',[])
                if count==len(expected_paths) and any(x.get('scriptURL')=='https://127.0.0.1:8765/EarForge/sw.js' and x.get('scopeURL')=='/EarForge/' for x in records):ready=True
            with clip_lock:
                if watch_generation!=sequence:return
                with (results/'clip-progress.jsonl').open('a') as f:f.write(json.dumps({'time':time.time(),'sequence':sequence,'tick':tick,'workerDatabases':len(webclips),'ownedExpectedURLs':counts,'ready':ready})+'\n')
                if ready:clip_ready.set();return
        except Exception as e:
            with (results/'clip-progress.jsonl').open('a') as f:f.write(json.dumps({'time':time.time(),'sequence':sequence,'stage':stage,'error':str(e)})+'\n')
        time.sleep(2)
class Control(http.server.BaseHTTPRequestHandler):
    def do_GET(self):
        global stopped,watch_generation
        route=urllib.parse.urlsplit(self.path).path
        if route=='/open':
            with (results/'simctl-open.log').open('ab') as output:
                subprocess.Popen(['xcrun','simctl','openurl',os.environ['SIM_ID'],'https://127.0.0.1:8765/EarForge/'],stdout=output,stderr=output)
            response='opened'
        elif route in ('/watch-online-1','/watch-online-2'):
            seq=int(route[-1])
            with clip_lock:
                clip_ready.clear();watch_generation=seq
            threading.Thread(target=observe_clip,args=(seq,),daemon=True).start()
            response='watching'
        elif route=='/cache-state':
            response='ready' if clip_ready.is_set() else 'pending'
        elif route in ('/storage-before-stop','/storage-after-restart'):
            subprocess.run(['python3','qa-ios/storage-db.py',route.removeprefix('/storage-')],check=True,timeout=40)
            response='sampled'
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
