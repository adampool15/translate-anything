"""Loads the extension in a real Chrome against local pages with a fake engine."""
import functools, json, tempfile, threading, urllib.parse
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

EXTENSION = Path(__file__).resolve().parents[1]
SITE = EXTENSION / "e2e" / "site"
requests = []


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def fake_engine(route):
    text = urllib.parse.parse_qs(urllib.parse.urlparse(route.request.url).query)["q"][0]
    requests.append(text)
    lines = "\n".join(f"ES:{line}" for line in text.split("\n"))
    route.fulfill(content_type="application/json", body=json.dumps([[[lines, text]]]))


def main():
    handler = functools.partial(Quiet, directory=str(SITE))
    server = ThreadingHTTPServer(("127.0.0.1", 0), handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    url = f"http://127.0.0.1:{server.server_port}/index.html"

    with sync_playwright() as playwright, tempfile.TemporaryDirectory() as profile:
        context = playwright.chromium.launch_persistent_context(
            profile,
            channel="chromium",
            executable_path="/usr/bin/google-chrome",
            args=[f"--disable-extensions-except={EXTENSION}", f"--load-extension={EXTENSION}"],
        )
        context.route("https://translate.googleapis.com/**", fake_engine)
        worker = context.service_workers[0] if context.service_workers else context.wait_for_event("serviceworker")
        page = context.new_page()
        page.goto(url)
        game = page.frame_locator("iframe")
        expect(page.locator("h1")).to_have_text("Play the game below")
        assert not requests, "nothing may be sent before the user asks"

        worker.evaluate("chrome.storage.local.set({ sites: ['127.0.0.1'] })")
        page.reload()
        expect(page.locator("h1")).to_have_text("ES:Play the game below")
        expect(game.locator("#screen p")).to_have_text("ES:Choose your ES:character")
        expect(game.locator("button")).to_have_text("ES:Start game")
        expect(game.locator("#host p")).to_have_text("ES:Your inventory")
        game.locator("button").click()
        expect(game.locator("#screen p")).to_have_text("ES:A new chapter begins")
        assert not any("secret" in text for text in requests), "field values must stay private"

        popup = context.new_page()
        popup.goto(f"chrome-extension://{worker.url.split('/')[2]}/src/popup/popup.html")
        worker.evaluate(
            """async (url) => {
              for (const tab of await chrome.tabs.query({})) {
                await chrome.tabs.sendMessage(tab.id, { type: "apply", active: false }).catch(() => {});
              }
            }""",
            url,
        )
        expect(page.locator("h1")).to_have_text("Play the game below")
        expect(game.locator("button")).to_have_text("Start game")

        worker.evaluate("chrome.storage.local.set({ sites: [] })")
        popup.evaluate(
            """async (url) => {
              for (const { id } of await chrome.tabs.query({})) {
                const message = { type: "setActive", value: true, tab: { id, url } };
                await chrome.runtime.sendMessage(message);
              }
            }""",
            url,
        )
        expect(page.locator("h1")).to_have_text("ES:Play the game below")
        page.goto(url.replace("127.0.0.1", "localhost"))
        page.wait_for_timeout(1000)
        expect(page.locator("h1")).to_have_text("Play the game below")
        context.close()
    server.shutdown()
    print(f"E2E OK ({len(requests)} requests)")


main()
