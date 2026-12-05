"""Execute a keyboard journeys in a visible browser with the official NVDA on a Windows desktop."""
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
    browser_name = os.environ["EARFORGE_NVDA_BROWSER"]
    executable = {"edge":"msedge.exe", "firefox":"firefox.exe"}[browser_name]
    report = {"status": "FAIL", "browserName":browser_name, "actions": [], "speechCheckpoints": []}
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
    if report["version"] != "11.78.0" or report["publicManifestSha256"] != "4f80cb13300ed93b1c78b9a0d56090580e40feaab86a5bc7dce20c9f0ba1df11":
        raise AssertionError("Unexpected version or manifest")
    commit = subprocess.check_output(["git","rev-parse","HEAD"],text=True).strip()
    if commit != "050cf7a28faef4e4d18df03bac99ac7e7491b7f0" or commit != os.environ["EARFORGE_CANDIDATE"]:
        raise AssertionError("The application checkout does not match the candidate")
    report["testedCommit"] = commit
    report["filesVerified"] = len(manifest["files"])
    report["input"] = "Operating-system keyboard events on the foreground " + browser_name + " window"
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
            raise RuntimeError("The " + browser_name + " test window does not own the keyboard: " + foreground())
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
            return bool(ok and Path(image.value).name.casefold() == executable and (not require_application_title or "earforge" in foreground().casefold()))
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
        page.locator(selector).wait_for(state="attached")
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
            if browser_name=="firefox" and len(visited)==3 and active=="A" and page.evaluate("()=>document.activeElement.matches('a.skip-link')"):
                send(enter)
                report["actions"].append({"action":"activate the native skip-to-content link"})
            if len(visited) > 12 and len(set(visited[-12:])) == 1:
                mark=offset()
                send(insert,tab)
                time.sleep(1)
                report["navigationFailure"]={"focus":active,"window":foreground(),"documentFocused":page.evaluate("()=>document.hasFocus()"),"spoken":spoken_since(mark)}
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
            if browser_name == "firefox":
                from firefox_native import Firefox
                browser=page=Firefox(report)
                report["browserDistribution"]="Installed Mozilla Firefox via geckodriver"
            else:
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
            if browser_name=="edge":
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

            def score_units():
                activate(page,"#plus","Plus")
                focus_name(page,"#plus-score","Partition accessible")
                last=report["speechCheckpoints"][-1]
                labels=folded(" ".join(last["phrases"]))
                for format_name in ("MusicXML","MIDI","Guitar Pro"):
                    assert folded(format_name) in labels, f"Format {format_name!r} missing from actual NVDA focus speech: {last['phrases']}"
                report["scoreImportFormatsAnnounced"]=list(("MusicXML","MIDI","Guitar Pro"))
                send(enter)
                report["actions"].append(dict(action="activate",selector="#plus-score"))
                selector="#score-open-complete"
                activate(page,selector,"Ouvrir un morceau complet")
                page.locator("#score-unit-guided").wait_for()
                focus_name(page,"#score-unit-guided","Dicter puis jouer l’unité au ralenti")
                focus_name(page,"#score-unit-slow","Jouer l’unité au ralenti")
                focus_name(page,"#score-unit-next","Unité suivante")
                # The small example has a tie. The complete score is used for genuine navigation.
                first=page.locator("#score-transcript").inner_text()
                assert first
                activate(page,"#score-unit-next","Unité suivante")
                page.wait_for_function("previous => document.querySelector('#score-transcript').innerText !== previous",arg=first)
                second=page.locator("#score-transcript").inner_text()
                focus_name(page,"#score-transcript","Dictée de la mesure")
                mark=offset()
                send(insert,0x26)
                candidate=second.splitlines()[0][:22].strip(".: ")
                observed=folded(candidate) in folded(" ".join(spoken_since(mark)))
                if not observed:
                    read_lines("lecture réelle d’une ligne de mesure",candidate)
                else:
                    hear("lecture réelle d’une ligne de mesure",mark,candidate,mode="NVDA read current line")
                before=activate(page,"#score-unit-guided","Dicter puis jouer l’unité au ralenti")
                page.wait_for_function("()=>document.querySelector('#score-unit-text p')?.textContent.length>0")
                passage=page.locator("#score-unit-text").inner_text()
                assert second.splitlines()[0] in passage
                report["nativeStatus"]=page.locator("#score-status").inner_text()
                report["scoreUnit"]={"first":first[:110],"next":second[:110],"text":passage[:200],"htmlLang":page.locator("html").get_attribute("lang")}
                assert report["scoreUnit"]["htmlLang"]=="fr"
            def lecture_midi():
                import base64
                page.goto(home_url,wait_until="load")
                page.locator("#plus").wait_for(state="visible")
                activate(page,"#plus","Plus")
                activate(page,"#plus-score","Partition accessible")
                file_input=page.locator("#score-fichier-musicxml")
                file_input.set_input_files({"name":"Etude de timbres.mid","mimeType":"audio/midi","buffer":base64.b64decode("TVRoZAAAAAYAAAABABhNVHJrAAAAXwDADACQPEYAkEBGAJBDRgCZKkYDiSoACZkqRgOJKgAJgDwAAIBAAACAQwAAmSpGA4kqAAmZKkYDiSoACZkqRgOJKgAJmSpGA4kqAAmZKkYDiSoACZkqRgOJKgAJ/y8A")})
                page.locator("#score-reader-page").wait_for(state="visible")
                text=page.locator("#score-transcript").inner_text()
                low=folded(text)
                assert all(folded(s) in low for s in ["marimba","ensemble, do quatre","charleston fermé","huit frappes en croches"])
                assert "canal" not in low and "voix un" not in low
                mark=offset()
                focus_name(page,"#score-transcript","Dictée de la mesure")
                send(insert,0x26)
                for _ in range(18):
                    spoken=folded(" ".join(spoken_since(mark)))
                    if "marimba" in spoken and "charleston" in spoken: break
                    send(0x28);time.sleep(.35)
                if not all(term in folded(" ".join(spoken_since(mark))) for term in ("marimba","charleston")):
                    send(ctrl,0x24)
                    for _ in range(70):
                        spoken=folded(" ".join(spoken_since(mark)))
                        if "marimba" in spoken and "charleston" in spoken: break
                        send(0x28);time.sleep(.35)
                hear("timbre du MIDI polyphonique",mark,"marimba",mode="NVDA browse by line",seconds=2)
                hear("motif de percussion du MIDI",mark,"charleston",mode="NVDA browse by line",seconds=2)
                report["publicMidi"]={"bars":1,"attacks":11,"transcript":text}
            def midi_retour():
                page.goto(home_url, wait_until="load")
                page.locator("#plus").wait_for()
                activate(page,"#plus","Plus")
                activate(page,"#plus-labs","Laboratoire musical")
                page.locator("#midi-lab").wait_for(state="attached")
                group="#lab-categories details:has(#midi-lab) > summary"
                if not page.locator("#midi-lab").is_visible():
                    activate(page,group,"Avec un instrument")
                activate(page,"#midi-lab","Performance MIDI")
                activate(page,"#lab-start","Démarrer")
                activate(page,"#lab-settings","Ouvrir les réglages")
                page.wait_for_function("()=>document.activeElement.id==='midi-input'")
                focus_name(page,"#midi-input","Activer le clavier MIDI")
                send(0x20)
                page.wait_for_function("()=>document.querySelector('#midi-input').checked")
                activate(page,"#back","Retour à l’atelier")
                page.locator("#lab-start").wait_for()
                assert page.locator("h1").inner_text()=="Performance MIDI"
                activate(page,"#lab-back","Retour au laboratoire")
                page.wait_for_function("()=>document.activeElement.id==='midi-lab'")
                focus_name(page,"#midi-lab","Performance MIDI")
                activate(page,"#back","Retour au menu Plus")
                page.wait_for_function("()=>document.activeElement.id==='plus-labs'")
                focus_name(page,"#plus-labs","Laboratoire musical")
                report["retourMIDI"]={"inputFocus":"midi-input","workshop":"Performance MIDI","menuFocus":"plus-labs","inputChecked":True}
            def mains_libres():
                page.add_init_script("""Object.defineProperty(window,'speechSynthesis',{value:{
                    getVoices(){return []},addEventListener(){},resume(){},cancel(){},
                    speak(u){window.voixEnCours=u;u.onstart?.()}
                }})""")
                page.goto(home_url,wait_until="load")
                page.locator("#hands").wait_for()
                activate(page,"#hands","Mains libres")
                focus_name(page,"#hs","Temps pour répondre")
                activate(page,"#go","Démarrer")
                page.wait_for_function("()=>window.voixEnCours?.text && document.activeElement.tagName==='H1'")
                activate(page,"#stop","Arrêter")
                page.wait_for_function("()=>document.activeElement.id==='home-title'")
                focus_name(page,"#home-title","EarForge")
                if browser_name=="firefox":
                    focus_name(page,"#hands","Mains libres")
                    # After a dynamic return, browse-mode's virtual cursor can remain on a different control.
                    # Pass the next keystroke to the same focused HTML button and record the NVDA command.
                    send(insert,0x71)
                    time.sleep(.4)
                    send(enter)
                    report["actions"].append({"action":"activate native focus after return","selector":"#hands","keys":["NVDA+F2","Enter"]})
                else:
                    activate(page,"#hands","Mains libres")
                activate(page,"#go","Démarrer")
                page.wait_for_function("()=>!!window.voixEnCours?.onerror && !!document.getElementById('stop')")
                mark=offset()
                page.evaluate("()=>window.voixEnCours.onerror({error:'synthesis-failed'})")
                page.locator("#go").wait_for()
                page.wait_for_function("()=>document.activeElement.tagName==='H1'")
                hear("récupération après interruption de voix",mark,"Testez la voix",mode="NVDA status announcement")
                focus_name(page,"h1","Mains libres")
                report["mainsLibres"]={"stopFocus":"home-title","voiceFailureFocus":"H1","webSpeechHeld":True}
            def accompaniment_key():
                page.goto(home_url,wait_until="load")
                page.locator("#plus").wait_for()
                activate(page,"#plus","Plus")
                activate(page,"#plus-accompaniment","Accompagnement")
                focus_name(page,"#accompaniment-tonic","Tonique")
                mark=offset()
                send(0x28)
                time.sleep(.6)
                if page.locator("#accompaniment-tonic").input_value()=="60":
                    send(insert,0x20)
                    time.sleep(.4)
                    send(0x28)
                    report["actions"].append({"action":"switch NVDA mode for native combobox"})
                page.wait_for_function("()=>document.querySelector('#accompaniment-tonic')?.value==='61'")
                hear("nom de la tonique choisie",mark,"ré bémol",mode="native select by keyboard")
                activate(page,"#accompaniment-generate","Générer")
                page.wait_for_function("()=>document.querySelector('#accompaniment-summary')?.textContent.includes('ré bémol majeur')")
                report["accompanimentKey"]=page.locator("#accompaniment-summary").inner_text()

            def startup_recovery():
                class InterruptedRelease(PublicAssets):
                    def do_GET(self):
                        if self.path.split("?",1)[0].endswith("/release.json") and self.server.interrupt:
                            self.send_error(503,"Service temporarily unavailable")
                            return
                        super().do_GET()
                probe=QualificationServer(("127.0.0.1",0),partial(InterruptedRelease,directory=str(site.parent)))
                probe.interrupt=True
                threading.Thread(target=probe.serve_forever,daemon=True).start()
                try:
                    target="http://127.0.0.1:"+str(probe.server_port)+"/EarForge/"
                    if browser_name=="firefox":page.driver.get(target)
                    else:page.goto(target,wait_until="load")
                    page.locator("main button").wait_for()
                    page.wait_for_function("()=>document.activeElement.tagName==='H1'")
                    focus_name(page,"main h1","pas pu démarrer")
                    page.evaluate("()=>localStorage.setItem('qualification-reprise','conservé')")
                    focus_name(page,"main button","Réessayer le démarrage")
                    probe.interrupt=False
                    send(enter)
                    page.locator("#start").wait_for()
                    assert page.evaluate("()=>localStorage.getItem('qualification-reprise')")=="conservé"
                    assert page.evaluate("()=>globalThis.EarForgeRelease.version")=="11.78.0"
                    report["startupRecovery"]={"firstHTTP":503,"focus":"H1","button":"Réessayer le démarrage","keyboard":"Enter","retained":True}
                finally:
                    probe.shutdown()
                    probe.server_close()

            for name,journey in [("unités de dictée de partition",score_units),("timbres et rythme MIDI",lecture_midi),("retour MIDI au clavier",midi_retour),("interruption et arrêt mains libres",mains_libres),("choix de la tonique au clavier",accompaniment_key),("reprise du démarrage au clavier",startup_recovery)]:
                try:
                    journey()
                    report["journeys"].append({"name":name,"status":"PASS"})
                except Exception:
                    report["journeys"].append({"name":name,"status":"FAIL","error":traceback.format_exc(),"active":page.evaluate("()=>document.activeElement.id"),"screen":page.locator("main").inner_text()[:1200]})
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
        print("NVDA-SCOPE " + json.dumps({k: report[k] for k in ("identity","browserName","browserVersion","accompanimentKey","version","publicManifestSha256","testedCommit","journeys","publicMidi","noAudioDeviceLogged","synthesizersLoaded") if k in report}, ensure_ascii=True))
        print(json.dumps({"status": report["status"], "version": report["version"],
                          "speechChecks": len(report["speechCheckpoints"]),
                          "failure": report.get("failure")}, ensure_ascii=True))
    return int(report["status"] != "PASS")


if __name__ == "__main__":
    sys.exit(run())
