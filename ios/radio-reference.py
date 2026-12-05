from pathlib import Path
import hashlib,json,subprocess
p=Path('ancienne');sha=lambda b:hashlib.sha256(b).hexdigest();git=lambda rev:subprocess.check_output(['git','-C',str(p),'rev-parse',rev],text=True).strip()
commit=git('HEAD');tree=git('HEAD^{tree}');man=sha((p/'INTEGRITE.json').read_bytes())
assert commit=='d79471886ebfb2a773ea99245079e6988d7b60f8' and tree=='66aa78d4501d4932a90393671680c7ca0a366988' and man=='52ea5599052ec299223d518dce5f43a9ee836cf21d5c958428f8ed9a4961a70e'
fs=json.loads((p/'INTEGRITE.json').read_bytes())['files']
for f in fs:
 b=(p/f['path']).read_bytes();assert len(b)==f['bytes'] and sha(b)==f['sha256']
Path('evidence/radio-reference.json').write_text(json.dumps({'commit':commit,'tree':tree,'manifest':man,'fichiers':len(fs)}))
