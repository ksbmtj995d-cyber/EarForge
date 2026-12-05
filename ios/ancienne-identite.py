from pathlib import Path
import hashlib,json,subprocess
p=Path('ancienne');sha=lambda b:hashlib.sha256(b).hexdigest();git=lambda rev:subprocess.check_output(['git','-C',str(p),'rev-parse',rev],text=True).strip()
commit=git('HEAD');tree=git('HEAD^{tree}');man=sha((p/'INTEGRITE.json').read_bytes())
assert commit=='e2ab06b4e404a98534d01c96ec173c975d74e4fa' and tree=='977dcf5c6a78512db01900e5a1e43d22aecfa7b4' and man=='b5385ca3a6a87efebd878a430f8dd9da1402dce6100730fc7fd340c6edf85dd2'
fs=json.loads((p/'INTEGRITE.json').read_bytes())['files']
for f in fs:
 b=(p/f['path']).read_bytes();assert len(b)==f['bytes'] and sha(b)==f['sha256']
Path('evidence/ancienne-identite.json').write_text(json.dumps({'commit':commit,'tree':tree,'manifest':man,'fichiers':len(fs)}))
