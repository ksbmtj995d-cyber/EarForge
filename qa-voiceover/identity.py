from pathlib import Path
import json, hashlib, os
root=Path(__file__).resolve().parents[1]
h=lambda p: hashlib.sha256(p.read_bytes()).hexdigest()
m=root/'INTEGRITE.json'
expected='e67c08451772ba9eb975fc219980f328551bc31ace56f857056adc02b2a5666b'
assert h(m)==expected
document=json.loads(m.read_bytes())
assert document['release']=='11.68.0'
for item in document['files']:
    f=root/item['path']
    assert f.stat().st_size==item['bytes'] and h(f)==item['sha256'], item['path']
receipt={'release':document['release'],'manifest':expected,'manifestMembers':len(document['files']),'runnerCommit':os.environ.get('GITHUB_SHA'),'run':os.environ.get('GITHUB_RUN_ID')}
(root/'qa-voiceover/results/identity.json').write_text(json.dumps(receipt,indent=2))
print(receipt)
