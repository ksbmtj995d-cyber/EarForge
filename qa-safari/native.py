"""Native Safari WebDriver, with the exact public build served unchanged on loopback."""
import base64
import functools
import hashlib
import http.server
import json
import os
import pathlib
import subprocess
import sys
import threading
import time
import urllib.error
import urllib.request

ROOT=pathlib.Path(__file__).resolve().parents[1]
PRODUCT=ROOT/'application'
RESULT=ROOT/'qa-safari/results'
RESULT.mkdir(exist_ok=True)
RECEIPT=RESULT/'safari-macos.json'
MANIFEST_SHA='328d469af116d35642289e157f219a8b7ec705d9a9ceac0c56e8ef9f91ab2bee'
VERSION='11.78.0'
def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()
def wire(method,path,data=None):
    request=urllib.request.Request('http://127.0.0.1:4444'+path,method=method,
        headers={'Content-Type':'application/json'},data=None if data is None else json.dumps(data).encode())
    try:
        with urllib.request.urlopen(request,timeout=18) as response:
            reply=json.load(response)
    except urllib.error.HTTPError as error:
        raise RuntimeError(error.read().decode(errors='replace')) from error
    return reply['value']
def eventually(fn,seconds=90):
    deadline=time.monotonic()+seconds
    last=None
    while time.monotonic()<deadline:
        try:
            result=fn()
            if result:return result
        except Exception as exc:last=str(exc)
        time.sleep(.3)
    raise TimeoutError(last or str(fn))
def midi_witness():
    events=bytes([0,255,89,2,255,0,0,176,64,127,0,144,70,96,0,153,63,90,24,137,63,0,72,128,70,0,96,176,64,0,0,255,47,0])
    return bytes.fromhex('4d54686400000006000000010060')+b'MTrk'+len(events).to_bytes(4,'big')+events
