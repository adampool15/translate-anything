"""Renders assets/icon.svg to the PNG and ICO files of the extension and the app."""
from pathlib import Path

from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
SVG = (ROOT / "assets" / "icon.svg").read_text()

with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path="/usr/bin/google-chrome")
    page = browser.new_page(viewport={"width": 512, "height": 512})
    page.set_content(f"<style>body{{margin:0}}svg{{width:512px;height:512px}}</style>{SVG}")
    master = ROOT / "assets" / "icon.png"
    page.screenshot(path=master, omit_background=True)
    browser.close()

image = Image.open(master).convert("RGBA")
targets = {f"extension/icons/{size}.png": size for size in (16, 32, 48, 128)}
targets |= {"apps/desktop/src-tauri/icons/icon.png": 512}
for path, size in targets.items():
    (ROOT / path).parent.mkdir(parents=True, exist_ok=True)
    image.resize((size, size), Image.LANCZOS).save(ROOT / path)
ico = ROOT / "apps/desktop/src-tauri/icons/icon.ico"
image.save(ico, sizes=[(s, s) for s in (16, 24, 32, 48, 64, 128, 256)])
