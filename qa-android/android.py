"""Qualify installation with native Android input, then relaunch without the original server."""
from pathlib import Path
from datetime import datetime, timezone
import hashlib
import http.server
import json
import re
import subprocess
import sys
import threading
import time
import xml.etree.ElementTree as ET

root, identity, out = map(lambda x:Path(x).resolve(),sys.argv[1:])
candidate=json.loads(identity.read_bytes())
base='http://localhost:8765/EarForge/'
chrome='com.android.chrome'
receipt={'schema':'earforge.android-install.v1','status':'INCONCLUSIVE','candidate':candidate,'base':base,'gestures':[]}
harness=Path(__file__).resolve().parent
server=None

def check(value,detail):
    if not value: raise RuntimeError(detail)

def save():
    (out/'report.json').write_text(json.dumps(receipt,ensure_ascii=False,indent=2)+'\n')

def adb(*args,required=True,timeout=20):
    p=subprocess.run(['adb',*map(str,args)],capture_output=True,timeout=timeout)
    if required and p.returncode: raise RuntimeError(p.stderr.decode(errors='replace')[-1100:])
    return p.stdout.decode(errors='replace').strip()

def shell(*args,**kwargs):
    return adb('shell',*args,**kwargs)

def ui():
    deadline=time.monotonic()+45
    attempt=0
    destination='/sdcard/earforge-ui.xml'
    while time.monotonic()<deadline:
        attempt+=1
        try:
            shell('rm','-f',destination,required=False)
            options=['--compressed'] if attempt%2 else []
            log=shell('uiautomator','dump',*options,destination,required=False,timeout=18)
            raw=adb('exec-out','cat',destination,required=False,timeout=5)
            tree=ET.fromstring(raw)
            if tree.tag=='hierarchy' and len(tree):
                if attempt>1:receipt.setdefault('hierarchyRetries',[]).append(attempt)
                return tree
        except (ET.ParseError,subprocess.TimeoutExpired):
            pass
        time.sleep(.7)
    raise RuntimeError('Aucune hiérarchie UI Android lisible dans le délai de 45 secondes.')


def attrs(el):
    return [el.get(k,'').strip() for k in ('text','content-desc','resource-id')]

def find(screen,patterns,package=None):
    for pattern in patterns:
        for n in screen.iter('node'):
            if package and n.get('package')!=package:continue
            if any(re.search(pattern,s,re.I) for s in attrs(n)) and n.get('enabled')=='true':
                m=re.fullmatch(r'\[(\d+),(\d+)\]\[(\d+),(\d+)\]',n.get('bounds',''))
                if m and int(m[3])>int(m[1]) and int(m[4])>int(m[2]):return n,m
    return None

