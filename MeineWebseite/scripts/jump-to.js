// jump-to.js – scrollt zur ersten Fundstelle von ?find=... und markiert kurz

(function () {
  const params = new URLSearchParams(location.search);
  const q = params.get("find");
  if (!q || q.trim().length < 1) return;

  const root = document.querySelector("main") || document.body;
  const walker = document.createTreeWalker(
    root,
    NodeFilter.SHOW_TEXT,
    {
      acceptNode(node) {
        if (!node.nodeValue) return NodeFilter.FILTER_REJECT;
        const p = node.parentElement;
        if (!p) return NodeFilter.FILTER_REJECT;
        const tag = p.tagName.toLowerCase();
        if (["script", "style", "noscript"].includes(tag)) return NodeFilter.FILTER_REJECT;
        const cs = getComputedStyle(p);
        if (cs.display === "none" || cs.visibility === "hidden") return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
    }
  );

  const qLower = q.toLowerCase();
  let hitSpan = null;

  while (walker.nextNode()) {
    const node = walker.currentNode;
    const text = node.nodeValue;
    const idx = text.toLowerCase().indexOf(qLower);
    if (idx !== -1) {
      const before = document.createTextNode(text.slice(0, idx));
      const match  = document.createTextNode(text.slice(idx, idx + q.length));
      const after  = document.createTextNode(text.slice(idx + q.length));
      const span   = document.createElement("span");
      span.id = "__findHit";
      span.className = "find-hit";
      span.appendChild(match);

      const parent = node.parentNode;
      parent.replaceChild(after, node);
      parent.insertBefore(span, after);
      parent.insertBefore(before, span);

      hitSpan = span;
      break;
    }
  }

  if (hitSpan) {
    hitSpan.setAttribute("tabindex", "-1");
    hitSpan.scrollIntoView({ behavior: "smooth", block: "center" });
    hitSpan.focus({ preventScroll: true });

    // URL bereinigen (entfernt ?find=...)
    const cleanUrl = location.href.replace(/\?find=[^#]*/i, "").replace(/[?&]$/, "");
    history.replaceState(null, "", cleanUrl);

    // Markierung bei erstem Klick entfernen
    const clear = () => {
      hitSpan.replaceWith(document.createTextNode(hitSpan.textContent));
      document.removeEventListener("click", clear);
    };
    document.addEventListener("click", clear);
  }
})();
