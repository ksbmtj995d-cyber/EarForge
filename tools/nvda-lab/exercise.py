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
    site = base / "immutable-public"
    site.mkdir()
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
    if report["version"] != "11.68.0" or report["publicManifestSha256"] != "e67c08451772ba9eb975fc219980f328551bc31ace56f857056adc02b2a5666b":
        raise AssertionError("The served objects do not identify EarForge 11.68")
    report["testedCommit"] = "a412da78f4fa8b20463b07951714fd6dfde10488"
    report["input"] = "Operating-system keyboard events on the foreground Edge window"
    report["speechSource"] = "Official NVDA speech.speech.speak, level IO Speaking sequences"
    report["identity"] = json.loads((base / "identity.json").read_text(encoding="utf-8-sig"))
    server = ThreadingHTTPServer(("127.0.0.1", 0), partial(SimpleHTTPRequestHandler, directory=str(site)))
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
            user32.keybd_event(vk, 0, 1 if vk in (insert, 0x26) else 0, 0)
            time.sleep(.045)
        for vk in reversed(keys):
            user32.keybd_event(vk, 0, 3 if vk in (insert, 0x26) else 2, 0)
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

    def hear(stage, position, word, mode="automatic", seconds=10):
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
            url = f"http://127.0.0.1:{server.server_port}/"
            page.goto(url, wait_until="load")
            page.bring_to_front()
            try:
                page.locator("#plus").wait_for()
            except Exception:
                report["startupText"] = page.locator("body").inner_text()
                raise
            if "--vocal" in sys.argv:
                activate(page, "#plus", "Plus")
                activate(page, "#plus-vocal", "Vocal", expect="Entraînement vocal")
                mark = activate(page, "#vocal-start", "Démarrer")
                page.locator("#vocal-instruction").wait_for()
                title = page.locator("#vocal-title").inner_text()
                hear("selected vocal exercise", mark, title)
                activate(page, "#vocal-play-pause", "Écouter et chanter")
                page.wait_for_function("() => document.querySelector('#vocal-play-pause').textContent === 'Mettre en pause'")
                activate(page, "#vocal-play-pause", "Mettre en pause")
                page.wait_for_function("() => document.querySelector('#vocal-play-pause').textContent === 'Reprendre la lecture'")
                mark = activate(page, "#vocal-read-position", "Lire la position")
                hear("vocal position on demand", mark, "Bloc 1")
                activate(page, "details:has(#vocal-phrase-next) > summary", "Phrases, boucle et tempo")
                visits = 0
                end = page.locator("#vocal-phrase-next")
                while end.get_attribute("aria-disabled") != "true":
                    if visits >= 18:
                        raise AssertionError("Vocal phrase navigation did not terminate")
                    activate(page, "#vocal-phrase-next", "Phrase suivante")
                    page.wait_for_function("() => document.querySelector('#vocal-play-pause').textContent === 'Mettre en pause'")
                    visits += 1
                if visits:
                    activate(page, "#vocal-play-pause", "Mettre en pause")
                    page.wait_for_function("() => document.querySelector('#vocal-play-pause').textContent === 'Reprendre la lecture'")
                last_cue = page.locator("#vocal-instruction").inner_text()
                if "phrase suivante" in last_cue.lower() or "laissez finir" not in last_cue:
                    raise AssertionError("The displayed last phrase contains an obsolete cue: " + last_cue)
                focus_name(page, "#vocal-read-instruction", "Lire la consigne")
                mark = offset()
                for _ in range(12):
                    send(0x26)  # NVDA browse-mode navigation, previous displayed line.
                    time.sleep(.35)
                    if "laissez finir" in folded(" ".join(spoken_since(mark))):
                        break
                hear("final written vocal instruction read with NVDA", mark, "laissez finir", mode="NVDA browse, previous line", seconds=3)
                activate(page, "#vocal-play-pause", "Reprendre la lecture")
                page.wait_for_function("() => document.querySelector('#vocal-play-pause').textContent === 'Mettre en pause'")
                if page.locator("#vocal-instruction").inner_text() != last_cue:
                    raise AssertionError("The last phrase changed when playback resumed")
                focus_name(page, "#vocal-audio-stop", "Arrêter la lecture")
                send(enter)
                focus_name(page, "#vocal-stop-bottom", "Terminer")
                send(enter)
                page.locator("#vocal-start").wait_for()
                report["vocal"] = {"selected": title, "manualPhraseJumps": visits, "finalText": last_cue, "resumedTextIdentical": True}
            else:
                activate(page, "#plus", "Plus")
                activate(page, "#plus-labs", "Laboratoire", expect="Laboratoire musical")
                page.locator("#free-recall-lab").wait_for()
                catalog = page.locator("[data-tool-id]").evaluate_all(
                    "(els) => els.map(e => ({id:e.id, tool:e.dataset.toolId, name:"
                    "e.querySelector('strong')?.textContent.trim() || e.getAttribute('aria-label') || e.innerText.trim()}))")
                report["catalogControls"] = catalog
                expected_tools = set("placement-proof domain-transfer free-recall spatial-threshold tempo-slope-threshold access-latency pulse-grid polyrhythm-grid semantic-dictation midi-performance intonation-context timbre-pitch harmony-voices scene-tracking relational-timing polyphonic-semantics induced-pattern transfer-profile".split())
                if len(catalog) != 18 or {tool["tool"] for tool in catalog} != expected_tools:
                    raise AssertionError("Expected the 18 named, distinct laboratory destinations")
                def reveal(selector):
                    control = page.locator(selector)
                    hidden_group = control.evaluate("e => !!e.closest('details:not([open])')")
                    if hidden_group:
                        summary_selector = "details:has(" + selector + ") > summary"
                        summary_name = page.locator(summary_selector).inner_text().strip()
                        activate(page, summary_selector, summary_name)

                def return_to_tool(selector, control="#lab-back"):
                    if control == "#lab-back":
                        focus_name(page, control, "Retour au laboratoire")
                    else:
                        name = page.locator(control).inner_text().strip()
                        focus_name(page, control, name)
                    mark = offset()
                    send(enter)
                    page.locator(selector).wait_for()
                    page.wait_for_function("s => document.activeElement?.matches(s)", arg=selector, timeout=5000)
                    tool_name = page.locator(selector).locator("strong").inner_text()
                    hear("return to " + selector, mark, tool_name)
                    report["actions"].append(dict(action="workshop return focus", selector=selector))

                def native_settings(control_id, target_value, label):
                    selector = "#" + control_id
                    reveal(selector)
                    focus_name(page, selector, label)
                    checkbox = page.locator(selector)
                    if checkbox.is_checked() != target_value:
                        send(0x20)
                        page.wait_for_function("([s,v]) => document.querySelector(s).checked === v",
                                               arg=[selector, target_value])
                    report["actions"].append(dict(action="configure", control=control_id, value=target_value))

                # Use the normal settings while NVDA is on, keeping application narration independent
                # of the announcements that these tests observe.
                activate(page, "#back", "Retour")
                activate(page, "#back", "Retour")
                activate(page, "#settings", "Réglages")
                native_settings("session-guidance-setting", False, "Dire la consigne au lancement")
                native_settings("midi-input", True, "Activer le clavier MIDI")
                activate(page, "#back", "Retour")
                activate(page, "#plus", "Plus")
                activate(page, "#plus-labs", "Laboratoire", expect="Laboratoire musical")
                # Allow the isolated browser to enumerate its actual MIDI devices.
                # There are no simulated or injected notes.
                page.context.grant_permissions(["midi"], origin=url.rstrip("/"))

                for tool in catalog:
                    selector = "#" + tool["id"]
                    reveal(selector)
                    mark = activate(page, selector, tool["name"])
                    page.locator("#lab-back").wait_for()
                    title = page.locator("main h1").inner_text()
                    hear("workshop heading " + tool["tool"], mark, title)
                    if tool["tool"] == "access-latency":
                        # 'H' is intercepted by NVDA's browse mode, traversing virtual document headings.
                        mark = offset()
                        send(0x48)
                        hear("diagnostic reading by heading", mark, "Mesures disponibles", mode="NVDA browse mode H")
                        return_to_tool(selector, "#lab-done")
                    elif tool["tool"] == "midi-performance":
                        mark = activate(page, "#lab-start", "Démarrer")
                        page.wait_for_function("() => !!document.querySelector('#lab-settings') || !!document.querySelector('#lab-listen')", timeout=25000)
                        if page.locator("#lab-settings").count():
                            title = page.locator("h1").inner_text()
                            reason = page.locator("#lab-instructions").inner_text().split(".")[0]
                            hear("MIDI unavailable heading", mark, title)
                            hear("MIDI unavailable reason", mark, reason)
                            report["midi"] = {"title": title, "reason": reason}
                            return_to_tool(selector, "#lab-done")
                        else:
                            raise AssertionError("Runner has a real MIDI input; no MIDI performance was played")
                    else:
                        return_to_tool(selector)
                report["catalogJourneysCompleted"] = len(catalog)

                # Complete the 12-question listening and choice probe, using both rendering paths.
                selector = "#domain-transfer-lab"
                reveal(selector)
                activate(page, selector, "Reconnaître avec d’autres sons")
                activate(page, "#lab-start", "Démarrer")
                choice = '[data-domain="same"]'
                for index in range(12):
                    page.locator("#lab-listen").wait_for()
                    focus_name(page, "#lab-listen", "Écouter")
                    send(enter)
                    if index == 0:
                        page.wait_for_function("() => document.querySelector('#lab-audio-stop')?.getAttribute('aria-disabled') === 'false'")
                        send(tab)
                        page.wait_for_function("() => document.activeElement?.id === 'lab-audio-stop'")
                    page.wait_for_function("s => !document.querySelector(s).disabled", arg=choice)
                    if index == 0:
                        if not page.evaluate("() => document.activeElement?.id === 'lab-audio-stop'"):
                            raise AssertionError("The response stole focus moved during playback")
                        report["focusDuringPlayback"] = "Windows Tab reached Stop; Stop retained focus after listening"
                    mark = activate(page, choice, "Même hauteur")
                    page.locator("#lab-next").wait_for()
                    feedback = page.locator("#lab-feedback-message").inner_text().strip().rstrip(".")
                    hear("choice feedback " + str(index+1), mark, feedback)
                    mark = activate(page, "#lab-next", page.locator("#lab-next").inner_text().strip())
                hear("listening probe result", mark, "Transfert mesuré")
                return_to_tool(selector, "#lab-done")
                report["choiceTrialsCompleted"] = 12
                activate(page, "#free-recall-lab", "Rappel libre", expect="Rappel libre")
                activate(page, "#lab-start", "Démarrer")
                page.locator("#lab-listen").wait_for()
                activate(page, "#lab-listen", "Écouter")
                # An unavailable application voice opens a textual confirmation before audio.
                pending = page.locator("#free-recall-input")
                limit = time.monotonic() + 55
                while not pending.is_enabled() and time.monotonic() < limit:
                    choice = page.get_by_role("button", name=re.compile("continuer.*(texte|lu)|j.ai lu", re.I))
                    if choice.count() and choice.first.is_visible():
                        control = choice.first
                        control_id = control.get_attribute("id")
                        if not control_id:
                            raise AssertionError("Guidance confirmation lacks a testable ID")
                        focus_name(page, "#" + control_id, control.inner_text().strip())
                        send(enter)
                    page.wait_for_timeout(250)
                if not pending.is_enabled():
                    raise AssertionError("The reply field was not made available after listening")
                focus_name(page, "#free-recall-input", "Votre réponse")
                # A real empty reply exercises the invalid state and live feedback.
                mark = activate(page, "#free-recall-submit", "Valider")
                error = page.locator("#recall-error").inner_text().strip()
                if not error:
                    raise AssertionError("Submitting an empty answer produced no error")
                hear("invalid answer", mark, error.split(".")[0])
                mark = activate(page, "#recall-skip", "Je ne sais pas")
                hear("answer feedback", mark, "Question passée")
                # Read the compiled pitches actually delivered to Web Audio after natural transport completion.
                # The reference and target travel through the original player, without altering focus or speech.
                activate(page, "#recall-next", "Question suivante")
                page.evaluate("""() => {
                    const prototype = EarForgeAudio.AudioEngine.prototype, original = prototype.playTimeline;
                    window.nvdaRecallPlans = [];
                    prototype.playTimeline = async function(plan, ...args) {
                        const receipt = await original.call(this, plan, ...args);
                        if (plan.spec?.kind === 'melody') {
                            const pitches = plan.events.filter(e => e.kind === 'note' && e.role === 'target')
                                .sort((a,b) => a.time-b.time).map(e => e.pitch);
                            receipt.done.then(result => {
                                if (result.status === 'ended') window.nvdaRecallPlans.push(pitches);
                            });
                        }
                        return receipt;
                    };
                    window.restoreNvdaRecallObserver = () => { prototype.playTimeline = original; };
                }""")
                activate(page, "#lab-listen", "Écouter")
                page.wait_for_function("() => !document.querySelector('#free-recall-input')?.disabled", timeout=45000)
                pitches = page.evaluate("() => {restoreNvdaRecallObserver(); return nvdaRecallPlans;}")
                if len(pitches) != 2 or len(pitches[0]) != 1 or len(pitches[1]) != 6:
                    raise AssertionError("Reference and six completed target notes required: " + repr(pitches))
                degree_offsets = [0, 2, 4, 5, 7, 9, 11]
                answer = " ".join(str(1 + degree_offsets.index(note - pitches[0][0])) for note in pitches[1])
                focus_name(page, "#free-recall-input", "Votre réponse")
                for key in answer:
                    send(ord(key))
                if page.locator("#free-recall-input").input_value() != answer:
                    raise AssertionError("The typed answer did not reach the actual input")
                mark = activate(page, "#free-recall-submit", "Valider")
                hear("typed answer", mark, "Réponse correcte")
                report["typedFreeRecall"] = answer
                report["completedFreeRecallPitches"] = pitches
                # Complete the remaining free-recall prompts. The first response was deliberately skipped.
                # Read the actual result transition and its distinct return control.
                total_recall = 2
                while True:
                    if total_recall > 20:
                        raise AssertionError("Free-recall sequence did not terminate")
                    button = page.locator("#recall-next")
                    finishing = "résultat" in button.inner_text().lower()
                    mark = activate(page, "#recall-next", button.inner_text().strip())
                    if finishing:
                        hear("free-recall final score", mark, "Rappel global")
                        break
                    page.locator("#lab-listen").wait_for()
                    activate(page, "#lab-listen", "Écouter")
                    page.wait_for_function("() => !document.querySelector('#free-recall-input')?.disabled", timeout=45000)
                    activate(page, "#recall-skip", "Je ne sais pas")
                    page.locator("#recall-next").wait_for()
                    total_recall += 1
                return_to_tool("#free-recall-lab", "#lab-done")
                report["freeRecallTrialsCompleted"] = total_recall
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
