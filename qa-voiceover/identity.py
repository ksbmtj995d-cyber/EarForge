from pathlib import Path
import json, hashlib, os, subprocess
root=Path(__file__).resolve().parents[1]
h=lambda p: hashlib.sha256(p.read_bytes()).hexdigest()
product=root/'application'
m=product/'INTEGRITE.json'
expected='68ac0d904cecee6938d0f803bb529ba4fef16869525c9f439b1d3b1f0bd5ee98'
assert h(m)==expected
document=json.loads(m.read_bytes())
assert document['release']=='11.78.0'
for item in document['files']:
    f=product/item['path']
    assert f.stat().st_size==item['bytes'] and h(f)==item['sha256'], item['path']
receipt={'release':document['release'],'manifest':expected,'manifestMembers':len(document['files']),'runnerCommit':os.environ.get('GITHUB_SHA'),'run':os.environ.get('GITHUB_RUN_ID')}
receipt['productCommit']=subprocess.check_output(['git','-C',str(product),'rev-parse','HEAD'],text=True).strip()
receipt['tree']=subprocess.check_output(['git','-C',str(product),'rev-parse','HEAD^{tree}'],text=True).strip()
assert receipt['productCommit']=='84e30688e9cf2ef6b6db279a6393f2472194aab0' and receipt['tree']=='2ee5235895725c56d682e5e1cb0c1e4fedbfb5d6'
(root/'qa-voiceover/results/identity.json').write_text(json.dumps(receipt,indent=2))
print(receipt)
