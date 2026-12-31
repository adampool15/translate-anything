"""The window in Chrome, with the Rust side faked: online answers, then fails over to the model."""
import functools, json, threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

UI = Path(__file__).resolve().parents[1] / "ui"
FAKE_TAURI = """window.__TAURI__ = {
  core: { invoke: async (_, { text }) => {
    if (window.offline) throw "Los servicios en línea no respondieron.";
    return "EN LINEA " + text;
  } },
  event: { listen: async (_, handler) => { window.select = (payload) => handler({ payload }); } },
};"""


CONFIG = json.loads((UI.parent / "src-tauri" / "tauri.conf.json").read_text())


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def end_headers(self):
        # The same policy the app enforces, so a blocked script or download shows up here.
        self.send_header("Content-Security-Policy", CONFIG["app"]["security"]["csp"])
        super().end_headers()


server = ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=str(UI)))
threading.Thread(target=server.serve_forever, daemon=True).start()
with sync_playwright() as playwright:
    browser = playwright.chromium.launch(channel="chromium", executable_path="/usr/bin/google-chrome")
    page = browser.new_page(viewport={"width": 460, "height": 620})
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.add_init_script(FAKE_TAURI)
    page.goto(f"http://127.0.0.1:{server.server_port}/index.html")

    page.evaluate("select('Hello')")
    expect(page.locator("#result")).to_have_text("EN LINEA Hello")
    page.evaluate("select(null)")
    expect(page.locator("#status")).to_have_text("No había texto seleccionado.")

    page.evaluate("window.offline = true")
    page.evaluate("select('The door is locked')")
    expect(page.locator("#status")).to_have_text("Traducido en tu equipo", timeout=400_000)
    print("local:", page.locator("#result").inner_text())
    page.screenshot(path="/tmp/app-ui.png")
    assert not errors, errors
    browser.close()
server.shutdown()
print("E2E app UI OK")
