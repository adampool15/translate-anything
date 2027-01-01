// Finds an image of the page, also inside web components, and its best version.
{
  const TA = (globalThis.TA ??= {});

  function* imagesIn(root) {
    yield* root.querySelectorAll("img");
    for (const element of root.querySelectorAll("*")) {
      if (element.shadowRoot) yield* imagesIn(element.shadowRoot);
    }
  }

  TA.findImage = (src) => {
    const matches = [...imagesIn(document)].filter((img) => img.currentSrc === src || img.src === src);
    // The same picture can also be a blurred backdrop or a hidden slide.
    const area = (img) => img.getBoundingClientRect().width * img.getBoundingClientRect().height;
    return matches.sort((a, b) => area(b) - area(a))[0];
  };

  /** Pages often show a reduced copy whose small letters cannot be read. */
  TA.largestSource = (src) => {
    const candidates = [...(TA.findImage(src)?.srcset ?? "").matchAll(/(\S*[^,\s])\s+([\d.]+)[wx]/g)];
    const largest = candidates.sort((a, b) => b[2] - a[2])[0];
    const url = largest && new URL(largest[1], document.baseURI);
    return /^https?:$/.test(url?.protocol) ? url.href : src;
  };
}
