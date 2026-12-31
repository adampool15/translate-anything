// Shows the translation of a selection next to it, with voice.
{
  const TA = (globalThis.TA ??= {});
  let current = null;

  function speaker(label, text, lang) {
    const button = TA.element("button", "margin:6px 6px 0 0; cursor:pointer;", label);
    button.addEventListener("click", () => {
      speechSynthesis.cancel();
      const speech = new SpeechSynthesisUtterance(text);
      if (lang) speech.lang = lang;
      speechSynthesis.speak(speech);
    });
    return button;
  }

  TA.clearBubble = () => current?.remove();

  TA.showBubble = ({ text, result, target }) => {
    current?.remove();
    const range = getSelection().rangeCount ? getSelection().getRangeAt(0) : null;
    const rect = range?.getBoundingClientRect() ?? { left: 20, bottom: 20 };
    const left = Math.max(8, Math.min(rect.left, innerWidth - 340));
    const top = Math.max(8, Math.min(rect.bottom + 8, innerHeight - 160));
    const { host, root } = TA.createLayer(`position:fixed; left:${left}px; top:${top}px;`);
    const card = TA.element(
      "div",
      "width:300px; max-height:240px; overflow:auto; padding:10px 12px; border-radius:8px;" +
        "background:#1f2328; color:#fff; font:14px/1.4 system-ui; box-shadow:0 4px 16px #0006;",
    );
    const close = TA.element("button", "float:right; cursor:pointer;", "✕");
    close.addEventListener("click", () => host.remove());
    const original = document.documentElement.lang;
    card.append(
      close,
      TA.element("div", "white-space:pre-wrap;", result),
      speaker("🔊 Traducción", result, target),
      speaker("🔊 Original", text, original),
    );
    root.append(card);
    current = host;
  };
}
