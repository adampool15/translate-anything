import re

from playwright.sync_api import expect

from harness import chrome, requests

CLICK = """async ([menuItemId, srcUrl]) => {
  const [tab] = await chrome.tabs.query({ active: true });
  chrome.contextMenus.onClicked.dispatch({ menuItemId, srcUrl, frameId: 0,
    selectionText: "Hello traveller" }, tab);
}"""

with chrome("pictures.html") as (context, worker, page, base):
    overlay = page.locator("[data-translate-anything]").last
    page.wait_for_timeout(1000)

    worker.evaluate(CLICK, ["selection", ""])
    expect(overlay).to_contain_text("ES:Hello traveller")

    worker.evaluate(CLICK, ["image", base + "sign.png"])
    expect(overlay).to_contain_text(re.compile("ES:Choose your weapon"), timeout=60000)
    expect(overlay).to_contain_text("The door is locked")
    page.screenshot(path="/tmp/page-image.png")

    worker.evaluate(CLICK, ["screen", ""])
    expect(page.locator("body ~ [data-translate-anything]").last).to_contain_text(
        "Open the treasure chest", timeout=60000
    )
    page.screenshot(path="/tmp/page-screen.png")
    assert "ES:" not in requests[-1], "our own overlay must not be read again"
    print("OCR read:", [text.split("\n") for text in requests])
print("E2E images OK")
