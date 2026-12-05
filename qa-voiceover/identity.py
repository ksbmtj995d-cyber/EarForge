from pathlib import Path
import json, hashlib, os, subprocess
root=Path(__file__).resolve().parents[1]
h=lambda p: hashlib.sha256(p.read_bytes()).hexdigest()
product=root/'application'
m=product/'INTEGRITE.json'
expected='387738aea31d28ac3ce7fa74eb59b8efe0f1175657a414f7bc187ba05043618c'
assert h(m)==expected
document=json.loads(m.read_bytes())
assert document['release']=='11.78.0'
for item in document['files']:
    f=product/item['path']
    assert f.stat().st_size==item['bytes'] and h(f)==item['sha256'], item['path']
receipt={'release':document['release'],'manifest':expected,'manifestMembers':len(document['files']),'runnerCommit':os.environ.get('GITHUB_SHA'),'run':os.environ.get('GITHUB_RUN_ID')}
receipt['productCommit']=subprocess.check_output(['git','-C',str(product),'rev-parse','HEAD'],text=True).strip()
receipt['tree']=subprocess.check_output(['git','-C',str(product),'rev-parse','HEAD^{tree}'],text=True).strip()
assert receipt['productCommit']=='c54cb43f0bd9cd910318a03c788a684272e3a01d' and receipt['tree']=='94ca11cf70050602454e2c2b0fc4391702251013'
(root/'qa-voiceover/results/identity.json').write_text(json.dumps(receipt,indent=2))
print(receipt)
