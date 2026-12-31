// Finds the visible text that is safe to send for translation.
{
  const TA = (globalThis.TA ??= {});

  // Fields, editors and code may hold private or literal content.
  const SKIP =
    "script, style, noscript, textarea, input, code, pre, kbd, samp, [translate=no], .notranslate";
  const HAS_WORD = /\p{L}{2}|[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u;

  TA.normalize = (text) => text.replace(/\s+/g, " ").trim();

  TA.isTranslatable = (node) => {
    const parent = node.parentElement;
    if (!parent || parent.isContentEditable) return false;
    // Some games mark the whole document as not translatable; the user asked anyway.
    const skipped = parent.closest(SKIP);
    if (skipped && !skipped.matches("html, body")) return false;
    // Games keep their whole script hidden in the page: translate only what is shown.
    if (!parent.checkVisibility({ visibilityProperty: true })) return false;
    return HAS_WORD.test(node.nodeValue);
  };

  /** Calls `onText` on every text node, entering open shadow roots. */
  TA.walk = (root, onText, onShadow) => {
    if (root.nodeType === Node.TEXT_NODE) {
      if (TA.isTranslatable(root)) onText(root);
      return;
    }
    if (root.shadowRoot && !root.dataset.translateAnything) {
      onShadow(root.shadowRoot);
      TA.walk(root.shadowRoot, onText, onShadow);
    }
    for (const child of root.childNodes) TA.walk(child, onText, onShadow);
  };
}