def tap(match):
    n,m=match
    shell('input','tap',(int(m[1])+int(m[3]))//2,(int(m[2])+int(m[4]))//2)
    receipt['gestures'].append({'label':attrs(n),'package':n.get('package'),'bounds':n.get('bounds')});save()
    time.sleep(.8)

def state(stage):
    p=subprocess.run(['node',str(harness/'state.mjs'),base,stage],capture_output=True,text=True,timeout=12)
    return json.loads(p.stdout) if p.returncode==0 and p.stdout.strip() else {}

def await_app(stage,limit=70):
    deadline=time.monotonic()+limit;last={};refreshed=False
    while time.monotonic()<deadline:
        last=state(stage)
        if last.get('version')==candidate['version'] and last.get('ready') and last.get('visible')=='visible' and last.get('controller')==base+'sw.js':
            return last
        if stage=='online' and last.get('registration')=='activated' and not last.get('controller') and not refreshed:
            state('refresh')
            refreshed=True
            receipt['onlineRefreshAfterFirstActivation']=True
            save()
        time.sleep(1)
    raise RuntimeError('Application sans preuve de version, accueil et service worker. '+str(last))

def report_ui(tag,screen=None):
    if screen is None: screen=ui()
    (out/(tag+'.xml')).write_bytes(ET.tostring(screen,encoding='utf-8'))
    (out/(tag+'.png')).write_bytes(subprocess.check_output(['adb','exec-out','screencap','-p'],timeout=10))

def packages():
    return sorted(v.removeprefix('package:') for v in shell('pm','list','packages').splitlines() if v.startswith('package:'))

def pinned():
    return shell('cmd','shortcut','get-shortcuts','--user','0','--flags','2',chrome,required=False)

def install(prefer_shortcut=False):
    deadline=time.monotonic()+95; opened=False;selected=False
    receipt.setdefault('installationMenuAttempts',[]).append('shortcut' if prefer_shortcut else 'default')
    while time.monotonic()<deadline:
        x=ui()
        if not opened:
            action=find(x,[r'^More options$',r':id/menu_button$'],chrome)
            if action:tap(action);opened=True;continue
        if opened and not selected:
            action=find(x,[r'^Install app$',r'^Add to Home screen$',r':id/add_to_homescreen_id$'])
            if action:report_ui('install-menu',x);tap(action);selected=True;continue
        if selected:
            options=[r'^Create shortcut$',r'^Add automatically$',r'^Add to home screen$',r'^Add$',r'^Create$']
            if not prefer_shortcut:options.insert(0,r'^Install$')
            action=find(x,options)
            if action:tap(action);continue
            delta=set(packages())-set(receipt['packagesBefore'])
            pin=pinned()
            if any(k.startswith('org.chromium.webapk.') for k in delta) or ('EarForge' in pin and pin!=receipt['pinnedBefore']):break
            if time.monotonic()>deadline-28 and not find(x,[r'^Install$',r'^Add automatically$',r'^Add$']):
                # Some launchers expose only the icon. Confirm by opening that icon below.
                break
        time.sleep(.7)
    check(selected,'Le menu de Chrome ne proposait aucune installation Android détectable.')

def launcher(launch=True):
    shell('input','keyevent','KEYCODE_HOME');time.sleep(2)
    home=shell('cmd','package','resolve-activity','--brief','-a','android.intent.action.MAIN','-c','android.intent.category.HOME').splitlines()[-1].split('/')[0]
    receipt['launcherPackage']=home;check(bool(re.fullmatch(r'[\w.]+',home)),'Lanceur Android indéterminé.')
    x=ui();report_ui('launcher-home',x)
    icon=find(x,[r'^EarForge(?:\b|$)'],home)
    if not icon:
        resolution=re.findall(r'(\d+)x(\d+)',shell('wm','size'))
        check(resolution,'Dimensions de l’émulateur absentes.')
        width,height=map(int,resolution[-1])
        shell('input','swipe',width//2,height*8//10,width//2,height//5,370);time.sleep(1)
        x=ui();report_ui('launcher-drawer',x);icon=find(x,[r'^EarForge(?:\b|$)'],home)
    if not icon:
        # Pixel Launcher may place a pinned shortcut on the next home page.
        shell('input','keyevent','KEYCODE_HOME');time.sleep(1);width,height=map(int,re.findall(r'(\d+)x(\d+)',shell('wm','size'))[-1])
        for _ in range(2):
            shell('input','swipe',width*8//10,height//2,width//6,height//2,380);time.sleep(.7);x=ui()
            icon=find(x,[r'^EarForge(?:\b|$)'],home)
            if icon:break
    if not icon:
        if launch:raise RuntimeError('Aucune icône EarForge dans la hiérarchie du lanceur Android.')
        return False
    report_ui('launcher-icon' if launch else 'installed-icon',x)
    if launch:tap(icon)
    return True

try:
    out.mkdir(exist_ok=True)
    receipt['image']=shell('getprop','ro.build.fingerprint')
    receipt['sdk']=shell('getprop','ro.build.version.sdk');check(receipt['sdk']=='35','Image Android inattendue.')
    check(shell('pm','path','com.android.vending').startswith('package:'),'Image Google Play requise.')
    check(shell('pm','path',chrome).startswith('package:'),'Chrome manque sur cette image Google Play.')
    version=re.search(r'versionName=([^\s]+)',shell('dumpsys','package',chrome));check(version,'Version de Chrome absente.')
    receipt['chrome']=version[1]
    require_hash=hashlib.sha256((root/'INTEGRITE.json').read_bytes()).hexdigest()
    check(require_hash==candidate['manifest'] and json.loads((root/'release.json').read_bytes())['version']==candidate['version'],'Identité publique incorrecte.')
    check(subprocess.check_output(['git','-C',str(root),'rev-parse','HEAD'],text=True).strip()==candidate['commit'],'Commit de l’application différent.')
    class Handler(http.server.SimpleHTTPRequestHandler):
        def translate_path(self,url):
            if not url.split('?',1)[0].startswith('/EarForge/'):return str(root/'_unavailable_')
            return super().translate_path(url.removeprefix('/EarForge'))
        def __init__(self,*a,**kw):super().__init__(*a,directory=str(root),**kw)
        def log_message(self,*args):pass
    server=http.server.ThreadingHTTPServer(('127.0.0.1',8765),Handler)
    threading.Thread(target=server.serve_forever,daemon=True).start()
    adb('reverse','tcp:8765','tcp:8765');adb('forward','tcp:19222','localabstract:chrome_devtools_remote')
    receipt['packagesBefore']=packages();receipt['pinnedBefore']=pinned();save()
    shell('am','start','-a','android.intent.action.VIEW','-d',base,'-p',chrome)
    # Handle only known first-run choices. No account or credentials are required.
    for _ in range(18):
        if state('online').get('ready'):break
        x=ui();button=find(x,[r'^Use without an account$',r'^Use Chrome without an account$',r'^Accept & continue$',r'^No thanks$',r'^Got it$',r'^Continue without an account$',r'^Don.t allow$',r'^Not now$'])
        if button:tap(button)
        else:time.sleep(1)
    receipt['online']=await_app('online');check(receipt['online']['secure'],'Le contexte local ne permet pas l’installation.');save()
    install()
    if not launcher(launch=False):
        shell('am','start','-a','android.intent.action.VIEW','-d',base,'-p',chrome)
        await_app('online')
        install(prefer_shortcut=True)
        check(launcher(launch=False),'Les deux tentatives natives ont laissé le lanceur sans icône EarForge détectable.')
    shell('input','keyevent','KEYCODE_HOME');time.sleep(2)
    receipt['newPackages']=sorted(set(packages())-set(receipt['packagesBefore']))
    webapks=[x for x in receipt['newPackages'] if x.startswith('org.chromium.webapk.')]
    receipt['pinnedAfter']=pinned()
    for pkg in webapks:
        (out/(pkg+'.txt')).write_text(shell('dumpsys','package',pkg))
        shell('am','force-stop',pkg)
    shell('am','force-stop',chrome)
    server.shutdown();server.server_close();server=None;adb('reverse','--remove','tcp:8765')
    shell('svc','wifi','disable');shell('svc','data','disable')
    receipt['originStopped']=True;save();launcher()
    receipt['cold']=await_app('cold',65)
    check(receipt['cold'].get('originReachable') is False,'La requête de contrôle vers le serveur a encore abouti.')
    inventory=json.loads((root/'INTEGRITE.json').read_bytes())['files']
    files={r['path']:r for r in inventory}
    check(len(files)==len(inventory)==50 and 'sw.js' in files,'Inventaire public incomplet.')
    for name,item in files.items():
        content=(root/name).read_bytes()
        check(len(content)==item['bytes'] and hashlib.sha256(content).hexdigest()==item['sha256'],'Projection publique modifiée : '+name)
    receipt['verifiedManifestFiles']=len(files)
    worker=(root/'sw.js').read_text()
    assets=json.loads(re.search(r'^const ASSETS=(.+);$',worker,re.MULTILINE)[1])
    expected_paths=sorted(set(files)-{'sw.js'})
    check(sorted(assets)==sorted('./'+name for name in expected_paths),'Inventaire du précache incorrect.')
    receipt['precachePaths']=expected_paths
    expected={base+name:(files[name]['bytes'],files[name]['sha256']) for name in expected_paths}
    cached = receipt['cold']['cachedFiles']
    actual = {row['url']: (row['bytes'],row['sha256']) for row in cached}
    check(bool(actual) and len(actual)==len(cached) and actual==expected,'Le cache hors connexion diffère du candidat octet par octet.')
    receipt['cold']['verifiedFiles']=len(cached)
    receipt['cold']['verifiedBytes']=sum(size for size,_ in actual.values())
    activities=shell('dumpsys','activity','activities')
    (out/'android-activities.txt').write_text(activities)
    if len(webapks)==1:
        resolved=shell('cmd','package','resolve-activity','--brief','-a','android.intent.action.MAIN','-c','android.intent.category.LAUNCHER',webapks[0])
        receipt['webApkLauncher']=resolved
        check(webapks[0]+'/' in resolved,'Le nouveau paquet WebAPK manque de point d’entrée dans le lanceur.')
        check(webapks[0] in activities and receipt['cold'].get('standalone'),'L’activité Android et le mode autonome ne correspondent pas au WebAPK candidat.')
        receipt['launcherKind']='WEBAPK'
    elif not webapks and receipt['pinnedBefore']!=receipt['pinnedAfter'] and 'EarForge' in receipt['pinnedAfter']:
        receipt['launcherKind']='ANDROID_PINNED_SHORTCUT'
    else:receipt['launcherKind']='LAUNCHER_ENTRY_KIND_UNDETERMINED'
    report_ui('offline-app')
    key=state('accompaniment').get('accompaniment',{})
    check(key.get('count')==12 and key.get('label')=='do dièse' and 'do dièse mineur' in key.get('summary',''),'Échec de choix de tonique sur Android hors connexion : '+str(key))
    receipt['offlineAccompaniment']=key
    text=state('score').get('dictation','').lower()
    check(all(word in text for word in ('marimba','ensemble, do quatre','charleston fermé','huit frappes en croches')) and 'canal' not in text,'Échec de dictée MIDI depuis le cache Android : '+text[:600])
    receipt['offlineScore']={'format':'MIDI','attacks':11,'transcript':text}
    report_ui('offline-score');receipt['status']='PASS';save()
except Exception as exc:
    receipt['reason']=str(exc)
    try:report_ui('last-visible-state')
    except Exception:pass
    save();raise
finally:
    if server:server.shutdown();server.server_close()
    receipt['finished']=datetime.now(timezone.utc).isoformat();save()
