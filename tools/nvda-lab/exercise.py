"""Execute a keyboard journey in Edge with the official NVDA on a Windows desktop."""
import ctypes
from ctypes import wintypes
import hashlib
import json
import os
import re
import sys
import subprocess
import threading
import time
import traceback
import unicodedata
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright


def folded(text):
    return "".join(c for c in unicodedata.normalize("NFD", text.lower()) if not unicodedata.combining(c))


def run():
    base = Path(os.environ["RUNNER_TEMP"]) / "earforge-nvda"
    log = base / "speech.log"
    out = base / "report.json"
    report = {"status": "FAIL", "actions": [], "speechCheckpoints": []}
    root = Path.cwd()
    site = root if (root / "release.json").is_file() else root / "public"
    # Windows checkouts can translate LF into CRLF. Serve the immutable Git objects,
    # and check the published manifest before attempting any assistive interaction.
    prefix = "" if site == root else "public/"
    def git_blob(path):
        return subprocess.check_output(["git", "cat-file", "blob", f"HEAD:{prefix}{path}"])
    manifest_bytes = git_blob("INTEGRITE.json")
    manifest = json.loads(manifest_bytes)
    site = base / "served" / "EarForge"
    site.mkdir(parents=True)
    (site / "INTEGRITE.json").write_bytes(manifest_bytes)
    # A single git process transports the entire manifest in its public order.
    with subprocess.Popen(["git", "cat-file", "--batch"], stdin=subprocess.PIPE, stdout=subprocess.PIPE) as git:
        for row in manifest["files"]:
            name = row["path"]
            target = site / name
            if Path(name).is_absolute() or ".." in Path(name).parts:
                raise AssertionError("Invalid public path")
            git.stdin.write(f"HEAD:{prefix}{name}\n".encode("utf-8"))
            git.stdin.flush()
            header = git.stdout.readline().split()
            if len(header) != 3 or header[1] != b"blob":
                raise AssertionError("Git blob missing: " + name)
            size = int(header[2])
            raw = git.stdout.read(size)
            if git.stdout.read(1) != b"\n" or size != row["bytes"] or hashlib.sha256(raw).hexdigest() != row["sha256"]:
                raise AssertionError("Published bytes differ: " + name)
            target.parent.mkdir(exist_ok=True, parents=True)
            target.write_bytes(raw)
        git.stdin.close()
        if git.wait(timeout=5):
            raise AssertionError("Failed to read immutable Git objects")
    release = json.loads((site / "release.json").read_text(encoding="utf-8"))
    report["version"] = release["version"]
    report["releaseSha256"] = hashlib.sha256((site / "release.json").read_bytes()).hexdigest()
    report["publicManifestSha256"] = hashlib.sha256((site / "INTEGRITE.json").read_bytes()).hexdigest()
    if report["version"] != "11.70.0" or report["publicManifestSha256"] != "a59699fb81edca8509d600700ea04ed595a9624e8299ff16eb865c62f7d07883":
        raise AssertionError("Unexpected version or manifest")
    commit = subprocess.check_output(["git","rev-parse","HEAD"],text=True).strip()
    if commit != "e9dd88fa9119e3929720f3c3685504a1a9447bf0" or commit != os.environ["EARFORGE_CANDIDATE"]:
        raise AssertionError("The application checkout does not match the candidate")
    report["testedCommit"] = commit
    report["filesVerified"] = len(manifest["files"])
    report["input"] = "Operating-system keyboard events on the foreground Edge window"
    report["speechSource"] = "Official NVDA speech.speech.speak, level IO Speaking sequences"
    report["identity"] = json.loads((base / "identity.json").read_text(encoding="utf-8-sig"))
    class QualificationServer(ThreadingHTTPServer):
        request_queue_size = 128

    class PublicAssets(SimpleHTTPRequestHandler):
        protocol_version = "HTTP/1.1"
        extensions_map = {**SimpleHTTPRequestHandler.extensions_map, ".mjs":"text/javascript", ".js":"text/javascript", ".webmanifest":"application/manifest+json"}

    server = QualificationServer(("127.0.0.1", 0), partial(PublicAssets, directory=str(site.parent)))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    user32 = ctypes.windll.user32
    user32.GetForegroundWindow.restype = wintypes.HWND
    user32.GetWindowThreadProcessId.argtypes = [wintypes.HWND, ctypes.POINTER(wintypes.DWORD)]
    kernel32 = ctypes.windll.kernel32
    kernel32.OpenProcess.restype = wintypes.HANDLE
    kernel32.OpenProcess.argtypes = [wintypes.DWORD, wintypes.BOOL, wintypes.DWORD]
    kernel32.QueryFullProcessImageNameW.argtypes = [wintypes.HANDLE, wintypes.DWORD, wintypes.LPWSTR, ctypes.POINTER(wintypes.DWORD)]
    kernel32.CloseHandle.argtypes = [wintypes.HANDLE]
    ctrl, insert, tab, enter = 0x11, 0x2D, 0x09, 0x0D

    def send(*keys):
        if not owns_keyboard() and foreground() == "Translate page from French?" and owns_keyboard(require_application_title=False):
            # Some managed Windows images still offer the Edge translation bubble.
            # Escape it as a user would and require the app to have regained foreground.
            user32.keybd_event(0x1B, 0, 0, 0)
            user32.keybd_event(0x1B, 0, 2, 0)
            time.sleep(.4)
            report["actions"].append({"action":"dismiss Edge translation bubble"})
        if not owns_keyboard():
            raise RuntimeError("The Edge test window does not own the keyboard: " + foreground())
        for vk in keys:
            user32.keybd_event(vk, 0, 1 if vk in (insert, 0x26, 0x28) else 0, 0)
            time.sleep(.045)
        for vk in reversed(keys):
            user32.keybd_event(vk, 0, 3 if vk in (insert, 0x26, 0x28) else 2, 0)
            time.sleep(.045)

    def foreground():
        buf = ctypes.create_unicode_buffer(512)
        user32.GetWindowTextW(user32.GetForegroundWindow(), buf, len(buf))
        return buf.value

    def owns_keyboard(*, require_application_title=True):
        pid = wintypes.DWORD()
        hwnd = user32.GetForegroundWindow()
        user32.GetWindowThreadProcessId(hwnd, ctypes.byref(pid))
        handle = kernel32.OpenProcess(0x1000, False, pid.value)
        if not handle:
            return False
        try:
            size = wintypes.DWORD(2048)
            image = ctypes.create_unicode_buffer(size.value)
            ok = kernel32.QueryFullProcessImageNameW(handle, 0, image, ctypes.byref(size))
            return bool(ok and Path(image.value).name.casefold() == "msedge.exe" and (not require_application_title or "earforge" in foreground().casefold()))
        finally:
            kernel32.CloseHandle(handle)

    def offset():
        return log.stat().st_size

    def spoken_since(position):
        with log.open("rb") as stream:
            stream.seek(position)
            data = stream.read().decode("utf-8", errors="replace")
        return [line.strip()[len("Speaking "):] for line in data.splitlines()
                if line.strip().startswith("Speaking ")]

    def hear(stage, position, word, mode="automatic", seconds=12, required=True):
        limit = time.monotonic() + seconds
        while True:
            phrases = spoken_since(position)
            if folded(word) in folded(" ".join(phrases)):
                report["speechCheckpoints"].append(dict(stage=stage, mode=mode, expected=word,
                                                         matched=True, phrases=phrases))
                return
            if time.monotonic() > limit:
                report["speechCheckpoints"].append(dict(stage=stage, mode=mode, expected=word,
                                                         matched=False, phrases=phrases))
                if not required:
                    return
                raise AssertionError(f"NVDA did not speak {word!r} during {stage}. Received {phrases[-6:]}")
            time.sleep(.15)

    def tab_to(page, selector):
        visited = []
        for _ in range(100):
            relation = page.evaluate("""s => {
                const destination = document.querySelector(s), current = document.activeElement;
                if (!destination) return 'missing';
                if (current === destination) return 'reached';
                if (!current || current === document.body) return 'forward';
                return current.compareDocumentPosition(destination) & Node.DOCUMENT_POSITION_PRECEDING
                    ? 'backward' : 'forward';
            }""", selector)
            if relation == "missing":
                raise AssertionError("Control not present: " + selector)
            if relation == "reached":
                report["actions"].append(dict(action="navigate", selector=selector, keys=visited))
                return
            if relation == "backward":
                send(0x10, tab)
            else:
                send(tab)
            page.wait_for_timeout(120)
            active = page.evaluate("() => document.activeElement?.id || document.activeElement?.tagName || ''")
            visited.append(("Shift+Tab" if relation == "backward" else "Tab", active))
            if len(visited) > 12 and len(set(visited[-12:])) == 1:
                break
        raise AssertionError(f"Could not reach {selector} using Tab or Shift+Tab. Last controls {visited[-20:]}")

    last_focus_report = 0.0
    def focus_name(page, selector, expected):
        nonlocal last_focus_report
        tab_to(page, selector)
        # A rapid second NVDA+Tab intentionally spells the object name. Request a
        # normal single focus report, respecting NVDA's repeated-gesture interval.
        wait = 1.1 - (time.monotonic() - last_focus_report)
        if wait > 0:
            time.sleep(wait)
        last_focus_report = time.monotonic()
        mark = offset()
        send(insert, tab)
        hear(selector, mark, expected, mode="NVDA report current focus")

    def activate(page, selector, name, *, expect=None):
        focus_name(page, selector, name)
        mark = offset()
        send(enter)
        report["actions"].append(dict(action="activate", selector=selector))
        if expect:
            hear("opened " + selector, mark, expect)
        return mark

    try:
        with sync_playwright() as pw:
            edge_profile = base / "edge-profile"
            (edge_profile / "Default").mkdir(parents=True)
            (edge_profile / "Default" / "Preferences").write_text(json.dumps({
                "translate": {"enabled": False},
                "intl": {"accept_languages": "fr-FR,fr,en-US", "selected_languages": "fr-FR,fr,en-US"},
            }), encoding="utf-8")
            context = pw.chromium.launch_persistent_context(
                str(edge_profile), channel="msedge", headless=False, locale="fr-FR",
                args=["--lang=fr-FR", "--force-renderer-accessibility", "--disable-features=Translate,msEdgeTranslate"])
            browser = context.browser
            page = context.pages[0] if context.pages else context.new_page()
            page.set_default_timeout(15000)
            report["browserVersion"] = browser.version
            report["diagnostics"] = {"consoleErrors":[],"pageErrors":[],"requestFailures":[],"httpErrors":[]}
            diagnostic = report["diagnostics"]
            page.on("console", lambda line: diagnostic["consoleErrors"].append(line.text) if line.type=="error" else None)
            page.on("pageerror", lambda error: diagnostic["pageErrors"].append(str(error)))
            page.on("requestfailed", lambda request: diagnostic["requestFailures"].append({"url":request.url,"reason":request.failure}))
            page.on("response", lambda reply: diagnostic["httpErrors"].append({"url":reply.url,"status":reply.status}) if reply.status>=400 else None)
            url = f"http://127.0.0.1:{server.server_port}/EarForge/"
            page.goto(url, wait_until="load")
            page.bring_to_front()
            try:
                page.locator("#plus").wait_for()
            except Exception:
                report["startupText"] = page.locator("body").inner_text()
                raise
            page.evaluate("() => navigator.serviceWorker.ready.then(() => true)")
            if not page.evaluate("() => !!navigator.serviceWorker.controller"):
                page.reload(wait_until="load")
                page.locator("#plus").wait_for()
            report["controller"] = page.evaluate("() => navigator.serviceWorker.controller.scriptURL")
            home_url=page.url
            report["journeys"]=[]
            def read_lines(stage,expected):
                mark=offset()
                for _ in range(15):
                    send(0x28)
                    time.sleep(.32)
                    if folded(expected) in folded(" ".join(spoken_since(mark))):break
                hear(stage,mark,expected,mode="NVDA browse by line",seconds=1)

            def rhythm():
                activate(page,"#plus","Plus")
                activate(page,"#plus-dictation","Dictée rythmique")
                read_lines("instructions écrites de la mesure","quatre clics suivants")
                focus_name(page,"#rd-tempo","Tempo de la séance")
                report["tempo"]=float(page.locator("#rd-tempo").input_value())
                page.evaluate("""() => {
                  window.observedDictationStages=[];
                  let previous=null;
                  const observe=()=>{const word=document.querySelector('#rd-stage')?.textContent;
                    if(word && word!==previous){window.observedDictationStages.push({word,ms:performance.now()});previous=word;}
                  };
                  new MutationObserver(observe).observe(document.querySelector('main'),{childList:true,subtree:true,characterData:true});
                }""")
                activate(page,"#rd-start","Démarrer")
                page.wait_for_function("""()=>document.querySelector('#session-guidance-read') ||
                    document.querySelector('#rd-pause')?.getAttribute('aria-disabled')==='false' ||
                    document.querySelector('#rd-error')?.textContent""",timeout=95000)
                if page.locator("#session-guidance-read").is_visible():
                    report["guidancePath"]="text confirmation"
                    read_lines("consigne détaillée avant démarrage","quatre clics suivants")
                    activate(page,"#session-guidance-read","J’ai lu, commencer")
                else:report["guidancePath"]="no text confirmation"
                focus_name(page,"#rd-state","Lire l’état de la séance")
                for expected in ["Reproduisez","Réécoutez"]:
                    page.wait_for_function("s=>document.querySelector('#rd-stage')?.textContent===s",arg=expected,timeout=55000)
                    mark=offset()
                    send(enter)
                    hear("état demandé : "+expected,mark,expected,mode="requested live status")
                report["stages"]=page.evaluate("()=>window.observedDictationStages")
                activate(page,"#rd-pause","Mettre en pause")
                page.wait_for_function("()=>document.querySelector('#rd-stage')?.textContent==='En pause'")
                focus_name(page,"#rd-pause","Reprendre")
                mark=activate(page,"#rd-state","Lire l’état de la séance")
                hear("état demandé pendant la pause",mark,"En pause",mode="requested live status")
                activate(page,"#rd-pause","Reprendre")
                activate(page,"#rd-stop","Terminer la dictée")
                page.locator("#rd-start").wait_for()
                activate(page,"#back","Retour")
                focus_name(page,"#plus-dictation","Dictée rythmique")

            def data():
                page.goto(home_url,wait_until="load");page.locator("#settings").wait_for()
                activate(page,"#settings","Réglages")
                activate(page,"details:has(> #history-status)>summary","Données")
                focus_name(page,"#export","Exporter la progression d’oreille musicale")
                focus_name(page,"#import","Restaurer l’oreille musicale")
                activate(page,"#back","Retour")

            def guide():
                page.goto(home_url,wait_until="load");page.locator("#plus").wait_for()
                activate(page,"#plus","Plus")
                mark=activate(page,"#plus-guide","Guide")
                hear("titre du guide",mark,"chapitre par chapitre",seconds=4,required=False)
                cards=page.locator(".info-list>details");report["guideChapters"]=cards.count();assert cards.count()==16
                selector=".info-list>details:nth-of-type(1)>summary"
                chapter=page.locator(selector).inner_text()
                focus_name(page,selector,chapter)
                assert cards.first.get_attribute("open") is not None
                send(enter)
                page.wait_for_function("()=>!document.querySelector('.info-list>details').open")
                send(enter)
                page.wait_for_function("()=>document.querySelector('.info-list>details').open")
                sample=cards.first.locator("p").first.inner_text().strip().split(".")[0][:36]
                read_lines("texte du premier chapitre",sample)
                activate(page,"#back","Retour")
                focus_name(page,"#plus-guide","Guide")

            for name,journey in [("dictée",rhythm),("données",data),("guide",guide)]:
                try:
                    journey()
                    report["journeys"].append({"name":name,"status":"PASS"})
                except Exception:
                    report["journeys"].append({"name":name,"status":"FAIL","error":traceback.format_exc()})
            speech=log.read_text(encoding="utf-8",errors="replace")
            report["synthesizersLoaded"]=re.findall(r"Loaded synthDriver (\w+)",speech)
            report["noAudioDeviceLogged"]="there may be no audio devices" in speech.lower()
            assert "NVDA initialized" in speech and report["synthesizersLoaded"]
            if any(j["status"]!="PASS" for j in report["journeys"]):raise AssertionError(str(report["journeys"]))
            browser.close()
        report["status"] = "PASS"
    except Exception:
        report["failure"] = traceback.format_exc()
    finally:
        server.shutdown()
        out.write_text(json.dumps(report, indent=2, ensure_ascii=False), encoding="utf-8")
        for check in report["speechCheckpoints"]:
            print("NVDA-CHECK " + json.dumps({k: check[k] for k in ("stage","mode","expected","matched")}, ensure_ascii=True))
        print("NVDA-SCOPE " + json.dumps({k: report[k] for k in ("identity","version","publicManifestSha256","catalogJourneysCompleted","choiceTrialsCompleted","freeRecallTrialsCompleted","midi","focusDuringPlayback") if k in report}, ensure_ascii=True))
        print(json.dumps({"status": report["status"], "version": report["version"],
                          "speechChecks": len(report["speechCheckpoints"]),
                          "failure": report.get("failure")}, ensure_ascii=True))
    return int(report["status"] != "PASS")


if __name__ == "__main__":
    sys.exit(run())
