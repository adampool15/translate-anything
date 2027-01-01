// Paints translated text over an image or over the visible part of the page.
{
  const TA = (globalThis.TA ??= {});
  let layer = null;

  function areaOf(src) {
    const image = src && [...document.images].find((img) => img.currentSrc === src || img.src === src);
    if (!image) return { position: "fixed", left: 0, top: 0, width: innerWidth };
    const rect = image.getBoundingClientRect();
    return { position: "absolute", left: rect.left + scrollX, top: rect.top + scrollY, width: rect.width };
  }

  function boxElement(box, scale) {
    const size = Math.max(11, Math.min(22, box.height * scale * 0.5));
    return TA.element(
      "div",
      `position:absolute; left:${box.x * scale}px; top:${box.y * scale}px;` +
        `width:${box.width * scale}px; min-height:${box.height * scale}px;` +
        `background:#1b1e2df2; color:#fff; font:600 ${size}px/1.25 system-ui;` +
        "border-radius:8px; padding:2px 6px; box-shadow:0 2px 10px #0006;",
      box.text,
    );
  }

  TA.clearOverlay = () => layer?.remove();

  TA.showOverlay = ({ src, width, boxes, notice }) => {
    TA.clearOverlay();
    const area = areaOf(src);
    const { host, root } = TA.createLayer(
      `position:${area.position}; left:${area.left}px; top:${area.top}px; cursor:pointer;`,
    );
    host.title = "Clic para quitar la traducción";
    host.addEventListener("click", () => host.remove());
    if (notice) {
      const style =
        "margin:12px; padding:10px 14px; border-radius:12px; background:#1b1e2d; color:#fff;" +
        "font:600 14px system-ui; box-shadow:0 8px 24px #0006;";
      root.append(TA.element("div", style, notice));
    } else {
      root.append(...boxes.map((box) => boxElement(box, area.width / width)));
    }
    layer = host;
    // A capture of the visible area is stale as soon as the page moves.
    if (area.position === "fixed") {
      addEventListener("scroll", () => host.remove(), { once: true, capture: true });
    }
  };
}
