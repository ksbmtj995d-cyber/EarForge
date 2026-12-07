"""Exercise the already public EarForge distribution in Mobile Safari (iOS Simulator)."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import subprocess
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Event, Thread
from urllib.parse import urlsplit

HARNESS = r'''<!doctype html><html lang="fr"><meta charset="utf-8"><title>Qualification Safari iOS</title>
<p id="step">Ouverture de l’application publiée.</p><iframe id="site" title="EarForge" src="/index.html" style="width:95vw;height:75vh"></iframe>
<script>
const began=Date.now(), result={status:'FAIL', platform:navigator.platform, ua:navigator.userAgent, stages:[]};
const check=(test,message)=>{if(!test)throw Error(message);};
const wait=async(fn,deadline=30000)=>{const end=Date.now()+deadline;while(Date.now()<end){const v=fn();if(v)return v;await new Promise(resolve=>setTimeout(resolve,125));}throw Error('Échéance à '+result.stages.at(-1));};
const mark=async name=>{result.stages.push(name);document.querySelector('#step').textContent=name;await fetch('/qa/step',{method:'POST',body:name});};
const digest=async data=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data)),b=>b.toString(16).padStart(2,'0')).join('');
(async()=>{
  const frame=document.querySelector('iframe'),win=frame.contentWindow,doc=()=>win.document;
  await mark('Ouverture');await wait(()=>doc().querySelector('#plus')&&win.EarForgeAudio);
  result.version=win.EarForgeRelease.version;
  result.manifest=await digest(await(await fetch('/INTEGRITE.json')).arrayBuffer());
  doc().querySelector('#plus').click();await wait(()=>doc().querySelector('#plus-vocal'));
  const original=win.EarForgeAudio.mp3DownloadControl;let plan;
  win.EarForgeAudio.mp3DownloadControl=opts=>original({...opts,getPlan(...args){const p=opts.getPlan(...args);if(opts.label==='Exporter toute la séance en MP3')plan=p;return p;}});
  doc().querySelector('#plus-vocal').click();await wait(()=>doc().querySelector('#vocal-focus'));
  function select(id,value){const e=doc().querySelector('#'+id);e.value=value;e.dispatchEvent(new win.Event('change',{bubbles:true}));check(e.value===value,id);}
  select('vocal-focus','warmup');select('vocal-style','acoustic');select('vocal-minutes','5');select('vocal-low','60');select('vocal-high','67');
  const box=doc().querySelector('#vocal-setup-export'),button=box.querySelector('button'),live=box.querySelector('[role=status]');
  check(button.textContent==='Exporter toute la séance en MP3','nom du bouton');
  const offered=new Map(),makeUrl=win.URL.createObjectURL.bind(win.URL);
  win.URL.createObjectURL=blob=>{const url=makeUrl(blob);if(blob instanceof win.Blob)offered.set(url,blob);return url;};
  const anchor=box.querySelector('a');anchor.addEventListener('click',e=>{e.preventDefault();},{once:true});
  await mark('Export de la séance');button.focus();button.click();
  const href=await wait(()=>{if(!anchor.hidden&&anchor.href.startsWith('blob:'))return anchor.href;if(!button.disabled&&live.textContent&&!live.textContent.includes('prêt'))throw Error(live.textContent);},330000);
  result.link=anchor.download;result.focus=doc().activeElement.textContent;result.statusText=live.textContent;check(/\.mp3$/i.test(result.link),'nom de fichier');
  check(plan&&plan.phases.length>=2,'plan vocal');result.planned=plan.duration;result.blocks=plan.phases.map(p=>({time:p.time,duration:p.duration}));
  await mark('Décodage MP3');const source=offered.get(href);check(source instanceof win.Blob,'objet offert par le lien');const bytes=await source.arrayBuffer();result.bytes=bytes.byteLength;result.sha256=await digest(bytes);
  await fetch('/qa/audio',{method:'POST',body:bytes});const context=new win.OfflineAudioContext(2,128,44100),pcm=await context.decodeAudioData(bytes);
  result.seconds=pcm.duration;result.channels=pcm.numberOfChannels;result.rate=pcm.sampleRate;
  check(result.channels===2&&result.rate===44100&&Math.abs(pcm.duration-plan.duration)<2,'durée et canaux');
  result.rms=result.blocks.map(b=>Array.from({length:pcm.numberOfChannels},(_,i)=>{const x=pcm.getChannelData(i);let n=0,e=0;for(let t=Math.ceil(b.time*pcm.sampleRate);t<Math.floor((b.time+b.duration)*pcm.sampleRate);t+=16){e+=x[t]*x[t];n++;}return Math.sqrt(e/n);}));
  check(result.rms.every(b=>b.length===2&&Math.min(...b)>.0001),'bloc vide');result.status='PASS';
})().catch(e=>{result.error=String(e);}).finally(async()=>{result.elapsedMs=Date.now()-began;await fetch('/qa/result',{method:'POST',body:JSON.stringify(result)});});
</script></html>'''

def run(*cmd):
    return subprocess.check_output(cmd, text=True).strip()

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('site',type=Path)
    parser.add_argument('output',type=Path)
    a=parser.parse_args()
    site=a.site.resolve()
    output=a.output.resolve()
    output.mkdir(parents=True,exist_ok=True)
    done=Event()
    opened=Event()
    class Handler(SimpleHTTPRequestHandler):
        def __init__(self,*args,**kwargs):
            super().__init__(*args,directory=str(site),**kwargs)
        def do_GET(self):
            if urlsplit(self.path).path!='/qa/open':
                return super().do_GET()
            self.send_response(200);self.send_header('Content-type','text/html; charset=utf-8');self.end_headers();self.wfile.write(HARNESS.encode())
            opened.set()
        def do_POST(self):
            name={'/qa/step':'step','/qa/result':'result.json','/qa/audio':'seance.mp3'}.get(self.path)
            n=int(self.headers.get('Content-Length','0'))
            if not name or not 0<n<=16_000_000:
                return self.send_error(400)
            data=self.rfile.read(n)
            (output/name).write_bytes(data)
            self.send_response(204);self.end_headers()
            print('Safari',name,n,data.decode()[:500] if name!='seance.mp3' else hashlib.sha256(data).hexdigest(),flush=True)
            if name=='result.json': done.set()
    devices=json.loads(run('xcrun','simctl','list','devices','available','--json'))['devices']
    def version(runtime):
        return tuple(map(int,runtime.rsplit('iOS-',1)[1].split('-')))
    chosen=next((dict(device,runtime=runtime) for runtime in sorted((r for r in devices if 'iOS-' in r),key=version,reverse=True) for device in devices[runtime] if device['name'].startswith('iPhone') and device['isAvailable']),None)
    if chosen is None: raise RuntimeError('Aucun simulateur iPhone disponible')
    udid=chosen['udid']
    if chosen['state']!='Booted': subprocess.run(['xcrun','simctl','boot',udid],check=True)
    subprocess.run(['xcrun','simctl','bootstatus',udid,'-b'],check=True,timeout=220)
    manifest=hashlib.sha256((site/'INTEGRITE.json').read_bytes()).hexdigest()
    runInfo=dict(device=chosen, xcode=run('xcodebuild','-version'), macos=run('sw_vers','-productVersion'), siteCommit=run('git','-C',str(site),'rev-parse','HEAD'), manifest=manifest, run=os.environ.get('GITHUB_RUN_ID'), method='Mobile Safari installé, interactions DOM automatisées, URL du MP3 proposé relue puis décodée. Aucun geste tactile ou lecteur vocal humain.')
    (output/'environment.json').write_text(json.dumps(runInfo,indent=2))
    print('SIMULATOR_ENVIRONMENT '+json.dumps(runInfo),flush=True)
    server=ThreadingHTTPServer(('127.0.0.1',0),Handler)
    Thread(target=server.serve_forever,daemon=True).start()
    try:
        url=f'http://127.0.0.1:{server.server_port}/qa/open'
        for attempt in range(1,4):
            if opened.is_set():
                break
            proc=subprocess.run(['xcrun','simctl','openurl',udid,url],check=False)
            print('Ouverture Safari',attempt,'code simctl',proc.returncode,flush=True)
            if opened.wait(25):
                break
        else:
            raise RuntimeError('Aucune requête HTTP de Mobile Safari après trois ouvertures')
        if not done.wait(510):
            subprocess.run(['xcrun','simctl','io',udid,'screenshot',str(output/'timeout.png')],check=False)
            raise RuntimeError('Safari n’a pas rendu de résultat avant échéance')
        result=json.loads((output/'result.json').read_bytes())
        print('SAFARI_RESULT '+json.dumps(result),flush=True)
        assert result['status']=='PASS',result
        assert 'iPhone' in result['ua'] and 'Safari/' in result['ua']
        assert result['manifest']==manifest
        assert result['version']==json.loads((site/'release.json').read_bytes())['version']
        mp3=output/'seance.mp3'
        assert mp3.stat().st_size==result['bytes'] and hashlib.sha256(mp3.read_bytes()).hexdigest()==result['sha256']
    finally:
        server.shutdown()

if __name__=='__main__': main()
