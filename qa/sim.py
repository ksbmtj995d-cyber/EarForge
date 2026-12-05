import json,subprocess,os,sys,time
from pathlib import Path
out=Path('results');out.mkdir(exist_ok=True);j=json.loads(subprocess.check_output(['xcrun','simctl','list','-j','devices','available']));devices=j['devices'];key=next((k for k in devices if k.endswith('iOS-18-6')),None)
if not key:raise SystemExit('Runtimes disponibles: '+str(list(devices)))
types=json.loads(subprocess.check_output(['xcrun','simctl','list','-j','devicetypes']))['devicetypes'];xs=[x for x in types if x['name']=='iPad mini (5th generation)']
candidates=[x for x in devices[key] if x.get('isAvailable') and x['name'].startswith('iPad')]
info={'runtime':key,'existing':[x['name']for x in candidates],'mini5Type':[x['name']for x in xs]};udid=None
if xs:
 try:
  udid=subprocess.check_output(['xcrun','simctl','create','EarForge iPad mini 768',xs[0]['identifier'],key],text=True,stderr=subprocess.STDOUT).strip()
  info['model']='iPad mini (5th generation)'
 except subprocess.CalledProcessError as error:info['createError']=error.output
if not udid:
 if not candidates:candidates=[x for x in devices[key] if x.get('isAvailable') and x['name'].startswith('iPhone')]
 device=candidates[0];udid=device['udid'];info['model']=device['name']
info['udid']=udid
(out/'simulator.json').write_text(json.dumps(info,indent=2))
subprocess.run(['xcrun','simctl','boot',udid],check=False,stdout=subprocess.DEVNULL);subprocess.run(['xcrun','simctl','bootstatus',udid,'-b'],check=True,stdout=subprocess.DEVNULL)
for domain in ['com.apple.mobilesafari','com.apple.WebKit.WebContent']:
 subprocess.run(['xcrun','simctl','spawn',udid,'defaults','write',domain,'AllowRemoteAutomation','-bool','true'],check=False)
for domain,key in [('com.apple.mobilesafari','WebKitDeveloperExtras'),('com.apple.mobilesafari','WebKitWebInspectorEnabled'),('com.apple.webinspectord','RemoteAutomationEnabled')]:
 subprocess.run(['xcrun','simctl','spawn',udid,'defaults','write',domain,key,'-bool','true'],check=False)
subprocess.run(['open','-a','Simulator','--args','-CurrentDeviceUDID',udid],check=False)
subprocess.run(['xcrun','simctl','launch',udid,'com.apple.mobilesafari'],check=False)
subprocess.run(['xcrun','simctl','openurl',udid,'about:blank'],check=False)
time.sleep(8)
with open(os.environ['GITHUB_ENV'],'a') as f:f.write('QA_UDID='+udid+'\n')
