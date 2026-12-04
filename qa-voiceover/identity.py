from pathlib import Path
import json, hashlib, os
root=Path(__file__).resolve().parents[1]
h=lambda p: hashlib.sha256(p.read_bytes()).hexdigest()
m=root/'INTEGRITE.json'
expected='15156f206cc14414412294c4f7105322c37961d10d8e27d446e370b5a8231117'
assert h(m)==expected
document=json.loads(m.read_bytes())
assert document['release']=='11.68.0'
for item in document['files']:
    f=root/item['path']
    assert f.stat().st_size==item['bytes'] and h(f)==item['sha256'], item['path']
receipt={'release':document['release'],'manifest':expected,'manifestMembers':len(document['files']),'runnerCommit':os.environ.get('GITHUB_SHA'),'run':os.environ.get('GITHUB_RUN_ID')}
(root/'qa-voiceover/results/identity.json').write_text(json.dumps(receipt,indent=2))
print(receipt)
