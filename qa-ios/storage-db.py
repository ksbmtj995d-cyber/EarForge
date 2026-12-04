import json,os,pathlib,sqlite3,datetime
root=pathlib.Path.home()/'Library/Developer/CoreSimulator/Devices'/os.environ['SIM_ID']/'data'; matches=[]; clips=[]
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
  if not n.lower().endswith(('.db','.sqlite','.sqlite3')):continue
  try:
   db=sqlite3.connect((p/n).as_uri()+'?mode=ro',uri=True,timeout=1);tables=[r[0] for r in db.execute("select name from sqlite_master where type='table'")];
   if 'serviceworker' not in n.lower() and not any('worker' in x.lower() or 'cachestor' in x.lower() for x in tables):continue
   item={'path':str((p/n).relative_to(root)),'tables':{}};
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
pathlib.Path('qa-ios/results/standalone-registrations.json').write_text(json.dumps({'when':'before origin shutdown','databases':matches,'webClips':clips},indent=2))
