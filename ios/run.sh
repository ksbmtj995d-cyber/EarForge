set -euo pipefail
mkdir -p evidence
xcodebuild -version > evidence/xcode-version.txt
xcrun simctl list -j devices available >evidence/simulators.json
export SIM_ID="$(python3 - <<'PY'
import json
j=json.load(open('evidence/simulators.json'))['devices'];v=[(k,x)for k,xs in j.items() for x in xs if 'SimRuntime.iOS-27' in k and x.get('isAvailable') and x['name'].startswith('iPhone')];assert v,'iOS 27 unavailable';k,x=sorted(v,key=lambda t:(t[0],t[1]['name'].endswith(' Pro'),t[1]['name']))[-1];json.dump({'runtime':k,'model':x['name'],'udid':x['udid']},open('evidence/ios-environnement.json','w'));print(x['udid'])
PY
)"
xcrun simctl boot "$SIM_ID" || true
xcrun simctl bootstatus "$SIM_ID" -b
python3 ios/server.py > evidence/server.log 2>&1 &
pid=$!
trap 'kill "$pid" 2>/dev/null || true' EXIT
for i in {1..20}; do curl -fsS http://127.0.0.1:8766/ready && break; sleep 1; done
(cd ios && xcodegen generate)
xcodebuild -project ios/EarForgeInstall.xcodeproj -scheme EarForgeInstall -destination "platform=iOS Simulator,id=$SIM_ID" -parallel-testing-enabled NO -resultBundlePath ios/VoiceOver.xcresult test CODE_SIGNING_ALLOWED=NO | tee evidence/xctest.log
