// Shows the translation of a selection next to it, with voice.
{
  const TA = (globalThis.TA ??= {});
  let current = null;

  function speaker(label, text, lang) {
    const style =
      "margin:10px 6px 0 0; padding:5px 10px; border:0; border-radius:8px; cursor:pointer;" +
      "background:#ffffff1f; color:#fff; font:600 12px system-ui;";
    const button = TA.element("button", style, label);
    button.addEventListener("click", () => {
      speechSynthesis.cancel();
      const speech = new SpeechSynthesisUtterance(text);
      if (lang) speech.lang = lang;
      speechSynthesis.speak(speech);
    });
    return button;
  }

  TA.clearBubble = () => current?.remove();

  TA.showBubble = ({ text, result, target, meanings }) => {
    current?.remove();
    const range = getSelection().rangeCount ? getSelection().getRangeAt(0) : null;
    const rect = range?.getBoundingClientRect() ?? { left: 20, bottom: 20 };
    const left = Math.max(8, Math.min(rect.left, innerWidth - 340));
    const top = Math.max(8, Math.min(rect.bottom + 8, innerHeight - 160));
    const { host, root } = TA.createLayer(`position:fixed; left:${left}px; top:${top}px;`);
    const card = TA.element(
      "div",
      "width:300px; max-height:240px; overflow:auto; padding:14px; border-radius:16px;" +
        "background:#0b2b28f7; color:#f0fdfa; font:14px/1.5 system-ui; border:1px solid #5eead480;" +
        "box-shadow:0 12px 32px #0007;",
    );
    const close = TA.element(
      "button",
      "float:right; border:0; background:none; color:#9cc5be; cursor:pointer; font-size:14px;",
      "✕",
    );
    close.addEventListener("click", () => host.remove());
    const original = document.documentElement.lang;
    card.append(
      close,
      TA.element("div", "white-space:pre-wrap;", result),
      TA.element(
        "div",
        `display:${meanings ? "block" : "none"}; margin-top:8px; padding-top:8px;` +
          "border-top:1px solid #ffffff26; color:#cfe9e4; font:13px/1.5 system-ui;",
        meanings,
      ),
      speaker("🔊 Traducción", result, target),
      speaker("🔊 Original", text, original),
    );
    root.append(card);
    current = host;
  };
}
