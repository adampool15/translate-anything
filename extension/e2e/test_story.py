from playwright.sync_api import expect

from harness import activate, chrome, open_popup, requests

with chrome("story.html") as (context, worker, page, base):
    activate(open_popup(context, worker), base + "story.html")
    expect(page.locator("#passage p").first).to_have_text("ES:You wake up in a small room")
    page.wait_for_timeout(500)
    assert not any("Hidden chapter" in text for text in requests), "hidden text must not be sent"
    expect(page.locator("tw-passagedata").first).to_contain_text("Hidden chapter 0")

    page.locator("button").click()
    expect(page.locator("#journal p")).to_have_text("ES:Your secret journal")
    expect(page.locator("#passage p").nth(1)).to_have_text("ES:A key lies under the bed")
print("E2E story OK")
