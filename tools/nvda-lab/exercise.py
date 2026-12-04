"""Execute a keyboard journey in Edge with the official NVDA on a Windows desktop."""
import ctypes
import hashlib
import json
import os
import re
import sys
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
    release = json.loads((site / "release.json").read_text(encoding="utf-8"))
    report["version"] = release["version"]
    report["releaseSha256"] = hashlib.sha256((site / "release.json").read_bytes()).hexdigest()
    report["publicManifestSha256"] = hashlib.sha256((site / "INTEGRITE.json").read_bytes()).hexdigest()
    report["input"] = "Operating-system keyboard events on the foreground Edge window"
    report["speechSource"] = "Official NVDA speech.speech.speak, level IO Speaking sequences"
    report["identity"] = json.loads((base / "identity.json").read_text(encoding="utf-8-sig"))
    server = ThreadingHTTPServer(("127.0.0.1", 0), partial(SimpleHTTPRequestHandler, directory=str(site)))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    user32 = ctypes.windll.user32
    ctrl, insert, tab, enter = 0x11, 0x2D, 0x09, 0x0D

    def send(*keys):
        if "Microsoft Edge" not in foreground():
            raise RuntimeError("The Edge test window does not own the keyboard: " + foreground())
        for vk in keys:
            user32.keybd_event(vk, 0, 1 if vk == insert else 0, 0)
            time.sleep(.045)
        for vk in reversed(keys):
            user32.keybd_event(vk, 0, 3 if vk == insert else 2, 0)
            time.sleep(.045)

    def foreground():
        buf = ctypes.create_unicode_buffer(512)
        user32.GetWindowTextW(user32.GetForegroundWindow(), buf, len(buf))
        return buf.value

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
            if page.evaluate("(s) => document.activeElement?.matches(s) || false", selector):
                report["actions"].append(dict(action="navigate", selector=selector, tabs=len(visited)))
                return
            send(tab)
            page.wait_for_timeout(120)
            active = page.evaluate("() => document.activeElement?.id || document.activeElement?.tagName || ''")
            visited.append(active)
            if len(visited) > 20 and len(set(visited[-12:])) == 1:
                break
        raise AssertionError(f"Could not reach {selector} by Tab. Last controls {visited[-20:]}")

    def focus_name(page, selector, expected):
        tab_to(page, selector)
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
            browser = pw.chromium.launch(channel="msedge", headless=False, args=["--force-renderer-accessibility"])
            page = browser.new_page(locale="fr-FR")
            page.set_default_timeout(15000)
            report["browserVersion"] = browser.version
            url = f"http://127.0.0.1:{server.server_port}/"
            page.goto(url, wait_until="load")
            page.bring_to_front()
            page.locator("#plus").wait_for()
            activate(page, "#plus", "Plus")
            activate(page, "#plus-labs", "Laboratoire", expect="Laboratoire musical")
            page.locator("#free-recall-lab").wait_for()
            catalog = page.locator("[data-tool-id]").evaluate_all("(els) => els.map(e => ({id:e.id, tool:e.dataset.toolId, name:e.getAttribute('aria-label') || e.innerText}))")
            report["catalogControls"] = catalog
            if len(catalog) < 10:
                raise AssertionError("Laboratory catalog incomplete")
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
            focus_name(page, "#recall-next", "Question suivante")
            activate(page, "#lab-cancel", "Retour au laboratoire")
            page.locator("#free-recall-lab").wait_for()
            report["finalFocus"] = page.evaluate("() => ({id:document.activeElement.id, text:document.activeElement.textContent.slice(0,150)})")
            if report["finalFocus"]["id"] != "free-recall-lab":
                raise AssertionError("Returning to the catalog did not restore the invoking workshop")
            browser.close()
        report["status"] = "PASS"
    except Exception:
        report["failure"] = traceback.format_exc()
    finally:
        server.shutdown()
        out.write_text(json.dumps(report, indent=2, ensure_ascii=False), encoding="utf-8")
        print(json.dumps({"status": report["status"], "version": report["version"],
                          "speechChecks": len(report["speechCheckpoints"]),
                          "failure": report.get("failure")}, ensure_ascii=True))
    return int(report["status"] != "PASS")


if __name__ == "__main__":
    sys.exit(run())
