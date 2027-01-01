import re

from playwright.sync_api import expect

from harness import chrome, requests

CLICK = """async ([menuItemId, srcUrl]) => {
  const [tab] = await chrome.tabs.query({ active: true });
  chrome.contextMenus.onClicked.dispatch({ menuItemId, srcUrl, frameId: 0,
    selectionText: "Hello traveller" }, tab);
}"""

with chrome("pictures.html") as (context, worker, page, base):
    overlay = page.locator("[data-traducelo]").last
    page.wait_for_timeout(1000)

    worker.evaluate(CLICK, ["selection", ""])
    expect(overlay).to_contain_text("ES:Hello traveller")

    worker.evaluate(CLICK, ["image", base + "sign.png"])
    expect(overlay).to_contain_text(re.compile("ES:Choose your weapon"), timeout=60000)
    expect(overlay).to_contain_text("The door is locked")
    page.screenshot(path="/tmp/page-image.png")

    # Letters over a photo and small comic balloons, as shared on social networks.
    for name, texts in {
        "meme.webp": ["when the code", "why it works"],
        "comic.webp": ["treasure map", "never touched it", "pocket glowing", "my lunch"],
    }.items():
        worker.evaluate(CLICK, ["image", base + name])
        for text in texts:
            expect(overlay).to_contain_text(re.compile(text, re.I), timeout=60000)

    # A reduced copy inside a web component: the large version has to be read, over the image.
    worker.evaluate(CLICK, ["image", base + "sign-small.png"])
    expect(overlay).to_contain_text(re.compile("ES:Choose your weapon"), timeout=60000)
    image_box = page.evaluate("document.querySelector('x-post').shadowRoot.querySelector('img').getBoundingClientRect().top")
    assert abs(overlay.bounding_box()["y"] - image_box) < 2, "the overlay must sit on the image"

    worker.evaluate(CLICK, ["screen", ""])
    expect(page.locator("body ~ [data-traducelo]").last).to_contain_text(
        "Open the treasure chest", timeout=60000
    )
    page.screenshot(path="/tmp/page-screen.png")
    assert "ES:" not in requests[-1], "our own overlay must not be read again"
    print("OCR read:", [text.split("\n") for text in requests])
print("E2E images OK")
