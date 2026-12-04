from pathlib import Path
import json, hashlib, os
root=Path(__file__).resolve().parents[1]
h=lambda p: hashlib.sha256(p.read_bytes()).hexdigest()
m=root/'INTEGRITE.json'
expected='24e4b14c7d648554e6ee133c60b8659fd0225f47ec2ea6822be60840f61aff0f'
assert h(m)==expected
document=json.loads(m.read_bytes())
assert document['release']=='11.67.0'
for item in document['files']:
    f=root/item['path']
    assert f.stat().st_size==item['bytes'] and h(f)==item['sha256'], item['path']
receipt={'release':document['release'],'manifest':expected,'manifestMembers':len(document['files']),'runnerCommit':os.environ.get('GITHUB_SHA'),'run':os.environ.get('GITHUB_RUN_ID')}
(root/'qa-voiceover/results/identity.json').write_text(json.dumps(receipt,indent=2))
print(receipt)
