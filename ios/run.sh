set -euo pipefail
mkdir -p evidence
xcodebuild -version > evidence/xcode-version.txt
xcrun simctl list -j devices available >evidence/simulators.json
export SIM_ID="$(python3 - <<'PY'
import json
j=json.load(open('evidence/simulators.json'))['devices'];v=[(k,x)for k,xs in j.items() for x in xs if 'SimRuntime.iOS-27' in k and x.get('isAvailable') and x['name']=='iPhone 18 Pro Max'];assert v,'iOS 27 unavailable';k,x=sorted(v,key=lambda t:(t[0],t[1]['name'].endswith(' Pro'),t[1]['name']))[-1];json.dump({'runtime':k,'model':x['name'],'udid':x['udid']},open('evidence/ios-environnement.json','w'));print(x['udid'])
PY
)"
xcrun simctl boot "$SIM_ID" || true
xcrun simctl bootstatus "$SIM_ID" -b
exec > >(tee -a evidence/preparation.log) 2>&1
set -x
for domain in com.apple.mobilesafari com.apple.WebKit.WebContent; do
  xcrun simctl spawn "$SIM_ID" defaults write "$domain" AllowRemoteAutomation -bool true || true
done
xcrun simctl spawn "$SIM_ID" defaults write com.apple.mobilesafari WebKitDeveloperExtras -bool true || true
xcrun simctl spawn "$SIM_ID" defaults write com.apple.mobilesafari WebKitWebInspectorEnabled -bool true || true
xcrun simctl spawn "$SIM_ID" defaults write com.apple.webinspectord RemoteAutomationEnabled -bool true || true
open -a "$(xcode-select -p)/Applications/Simulator.app" --args -CurrentDeviceUDID "$SIM_ID" || true
xcrun simctl launch "$SIM_ID" com.apple.mobilesafari || true
sudo safaridriver --enable || true
safaridriver -p 4444 > evidence/safaridriver.log 2>&1 &
driverpid=$!
for i in {1..35}; do if curl -fsS 'http://127.0.0.1:4444/status' > evidence/w3c-status.json; then break; fi; sleep 1; done
python3 ios/server.py > evidence/server.log 2>&1 &
pid=$!
trap 'kill "$pid" "$driverpid" 2>/dev/null || true' EXIT
for i in {1..20}; do curl -fsS http://127.0.0.1:8766/ready && break; sleep 1; done
(cd ios && xcodegen generate)
xcodebuild -project ios/EarForgeInstall.xcodeproj -scheme EarForgeInstall -destination "platform=iOS Simulator,id=$SIM_ID" -parallel-testing-enabled NO -resultBundlePath ios/VoiceOver.xcresult test CODE_SIGNING_ALLOWED=NO | tee evidence/xctest.log
