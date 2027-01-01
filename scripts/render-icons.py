"""Renders assets/icon.svg to every icon file, and writes the logo for light and dark pages."""
from pathlib import Path

from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.ttLib import TTFont
from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
BRAND = ROOT / "docs" / "marca"
SVG = (ROOT / "assets" / "icon.svg").read_text()
FONT = "/usr/share/fonts/opentype/inter/InterDisplay-SemiBold.otf"
NAME = "tradúcelo"
AMBER = "#F59E0B"


def wordmark(ink):
    """Letters become outlines so the logo looks the same without the font installed."""
    font = TTFont(FONT)
    glyphs, cmap = font.getGlyphSet(), font.getBestCmap()
    paths, x = [], 0
    for char in NAME:
        name = cmap[ord(char)]
        pen = SVGPathPen(glyphs)
        glyphs[name].draw(pen)
        shape = f'<path transform="translate({x} 0)" d="{pen.getCommands()}"'
        if char == "ú":  # the accent mark carries the brand colour
            paths.append(f'{shape} clip-path="url(#letra)"/>{shape} clip-path="url(#tilde)" fill="{AMBER}"/>')
        else:
            paths.append(f"{shape}/>")
        x += glyphs[name].width - 20
    unit = font["head"].unitsPerEm
    scale = 250 / unit
    width = 620 + round(x * scale)
    icon = SVG[SVG.index(">") + 1 : SVG.rindex("</svg>")]
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {width} 512" role="img" '
        f'aria-label="{NAME}"><clipPath id="letra"><rect x="-200" y="-500" width="1600" height="1650"/></clipPath>'
        f'<clipPath id="tilde"><rect x="-200" y="1150" width="1600" height="900"/></clipPath>{icon}<g transform="translate(620 340) scale({scale} {-scale})" '
        f'fill="{ink}">{"".join(paths)}</g></svg>\n'
    )


BRAND.mkdir(parents=True, exist_ok=True)
for theme, ink in (("claro", "#111318"), ("oscuro", "#F4F5F9")):
    (BRAND / f"logo-{theme}.svg").write_text(wordmark(ink))
(BRAND / "icono.svg").write_text(SVG)

master = BRAND / "icono-1024.png"
with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path="/usr/bin/google-chrome")
    page = browser.new_page(viewport={"width": 1024, "height": 1024})
    page.set_content(f"<style>body{{margin:0}}svg{{width:1024px;height:1024px}}</style>{SVG}")
    page.screenshot(path=master, omit_background=True)
    browser.close()

image = Image.open(master).convert("RGBA")
targets = {f"extension/icons/{size}.png": size for size in (16, 32, 48, 128)}
targets |= {"apps/desktop/src-tauri/icons/icon.png": 512, "apps/desktop/ui/icon.png": 128}
for path, size in targets.items():
    (ROOT / path).parent.mkdir(parents=True, exist_ok=True)
    image.resize((size, size), Image.LANCZOS).save(ROOT / path)
sizes = [(s, s) for s in (16, 24, 32, 48, 64, 128, 256)]
image.save(ROOT / "apps/desktop/src-tauri/icons/icon.ico", sizes=sizes)
image.save(BRAND / "favicon.ico", sizes=sizes[:4])
