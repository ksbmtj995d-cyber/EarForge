#!/bin/bash
set -euo pipefail
mkdir -p qa-ios/results
qa_xcode=$(python3 - <<'PYX'
from pathlib import Path
import re
entries=[]
for x in Path('/Applications').glob('Xcode_*.app'):
 m=re.fullmatch(r'Xcode_(\d+(?:\.\d+)*)\.app',x.name)
 if m:entries.append((tuple(map(int,m[1].split('.'))),x))
if entries: print(str(max(entries)[1]/'Contents/Developer'))
PYX
)
if [[ -n "$qa_xcode" ]]; then export DEVELOPER_DIR="$qa_xcode"; fi
xcodebuild -version >qa-ios/results/xcode.txt
xcrun simctl list -j devices available >qa-ios/results/devices.json
SIM_ID=$(python3 - <<'PY'
import json,re,os
j=json.load(open('qa-ios/results/devices.json'))
def version(key):return tuple(map(int,re.search(r'iOS-([0-9-]+)',key)[1].split('-')))
devices=[(version(k),r['name'],r['udid']) for k,rows in j['devices'].items() if re.search(r'iOS-[0-9-]+$',k) for r in rows if r.get('isAvailable') and r['name'].startswith('iPhone')]
assert devices,'No iPhone simulator in the selected Xcode'
target=tuple(map(int,os.environ['QA_IOS_RUNTIME'].split('.')))
devices=[dev for dev in devices if dev[0]==target]
assert devices,'The stated simulator runtime is unavailable'
winner=max(devices,key=lambda x:(x[0],x[1].endswith(' Pro'),x[1]))
json.dump({'runtime':winner[0],'model':winner[1],'udid':winner[2]},open('qa-ios/results/simulator.json','w'))
print(winner[2])
PY
)
export SIM_ID
qa_inspector_home=$(mktemp -d)
export QA_INSPECTOR_HOME="$qa_inspector_home"
python3 - <<'PY_INSPECTOR'
import urllib.request,tarfile,io,hashlib,base64,pathlib,os
url='https://registry.npmjs.org/inspect-webkit/-/inspect-webkit-0.0.6.tgz'
blob=urllib.request.urlopen(url,timeout=60).read()
assert base64.b64encode(hashlib.sha512(blob).digest()).decode()=='6Qh20JsGU6oKxE3MlBJxKJ033kVoGgUQTukTkP2K3SuB0jndKNEuuU07e7y/3u/sbGHb4AIwH6RLzZI+dmLylg=='
with tarfile.open(fileobj=io.BytesIO(blob)) as t:(pathlib.Path(os.environ['QA_INSPECTOR_HOME'])/'inspect.mjs').write_bytes(t.extractfile('package/dist/cli.js').read())
PY_INSPECTOR
xcrun simctl boot "$SIM_ID" || xcrun simctl bootstatus "$SIM_ID" -b
xcrun simctl bootstatus "$SIM_ID" -b
if [[ "${QA_MODE:-}" == "restore" ]]; then
 xcrun simctl shutdown "$SIM_ID"
 python3 qa-ios/restore-clip.py restore
 xcrun simctl boot "$SIM_ID"
 xcrun simctl bootstatus "$SIM_ID" -b
