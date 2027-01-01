"""The window in Chrome, with the Rust side faked: online answers, then fails over to the model."""
import base64, functools, json, threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

UI = Path(__file__).resolve().parents[1] / "ui"
FAKE_TAURI = """window.__TAURI__ = {
  core: { invoke: async (command, { text } = {}) => {
    if (command === "pending_text") return null;
    if (window.offline) throw "Los servicios en línea no respondieron.";
    return "EN LINEA " + text;
  } },
  event: { listen: async (name, handler) => { window[name] = (payload) => handler({ payload }); } },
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

    page.evaluate("selection('Hello')")
    expect(page.locator("#result")).to_have_text("EN LINEA Hello")
    page.evaluate("selection(null)")
    expect(page.locator("#status")).to_have_text("No había texto seleccionado.")

    page.evaluate("window.offline = true")
    page.evaluate("selection('The door is locked')")
    expect(page.locator("#status")).to_have_text("Traducido en tu equipo", timeout=400_000)
    print("local:", page.locator("#result").inner_text())
    page.screenshot(path="/tmp/app-ui.png")

    page.evaluate("window.offline = false")
    page.select_option("#theme", "dark")
    page.evaluate("selection('door')")
    expect(page.locator("#meanings")).to_contain_text("puerta")
    page.screenshot(path="/tmp/app-dark.png")

    sign = UI.parents[2] / "extension" / "e2e" / "site" / "sign.png"
    data = "data:image/png;base64," + base64.b64encode(sign.read_bytes()).decode()
    page.evaluate("url => screen(url)", data)
    expect(page.locator("#status")).to_have_text("Pantalla traducida", timeout=90_000)
    expect(page.locator("#picture")).to_contain_text("The door is locked")
    page.screenshot(path="/tmp/app-screen.png")
    assert not errors, errors
    browser.close()
server.shutdown()
print("E2E app UI OK")
