// A closed-off layer for our own UI, so page styles and the translator ignore it.
{
  const TA = (globalThis.TA ??= {});

  TA.createLayer = (style) => {
    const host = document.createElement("div");
    host.dataset.translateAnything = "";
    host.className = "notranslate";
    host.style.cssText = `all: initial; z-index: 2147483647; ${style}`;
    const root = host.attachShadow({ mode: "open" });
    document.documentElement.append(host);
    return { host, root };
  };

  TA.element = (tag, style, text = "") => {
    const element = document.createElement(tag);
    element.style.cssText = style;
    element.textContent = text;
    return element;
  };
}
