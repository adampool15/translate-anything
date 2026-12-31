from playwright.sync_api import expect

from harness import activate, chrome, open_popup, requests

with chrome() as (context, worker, page, base):
    url = base + "index.html"
    game = page.frame_locator("iframe")
    page.wait_for_timeout(500)
    assert not requests, "nothing may be sent before the user asks"

    popup = open_popup(context, worker)
    activate(popup, url)  # the tab was open before the extension was installed
    expect(page.locator("h1")).to_have_text("ES:Play the game below")
    expect(game.locator("#screen p")).to_have_text("ES:Choose your ES:character")
    expect(game.locator("#host p")).to_have_text("ES:Your inventory")
    game.locator("button").click()
    expect(game.locator("#screen p")).to_have_text("ES:A new chapter begins")
    assert not any("secret" in text for text in requests), "field values must stay private"

    activate(popup, url, False)
    expect(page.locator("h1")).to_have_text("Play the game below")

    activate(popup, url)
    page.goto(url.replace("127.0.0.1", "localhost"))
    page.wait_for_timeout(1000)
    expect(page.locator("h1")).to_have_text("Play the game below")

    worker.evaluate("chrome.storage.local.set({ sites: ['127.0.0.1'] })")
    page.goto(url)
    expect(page.locator("h1")).to_have_text("ES:Play the game below")
print("E2E text OK")
