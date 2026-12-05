from pathlib import Path
import json, hashlib, os, subprocess
root=Path(__file__).resolve().parents[1]
h=lambda p: hashlib.sha256(p.read_bytes()).hexdigest()
product=root/'application'
m=product/'INTEGRITE.json'
expected='99d7e843ef2e50d18c7d737f24e5c7e7139273c4e1d4dd9c2504f7986f041d21'
assert h(m)==expected
document=json.loads(m.read_bytes())
assert document['release']=='11.78.0'
for item in document['files']:
    f=product/item['path']
    assert f.stat().st_size==item['bytes'] and h(f)==item['sha256'], item['path']
receipt={'release':document['release'],'manifest':expected,'manifestMembers':len(document['files']),'runnerCommit':os.environ.get('GITHUB_SHA'),'run':os.environ.get('GITHUB_RUN_ID')}
receipt['productCommit']=subprocess.check_output(['git','-C',str(product),'rev-parse','HEAD'],text=True).strip()
receipt['tree']=subprocess.check_output(['git','-C',str(product),'rev-parse','HEAD^{tree}'],text=True).strip()
assert receipt['productCommit']=='2348c6fb43df5f8d291db843378ea39be6c0aebb' and receipt['tree']=='4ae62ab9b4fdeec9e680042779e22a21246d29cd'
(root/'qa-voiceover/results/identity.json').write_text(json.dumps(receipt,indent=2))
print(receipt)
