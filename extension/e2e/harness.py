"""Local site, fake translation engine and a real Chrome with the extension."""
import functools, json, tempfile, threading, urllib.parse
from contextlib import contextmanager
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from playwright.sync_api import sync_playwright

EXTENSION = Path(__file__).resolve().parents[1]
SITE = EXTENSION / "e2e" / "site"
requests = []


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def fake_engine(route):
    query = urllib.parse.parse_qs(urllib.parse.urlparse(route.request.url).query)
    requests.append(query["q"][0])
    lines = "\n".join(f"ES:{line}" for line in query["q"][0].split("\n"))
    route.fulfill(content_type="application/json", body=json.dumps([[[lines, ""]]]))


@contextmanager
def chrome(open_first="index.html"):
    """Installs the extension after a tab is already open, as a person would."""
    handler = functools.partial(Quiet, directory=str(SITE))
    server = ThreadingHTTPServer(("127.0.0.1", 0), handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    base = f"http://127.0.0.1:{server.server_port}/"
    with sync_playwright() as playwright, tempfile.TemporaryDirectory() as profile:
        context = playwright.chromium.launch_persistent_context(
            profile,
            channel="chromium",
            executable_path="/usr/bin/google-chrome",
            args=["--enable-unsafe-extension-debugging"],
            ignore_default_args=["--disable-extensions"],
        )
        context.route("https://translate.googleapis.com/**", fake_engine)
        page = context.new_page()
        page.goto(base + open_first)
        session = context.browser.new_browser_cdp_session()
        with context.expect_event("serviceworker") as started:
            session.send("Extensions.loadUnpacked", {"path": str(EXTENSION)})
        yield context, started.value, page, base
        context.close()
    server.shutdown()


def open_popup(context, worker):
    popup = context.new_page()
    popup.goto(f"chrome-extension://{worker.url.split('/')[2]}/src/popup/popup.html")
    return popup


def activate(popup, url, value=True):
    popup.evaluate(
        """async ([url, value]) => {
          for (const { id } of await chrome.tabs.query({})) {
            await chrome.runtime.sendMessage({ type: "setActive", value, tab: { id, url } });
          }
        }""",
        [url, value],
    )
