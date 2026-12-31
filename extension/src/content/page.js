// Translates a document in place, follows later changes and can restore it.
{
  const TA = (globalThis.TA ??= {});

  TA.createPage = (doc, translate) => {
    const originals = new Map(); // node -> { source, shown }
    const queue = new Set();
    let observer = null;
    let timer = null;

    const watch = (root) =>
      observer.observe(root, {
        subtree: true,
        childList: true,
        characterData: true,
        attributeFilter: ["class", "style", "hidden", "open"], // hidden text being shown
      });

    const isOwnOutput = (node) => originals.get(node)?.shown === node.nodeValue;

    function collect(root) {
      TA.walk(root, (node) => isOwnOutput(node) || queue.add(node), watch);
      if (queue.size && !timer) timer = setTimeout(flush, 100);
    }

    function flush() {
      timer = null;
      const nodes = [...queue];
      queue.clear();
      // Small groups show results sooner and contain the damage of a failed request.
      for (let at = 0; at < nodes.length; at += 40) translateNodes(nodes.slice(at, at + 40));
    }

    async function translateNodes(nodes) {
      const sources = nodes.map((node) => node.nodeValue);
      const results = await translate(sources.map(TA.normalize));
      nodes.forEach((node, index) => apply(node, sources[index], results[index]));
    }

    function apply(node, source, result) {
      // Skip nodes the page changed while we were waiting, or after stopping.
      if (!observer || !result || node.nodeValue !== source) return;
      const [, before, , after] = source.match(/^(\s*)([\s\S]*?)(\s*)$/);
      const shown = before + result + after;
      originals.set(node, { source, shown });
      node.nodeValue = shown;
    }

    return {
      start() {
        if (observer) return;
        observer = new MutationObserver((changes) => {
          for (const change of changes) {
            if (change.type === "childList") change.addedNodes.forEach(collect);
            else collect(change.target);
          }
        });
        watch(doc.body);
        collect(doc.body);
      },
      stop() {
        observer?.disconnect();
        observer = null;
        queue.clear();
        for (const [node, { source, shown }] of originals) {
          if (node.nodeValue === shown) node.nodeValue = source;
        }
        originals.clear();
      },
    };
  };
}
