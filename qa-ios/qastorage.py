import json,sqlite3,time,hashlib,os
from pathlib import Path
def decode(value):
 if isinstance(value,str):return value,'sqlite-text'
 if not isinstance(value,bytes):raise ValueError('value')
 for encoding in ('utf8','utf-16le','utf-16be'):
  try:
   s=value.decode(encoding);d=json.loads(s)
   if isinstance(d,dict) and 'settings' in d:return s,encoding
  except (ValueError,UnicodeError):pass
 raise ValueError('encodage')
def inspect(path):
 with sqlite3.connect(path.as_uri()+'?mode=ro',uri=True,timeout=.5) as db:
  db.execute('pragma query_only=ON')
  tab=db.execute("select name from sqlite_master where lower(name)='itemtable'").fetchone()
  if not tab:return None
  r=db.execute("select value from ItemTable where key=?",('earforge.state.12',)).fetchone()
  if not r:return None
  s,encoding=decode(r[0]);return s,encoding
def capture(data,out,label):
 result={'stage':label,'probes':[]};deadline=time.monotonic()+7
 while True:
  found=[]
  for folder,_,files in os.walk(data/'Containers'):
   for f in files:
    n=f.lower()
    if not (n.endswith('.localstorage') or n in ('localstorage.sqlite3','localstorage.sqlite','localstorage.db')):continue
    p=Path(folder)/f
    try:r=inspect(p)
    except (OSError,sqlite3.Error,ValueError):continue
    if r:
     s,enc=r;v=json.loads(s);raw=s.encode()
     found.append({'path':str(p.relative_to(data)),'encoding':enc,'length':len(raw),'sha256':hashlib.sha256(raw).hexdigest(),'mode':v['settings'].get('practiceMode'),'minutes':v['settings'].get('practiceMinutes'),'text':s})
  result['probes'].append([{k:v for k,v in f.items() if k!='text'}for f in found]);hashes={f['sha256']for f in found}
  if label=='initial' or found or time.monotonic()>=deadline:break
  time.sleep(.3)
 assert len(hashes)<=1,'Écritures concurrentes divergentes lors de la lecture'
 if found:(out/(label+'.utf8.json')).write_bytes(found[0]['text'].encode())
 (out/(label+'.observation.json')).write_text(json.dumps(result,indent=2))
