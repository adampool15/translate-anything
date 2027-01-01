"""Pictures for the README, taken from the real extension and window on demonstration content."""
import base64, functools, json, sys, threading, urllib.parse
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "extension" / "e2e"))
from harness import activate, chrome, open_popup  # noqa: E402

IMG = ROOT / "docs" / "img"
SPANISH = {
    "The lighthouse keeper": "El guardián del faro",
    "Every night she climbed the stairs and lit the lamp.":
        "Cada noche subía las escaleras y encendía la lámpara.",
    "Ships far away trusted that small light more than their maps.":
        "Los barcos lejanos confiaban en esa pequeña luz más que en sus mapas.",
    "lighthouse": "faro",
    "Open the door": "Abrir la puerta",
    "Read the letter": "Leer la carta",
}
PAGE = """<body style="margin:0;font:18px/1.6 Georgia,serif;background:#fbfaf7;color:#1d1d1f">
<main style="max-width:560px;margin:48px auto"><h1>The lighthouse keeper</h1>
<p>Every night she climbed the stairs and lit the lamp.</p>
<p>Ships far away trusted that small light more than their maps.</p>
<button>Open the door</button> <button>Read the letter</button></main></body>"""


def engine(route):
    query = urllib.parse.parse_qs(urllib.parse.urlparse(route.request.url).query)
    lines = "\n".join(SPANISH.get(line, line) for line in query["q"][0].split("\n"))
    route.fulfill(content_type="application/json", body=json.dumps([[[lines, ""]]]))


with chrome() as (context, worker, page, base):
    context.unroute("https://translate.googleapis.com/**")
    context.route("https://translate.googleapis.com/**", engine)
    context.route(base + "demo", lambda r: r.fulfill(content_type="text/html", body=PAGE))
    page.set_viewport_size({"width": 720, "height": 420})
    page.goto(base + "demo")
    page.screenshot(path=IMG / "antes.png")
    popup = open_popup(context, worker)
    activate(popup, base + "demo")
    page.wait_for_function("document.body.innerText.includes('guardián')")
    page.screenshot(path=IMG / "despues.png")
    for theme in ("light", "dark"):
        popup.set_viewport_size({"width": 320, "height": 500})
        popup.select_option("#theme", theme)
        popup.evaluate("""() => {
          document.querySelector('#status').textContent = 'Textos traducidos: 5';
          document.querySelector('#status').classList.remove('error'); }""")
        popup.wait_for_timeout(500)  # let the switches finish changing colour
        popup.screenshot(path=IMG / f"extension-{theme}.png", full_page=True)
    popup.close()
    page.bring_to_front()
    page.evaluate("""() => {
      const text = document.querySelector('h1').firstChild;
      const range = document.createRange();
      range.setStart(text, text.data.indexOf('faro'));
      range.setEnd(text, text.data.length);
      getSelection().removeAllRanges(); getSelection().addRange(range); }""")
    worker.evaluate("""async () => {
      const [tab] = await chrome.tabs.query({ active: true });
      chrome.contextMenus.onClicked.dispatch(
        { menuItemId: "selection", frameId: 0, selectionText: "lighthouse" }, tab);
    }""")
    page.wait_for_timeout(2500)
    page.screenshot(path=IMG / "seleccion.png")


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


ui = ROOT / "apps" / "desktop" / "ui"
server = ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=str(ui)))
threading.Thread(target=server.serve_forever, daemon=True).start()
from playwright.sync_api import sync_playwright  # noqa: E402

with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path="/usr/bin/google-chrome")
    for theme in ("light", "dark"):
        page = browser.new_page(viewport={"width": 460, "height": 620}, device_scale_factor=2)
        page.add_init_script(f"""localStorage.setItem('theme', '{theme}');
          window.__TAURI__ = {{
            core: {{ invoke: async (command) => command === 'translate' ? 'faro' : null }},
            event: {{ listen: async (name, handler) => {{
              window[name] = (payload) => handler({{ payload }}); }} }} }};""")
        page.goto(f"http://127.0.0.1:{server.server_port}/index.html")
        page.evaluate("selection('lighthouse')")
        page.wait_for_function("document.querySelector('#meanings').textContent !== ''")
        page.screenshot(path=IMG / f"aplicacion-{theme}.png")
    browser.close()
server.shutdown()
print("screenshots ready")
