"""Theme choice in the popup and offline meanings next to a selection."""
from playwright.sync_api import expect

from harness import chrome, open_popup

with chrome() as (context, worker, page, base):
    popup = open_popup(context, worker)
    popup.select_option("#theme", "dark")
    expect(popup.locator("html")).to_have_attribute("data-theme", "dark")
    popup.screenshot(path="/tmp/popup-dark.png", full_page=True)
    popup.select_option("#theme", "light")
    expect(popup.locator("html")).to_have_attribute("data-theme", "light")
    popup.close()
    page.bring_to_front()
    worker.evaluate("""async () => {
      const [tab] = await chrome.tabs.query({ active: true });
      chrome.contextMenus.onClicked.dispatch(
        { menuItemId: "selection", frameId: 0, selectionText: "doors" }, tab);
    }""")
    bubble = page.locator("[data-translate-anything]").last
    expect(bubble).to_contain_text("door: (sust.) puerta")
    page.screenshot(path="/tmp/bubble.png")
print("E2E theme and dictionary OK")
