from pathlib import Path
import hashlib,json,subprocess,sys,os
base=Path(__file__).resolve().parent;product=base/'application';c=json.loads((base/'candidate.json').read_text());h=lambda d:hashlib.sha256(d).hexdigest()
for key,rev in [('commit','HEAD'),('tree','HEAD^{tree}')]:assert subprocess.check_output(['git','-C',str(product),'rev-parse',rev],text=True).strip()==c[key]
def blob(n):return subprocess.check_output(['git','-C',str(product),'cat-file','blob','HEAD:'+n])
manifest=blob('INTEGRITE.json');assert h(manifest)==c['manifest'];items=json.loads(manifest);assert items['release']==c['version']
for x in items['files']:
 b=blob(x['path']);assert len(b)==x['bytes'] and h(b)==x['sha256']
 if os.name!='nt':assert (product/x['path']).read_bytes()==b
receipt={**c,'run':os.environ['GITHUB_RUN_ID'],'qualificationCommit':os.environ['GITHUB_SHA'],'filesVerified':len(items['files'])};out=base/'evidence';out.mkdir(exist_ok=True);(out/'identity.json').write_text(json.dumps(receipt,indent=2)+'\n')