fi
xcrun simctl spawn "$SIM_ID" defaults write NSGlobalDomain AppleLanguages -array en-US
xcrun simctl spawn "$SIM_ID" defaults write NSGlobalDomain AppleLocale -string en_US
xcrun simctl spawn "$SIM_ID" defaults write com.apple.mobilesafari WebKitScriptDebuggingEnabled -bool true
xcrun simctl spawn "$SIM_ID" defaults write com.apple.mobilesafari WebKitDeveloperExtrasEnabledPreferenceKey -bool true
xcrun simctl spawn "$SIM_ID" defaults write com.apple.webinspectord RemoteInspectionEnabled -bool true
node "$QA_INSPECTOR_HOME/inspect.mjs" --port 9222 >qa-ios/results/inspector-bridge.log 2>&1 &
qa_bridge=$!
TEST_TLS_DIR=$(mktemp -d)
export TEST_TLS_DIR
cat >"$TEST_TLS_DIR/root.conf" <<'CERT'
[req]
distinguished_name=dn
x509_extensions=ca
prompt=no
[dn]
CN=EarForge Simulator Fixture CA
[ca]
basicConstraints=critical,CA:TRUE
keyUsage=critical,keyCertSign,cRLSign
subjectKeyIdentifier=hash
CERT
cat >"$TEST_TLS_DIR/leaf.conf" <<'CERT'
basicConstraints=critical,CA:FALSE
subjectAltName=DNS:localhost,IP:127.0.0.1
extendedKeyUsage=serverAuth
keyUsage=critical,digitalSignature,keyEncipherment
CERT
openssl req -new -x509 -sha256 -newkey rsa:2048 -nodes -days 2 -config "$TEST_TLS_DIR/root.conf" -keyout "$TEST_TLS_DIR/root.key" -out "$TEST_TLS_DIR/root.pem" 2>/dev/null
openssl req -new -sha256 -newkey rsa:2048 -nodes -subj "/CN=localhost" -keyout "$TEST_TLS_DIR/leaf.key" -out "$TEST_TLS_DIR/leaf.csr" 2>/dev/null
openssl x509 -req -sha256 -days 2 -in "$TEST_TLS_DIR/leaf.csr" -CA "$TEST_TLS_DIR/root.pem" -CAkey "$TEST_TLS_DIR/root.key" -CAcreateserial -extfile "$TEST_TLS_DIR/leaf.conf" -out "$TEST_TLS_DIR/leaf.pem" 2>/dev/null
openssl x509 -in "$TEST_TLS_DIR/root.pem" -outform DER -out "$TEST_TLS_DIR/root.cer"
xcrun simctl keychain "$SIM_ID" add-root-cert "$TEST_TLS_DIR/root.cer"
python3 qa-ios/server.py >qa-ios/results/server.log 2>&1 &
qa_server=$!
finish() {
  if [[ "${QA_MODE:-}" == "seed" ]]; then
    python3 qa-ios/restore-clip.py capture || true
  elif [[ "${QA_MODE:-}" == "restore" ]]; then
    QA_INSPECT_MS=6000 node qa-ios/observe-storage.mjs at-exit || true
    python3 qa-ios/storage-db.py at-exit || true
  elif [[ "$QA_IOS_RUNTIME" == "26.2" ]]; then
    for port in 8767 8768; do
      xcrun simctl openurl "$SIM_ID" "https://127.0.0.1:$port/EarForge/qa-replay.html" || true
      for _ in {1..65}; do
        [[ -f "qa-ios/results/diag-$port-terminal" ]] && break
        sleep 1
      done
    done
  fi
  kill "$qa_server" "$qa_bridge" 2>/dev/null || true
}
trap finish EXIT
for _ in {1..30}; do curl -fsS http://127.0.0.1:8766/receipts && break; sleep 1; done
if [[ "${QA_MODE:-}" != 'restore' ]]; then
    xcrun simctl openurl "$SIM_ID" https://127.0.0.1:8765/EarForge/ >qa-ios/results/prewarm.log 2>&1 &
fi
(cd qa-ios && xcodegen generate)
xcodebuild -project qa-ios/EarForgeInstall.xcodeproj -scheme EarForgeInstall -destination "platform=iOS Simulator,id=$SIM_ID" -parallel-testing-enabled NO -resultBundlePath qa-ios/results/Install.xcresult test CODE_SIGNING_ALLOWED=NO | tee qa-ios/results/xctest.log
if [[ "${QA_MODE:-}" == "seed" || "${QA_MODE:-}" == "restore" ]]; then exit 0;fi
python3 - <<'PY'
import json,pathlib,subprocess,os,plistlib
p=pathlib.Path('qa-ios/results')
result=json.loads(subprocess.check_output(['xcrun','xcresulttool','get','test-results','summary','--path',str(p/'Install.xcresult')]))
(p/'test-summary.json').write_text(json.dumps(result,indent=2))
assert result['passedTests']==1 and result['failedTests']==0 and result['skippedTests']==0,result
server=json.loads((p/'origin-stopped.json').read_bytes());assert server['originClosed']
lib=pathlib.Path.home()/'Library/Developer/CoreSimulator/Devices'/os.environ['SIM_ID']/'data'
clips=[]
for f in (lib/'Library/WebClips').glob('*.webclip/Info.plist'):
 try: raw=plistlib.loads(f.read_bytes())
 except Exception: continue
 if '8765/EarForge/' in str(raw):clips.append({k:v for k,v in raw.items() if k in ['Title','URL','FullScreen','WebClipStatusBarStyle','ApplicationName','PageURL','IsAppBound']})
report={'status':'PASS','identity':json.loads((p/'identity.json').read_bytes()),'simulator':json.loads((p/'simulator.json').read_bytes()),'tests':result,'productOriginClosed':True,'clipRecords':clips,'scope':'Simulator iPhone. Native Safari share sheet and SpringBoard icon. System Web.app opened twice; exact version read online and after Web.app termination and product origin shutdown. No general cellular, Wi-Fi, physical iPhone, VoiceOver, or optional piano bank certification.'}
(p/'verification.json').write_text(json.dumps(report,indent=2))
PY
