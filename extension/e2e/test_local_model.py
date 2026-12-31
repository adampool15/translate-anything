"""Both services answer 429: the real local model must translate. Downloads about 110 MB."""
from playwright.sync_api import expect

from harness import activate, chrome, open_popup

with chrome() as (context, worker, page, base):
    blocked = lambda route: route.fulfill(status=429, body="")
    context.route("https://translate.googleapis.com/**", blocked)
    context.route("https://api.mymemory.translated.net/**", blocked)
    activate(open_popup(context, worker), base + "index.html")
    expect(page.frame_locator("iframe").locator("button")).not_to_have_text(
        "Start game", timeout=400_000
    )
    expect(page.locator("h1")).not_to_have_text("Play the game below", timeout=100_000)
    print("local:", page.locator("h1").inner_text(), "|",
          page.frame_locator("iframe").locator("button").inner_text())
print("E2E local model OK")
