"""Capture one real simulated web clip and restore it into an otherwise fresh simulator."""
import hashlib,json,os,pathlib,plistlib,shutil,sys,time
from pathlib import Path
base=Path.home()/'Library/Developer/CoreSimulator/Devices'/os.environ['SIM_ID']/'data'; seed=Path('qa-ios/native-clip');seed.mkdir(exist_ok=True);dest=Path('qa-ios/results');dest.mkdir(exist_ok=True)
clips=base/'Library/WebClips';icon=base/'Library/SpringBoard/IconState.plist';mode=sys.argv[1];get=lambda p:plistlib.loads(p.read_bytes());sha=lambda b:hashlib.sha256(b).hexdigest()
def walk(x):
 if isinstance(x,str):yield x
 elif isinstance(x,list):
  for v in x:yield from walk(v)
 elif isinstance(x,dict):
  for v in x.values():yield from walk(v)
if mode=='capture':
 deadline=time.monotonic()+65;clip=None
 while time.monotonic()<deadline and clip is None:
  for candidate in clips.glob('*.webclip'):
   try:info=get(candidate/'Info.plist')
   except (OSError,ValueError):continue
   if info.get('URL')=='https://127.0.0.1:8765/EarForge/' and info.get('Title')=='EarForge' and info.get('FullScreen') is True:clip=candidate;break
  if not clip:time.sleep(.5)
 assert clip,'Native WebClip missing';copy=seed/clip.name;copy.mkdir(exist_ok=True)
 for name in ('Info.plist','icon.png','ApplicationManifest'):shutil.copyfile(clip/name,copy/name)
 ids=[]
 for _ in range(10):
  try:ids=[v for v in walk(get(icon)) if clip.stem.lower() in v.lower()]
  except (OSError,ValueError):pass
  if ids:break
  time.sleep(1)
 report={'phase':'capture','clipDirectory':clip.name,'nativeValues':{k:info.get(k) for k in ('URL','Title','FullScreen','WebClipStatusBarStyle')},'iconLayoutIdentifiers':ids,'files':{str(p.relative_to(copy)):sha(p.read_bytes()) for p in copy.rglob('*') if p.is_file()}};(seed/'template.json').write_text(json.dumps(report,indent=2));(dest/'clip-capture.json').write_text(json.dumps(report,indent=2));print(report)
else:
 report=json.loads((seed/'template.json').read_bytes());source=seed/report['clipDirectory'];clips.mkdir(exist_ok=True,parents=True);target=clips/source.name
 assert not target.exists(),'Target simulator already has this web clip';shutil.copytree(source,target);assert all(sha((target/n).read_bytes())==h for n,h in report['files'].items()); st=get(icon) if icon.exists() else {}; entries=st.get('iconLists');ids=report['iconLayoutIdentifiers'];edited=False
 if isinstance(entries,list) and entries and ids and not any(i in set(walk(st)) for i in ids):
  pages=[row for row in entries if isinstance(row,list)];
  if pages:pages[-1].append(ids[0]);icon.write_bytes(plistlib.dumps(st,fmt=plistlib.FMT_BINARY));edited=True
 report={**report,'phase':'restore','targetUDID':os.environ['SIM_ID'],'originalClipDirectoryBytesVerified':True,'targetHomeLayoutAmended':edited,'targetIconStateKeys':list(st)};(dest/'clip-restore.json').write_text(json.dumps(report,indent=2));print(report)
