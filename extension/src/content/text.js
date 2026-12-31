// Finds the visible text that is safe to send for translation.
globalThis.Nomas ??= {};

// Fields, editors and code may hold private or literal content.
const SKIP =
  "script, style, noscript, textarea, input, code, pre, kbd, samp, [translate=no], .notranslate";

Nomas.normalize = (text) => text.replace(/\s+/g, " ").trim();

Nomas.isTranslatable = (node) => {
  const parent = node.parentElement;
  if (!parent || parent.isContentEditable) return false;
  // Some games mark the whole document as not translatable; the user asked anyway.
  const skipped = parent.closest(SKIP);
  if (skipped && !skipped.matches("html, body")) return false;
  return /\p{L}{2}/u.test(node.nodeValue);
};

/** Calls `visit` on every root (document and open shadow roots) and text node below it. */
Nomas.walk = (root, onText, onShadow) => {
  if (root.nodeType === Node.TEXT_NODE) {
    if (Nomas.isTranslatable(root)) onText(root);
    return;
  }
  if (root.shadowRoot) {
    onShadow(root.shadowRoot);
    Nomas.walk(root.shadowRoot, onText, onShadow);
  }
  for (const child of root.childNodes) Nomas.walk(child, onText, onShadow);
};