result={'status':'FAIL','release':VERSION,'qaCommit':os.environ.get('GITHUB_SHA'),'checks':[]}
session=None
try:
    manifest=json.loads((PRODUCT/'INTEGRITE.json').read_bytes())
    assert manifest['release']==VERSION and digest(PRODUCT/'INTEGRITE.json')==MANIFEST_SHA
    for item in manifest['files']:
        path=PRODUCT/item['path']
        assert path.stat().st_size==item['bytes'] and digest(path)==item['sha256'],item['path']
    result['productCommit']=subprocess.check_output(['git','-C',str(PRODUCT),'rev-parse','HEAD'],text=True).strip()
    result['tree']=subprocess.check_output(['git','-C',str(PRODUCT),'rev-parse','HEAD^{tree}'],text=True).strip()
    assert result['productCommit']=='61871e848c99f288e738bc02f086d24b0976dbf5' and result['tree']=='b64a4c5e4eca28f6dfad5244c7933b335acb8bc6'
    result['manifestSHA256']=MANIFEST_SHA
    result['macOS']=subprocess.check_output(['sw_vers'],text=True)
    handler=functools.partial(http.server.SimpleHTTPRequestHandler,directory=str(PRODUCT))
    with http.server.ThreadingHTTPServer(('127.0.0.1',0),handler) as server:
        threading.Thread(target=server.serve_forever,daemon=True).start()
        root=f'http://127.0.0.1:{server.server_port}/'
        result['driverReady']=eventually(lambda:wire('GET','/status')['ready'],20)
        created=wire('POST','/session',{'capabilities':{'alwaysMatch':{'browserName':'safari'}}})
        sid=created['sessionId']; session='/session/'+sid;result['capabilities']=created['capabilities']
        def js(code,*args):
            return wire('POST',session+'/execute/sync',{'script':code,'args':args})
        wire('POST',session+'/url',{'url':root})
        eventually(lambda:js("return document.querySelector('#plus') && globalThis.EarForgeRelease?.version"))
        assert js('return EarForgeRelease.version')==VERSION
        js("document.querySelector('#plus').click()")
        eventually(lambda:js("return !!document.querySelector('#plus-score')"))
        js("document.querySelector('#plus-score').click()")
        eventually(lambda:js("return !!document.querySelector('#score-fichier-musicxml')"))
        midi=midi_witness()
        encoded=base64.b64encode(midi).decode()
        result['midiSHA256']=hashlib.sha256(midi).hexdigest()
        js("""const bytes=Uint8Array.from(atob(arguments[0]),c=>c.charCodeAt(0));
            const file=new File([bytes],'f-major-pedal-and-conga.mid',{type:'audio/midi'});
            const t=new DataTransfer();t.items.add(file);
            const input=document.querySelector('#score-fichier-musicxml');input.files=t.files;
            input.dispatchEvent(new Event('change',{bubbles:true}));
            EarForgeScoreImport.load(file).then(s=>{
                const plan=EarForgeScorePlayer.compile(s);
                window.qualificationScore={events:plan.events.map(e=>[e.kind,e.pitch,e.duration,e.instrument]),
                    xml:s.transcribedXML.includes('release="96"'),valid:s.validation.ok};
            }).catch(reason=>{window.qualificationScore={error:String(reason)};});""",encoded)
        measured=eventually(lambda:js('return window.qualificationScore||null'))
        result['score']=measured
        assert measured['xml'] and measured['valid'] and measured['events'][0][1:3]==[70,1]
        assert len(measured['events'])==2 and measured['events'][1][3]=='congaHigh'
        transcript=eventually(lambda:js("return document.querySelector('#score-transcript')?.innerText||''"))
        assert 'si bémol' in transcript.lower() and 'conga' in transcript.lower(),transcript
        result['transcription']=transcript
        assert js("return !document.querySelector('#score-export-xml').disabled")
        js("document.querySelector('#score-play-measure').click()")
        eventually(lambda:js("return document.querySelector('#score-stop')?.getAttribute('aria-disabled')==='false'"))
        js("document.querySelector('#score-stop').click()")
        result['checks']=['release and every asset verified','native Safari opened partition reader','minor/major signature spelling','two source attacks','CC64-duration playback','General MIDI conga','written transcription export available','transport start and stop']
        new_tempo=js("""const note='<note><pitch><step>C</step><octave>4</octave></pitch><duration>1</duration></note>';
            const rows=[[60],[999]].map((row,i)=>'<measure number="'+(i+1)+'"><attributes><divisions>1</divisions></attributes><sound tempo="'+row[0]+'"/>'+note+'</measure>').join('');
            const raw='<score-partwise><part-list><score-part id="p"><part-name>Piano</part-name></score-part></part-list><part id="p">'+rows+'</part></score-partwise>';
            const s=EarForgeScoreModel.parse(raw),p=EarForgeScorePlayer.compile(s,{from:0,to:0});
            let refusal=false;try{EarForgeScorePlayer.compile(s);}catch(e){refusal=/hors plage/.test(e.message);}
            return {selectedDuration:p.duration,events:p.events.length,refusal};""")
        assert new_tempo=={'selectedDuration':1,'events':1,'refusal':True},new_tempo
        result['tempoSelection77']=new_tempo
        result['checks'].append('selected measure and whole-score tempo limits')
        # Each controller ends the same notes at a different beat under damper.
        timings={}
        for controller in [120,121,123]:
            events=[0,176,64,127,0,144,60,90,24,128,60,0,24,176,controller,0,48,176,64,0,0,255,47,0]
            payload=bytes.fromhex('4d54686400000006000000010060')+b'MTrk'+len(events).to_bytes(4,'big')+bytes(events)
            js("""window.modeTiming=null;const b=Uint8Array.from(atob(arguments[0]),c=>c.charCodeAt(0));
                EarForgeScoreImport.load(new File([b],'controle.mid')).then(score=>{
                  const a=EarForgeScorePlayer.compile(score),b=EarForgeScorePlayer.compile(score,{tempo:240});
                  window.modeTiming=[a.events[0].duration,b.events[0].duration];
                }).catch(e=>{window.modeTiming={error:String(e)};});""",base64.b64encode(payload).decode())
            timings[str(controller)]=eventually(lambda:js('return window.modeTiming;'))
        assert timings=={'120':[.25,.125],'121':[.25,.125],'123':[.5,.25]},timings
        result['channelModes78']=timings
        result['checks'].append('three channel modes with damper at two tempi')
        result['status']='PASS'
except Exception as exc:
    result['error']=repr(exc)
    raise
finally:
    if session:
        try:wire('DELETE',session)
        except Exception:pass
    RECEIPT.write_text(json.dumps(result,ensure_ascii=False,indent=2))
    print('EARFORGE_NATIVE_SAFARI '+json.dumps(result,ensure_ascii=False))
