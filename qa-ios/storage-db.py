import json,os,pathlib,sqlite3,re,sys
root=pathlib.Path.home()/'Library/Developer/CoreSimulator/Devices'/os.environ['SIM_ID']/'data'; matches=[]; clips=[]; caches={}
expected=json.loads(re.search(r'const ASSETS=(\[[^\n]+?\]);',pathlib.Path('sw.js').read_text())[1]);expected=[name[2:] for name in expected]
def owner(p):
 for d in p.parents:
  meta=d/'.com.apple.mobile_container_manager.metadata.plist'
  if meta.is_file():
   try:return plistlib.loads(meta.read_bytes()).get('MCMMetadataIdentifier')
   except Exception:pass
 return None
import plistlib
for path,dirs,files in os.walk(root):
 p=pathlib.Path(path)
 if 'WebClips' in path and 'Info.plist' in files:
  try:
   info=plistlib.loads((p/'Info.plist').read_bytes()); selected={k:str(v) for k,v in info.items() if k in ('Title','URL','PageURL','FullScreen','Identifier','BundleIdentifier','ManifestURL','Scope','ApplicationName')}
   if 'EarForge' in str(selected):clips.append(selected)
  except Exception: pass
 if not any(k in path for k in ('WebKit','WebApp','WebsiteData','WebClips')):continue
 for n in files:
  if 'cachestorage' in path.lower() or 'cache_storage' in path.lower():
   f=p/n
   try:data=f.read_bytes() if f.stat().st_size<=2_000_000 else b''
   except OSError:continue
   for name in expected:
    url='https://127.0.0.1:8765/EarForge/'+name
    if any(url.encode(enc) in data for enc in ('utf8','utf-16-le','utf-16-be')):
     group=str(p).lower().split('cachestorage')[0];key=(owner(f) or 'unknown')+' '+group.replace(str(root).lower(),'');caches.setdefault(key,set()).add(name)
  if not n.lower().endswith(('.db','.sqlite','.sqlite3')):continue
  try:
   db=sqlite3.connect((p/n).as_uri()+'?mode=ro',uri=True,timeout=1);tables=[r[0] for r in db.execute("select name from sqlite_master where type='table'")];
   if 'serviceworker' not in n.lower() and not any('worker' in x.lower() or 'cachestor' in x.lower() for x in tables):continue
   item={'path':str((p/n).relative_to(root)),'owner':owner(p/n),'tables':{}} ;
   for table in tables:
    if not table.replace('_','').isalnum():continue
    cur=db.execute(f'SELECT * FROM "{table}" LIMIT 80');cols=[d[0] for d in cur.description];vals=[]
    for row in cur:
     texts={k:v[:500] for k,v in zip(cols,row) if isinstance(v,str) and ('127.0.0.1' in v or 'earforge' in v.lower())};
     if texts:vals.append(texts)
    item['tables'][table]={'count':db.execute(f'SELECT COUNT(*) FROM "{table}"').fetchone()[0],'testOriginValues':vals}
   matches.append(item)
  except Exception:pass
  finally:
   try:db.close()
   except Exception:pass
stage=sys.argv[1] if len(sys.argv)>1 else 'before-stop'
pathlib.Path('qa-ios/results/standalone-registrations-'+stage+'.json').write_text(json.dumps({'when':stage,'databases':matches,'webClips':clips,'diskCacheURLMatchesByOwner':{k:sorted(v) for k,v in caches.items()}},indent=2))
