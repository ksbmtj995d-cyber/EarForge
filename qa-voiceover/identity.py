from pathlib import Path
import json, hashlib, os, subprocess
root=Path(__file__).resolve().parents[1]
h=lambda p: hashlib.sha256(p.read_bytes()).hexdigest()
product=root/'application'
m=product/'INTEGRITE.json'
expected='c87e6be1d38263c3b66e5f2340144a45b82b7e0dd474d9d902ea505ba5631f6b'
assert h(m)==expected
document=json.loads(m.read_bytes())
assert document['release']=='11.77.0'
for item in document['files']:
    f=product/item['path']
    assert f.stat().st_size==item['bytes'] and h(f)==item['sha256'], item['path']
receipt={'release':document['release'],'manifest':expected,'manifestMembers':len(document['files']),'runnerCommit':os.environ.get('GITHUB_SHA'),'run':os.environ.get('GITHUB_RUN_ID')}
receipt['productCommit']=subprocess.check_output(['git','-C',str(product),'rev-parse','HEAD'],text=True).strip()
receipt['tree']=subprocess.check_output(['git','-C',str(product),'rev-parse','HEAD^{tree}'],text=True).strip()
assert receipt['productCommit']=='fe680e13ef887a16eabd68e82a44311af00cf15d' and receipt['tree']=='9e25183a1f6fdb7bca98026396b44b5abec5423b'
(root/'qa-voiceover/results/identity.json').write_text(json.dumps(receipt,indent=2))
print(receipt)
