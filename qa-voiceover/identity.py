from pathlib import Path
import json, hashlib, os, subprocess
root=Path(__file__).resolve().parents[1]
h=lambda p: hashlib.sha256(p.read_bytes()).hexdigest()
product=root/'application'
m=product/'INTEGRITE.json'
expected='c35c3d637d1ec7573187160c29f925726fa4b7c066e05393017c26498167bd90'
assert h(m)==expected
document=json.loads(m.read_bytes())
assert document['release']=='11.78.0'
for item in document['files']:
    f=product/item['path']
    assert f.stat().st_size==item['bytes'] and h(f)==item['sha256'], item['path']
receipt={'release':document['release'],'manifest':expected,'manifestMembers':len(document['files']),'runnerCommit':os.environ.get('GITHUB_SHA'),'run':os.environ.get('GITHUB_RUN_ID')}
receipt['productCommit']=subprocess.check_output(['git','-C',str(product),'rev-parse','HEAD'],text=True).strip()
receipt['tree']=subprocess.check_output(['git','-C',str(product),'rev-parse','HEAD^{tree}'],text=True).strip()
assert receipt['productCommit']=='da5d45920ddb9c4bab0be067c370b75c5f7894b1' and receipt['tree']=='e7025399965eccbb56f394f57d3dc501d12c475b'
(root/'qa-voiceover/results/identity.json').write_text(json.dumps(receipt,indent=2))
print(receipt)
