// ------------------------------
// Konfiguration
// ------------------------------
const PAGES = [
  "CPU.html",
  "RAM.html",
  "GPU.html",
  "Switch.html",
  "Hub.html",
  // weitere Seiten hier eintragen…
];

const MAX_SUGGESTIONS = 10;
const MAX_SNIPPET_LEN = 120;

// ------------------------------
// Utilities
// ------------------------------
const $$ = sel => document.querySelector(sel);
const escapeReg = s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function highlightSnippet(text, query) {
  const re = new RegExp(escapeReg(query), "ig");
  return text.replace(re, m => `<mark>${m}</mark>`);
}

// Neu: baut einen Deep-Link mit ?find=...
function makeDeepLinkUrl(url, query) {
  return `${url}?find=${encodeURIComponent(query)}`;
}

function extractSegments(htmlString) {
  // Inhalte extrahieren: h1–h3, p, li
  const dom = new DOMParser().parseFromString(htmlString, "text/html");
  const nodes = dom.querySelectorAll("h1,h2,h3,p,li");
  const out = [];
  nodes.forEach((el, idx) => {
    const text = (el.textContent || "").trim().replace(/\s+/g, " ");
    if (text.length) out.push({ text, idx });
  });
  // Seitentitel:
  const title = (dom.querySelector("title")?.textContent || "").trim();
  return { segments: out, title };
}

function makeSnippet(full, q) {
  const i = full.toLowerCase().indexOf(q.toLowerCase());
  if (i < 0) return full.slice(0, MAX_SNIPPET_LEN);
  const start = Math.max(0, i - Math.floor(MAX_SNIPPET_LEN / 3));
  const end = Math.min(full.length, i + q.length + Math.floor(2 * MAX_SNIPPET_LEN / 3));
  let snip = full.slice(start, end);
  if (start > 0) snip = "…" + snip;
  if (end < full.length) snip = snip + "…";
  return snip;
}

function debounce(fn, ms=200) {
  let t; return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), ms); };
}

// ------------------------------
// Index Cache
// ------------------------------
const pageCache = new Map(); // url -> { title, segments }
async function getPageIndex(url) {
  if (pageCache.has(url)) return pageCache.get(url);
  try {
    const res = await fetch(url, { credentials: "same-origin" });
    const html = await res.text();
    const parsed = extractSegments(html);
    pageCache.set(url, parsed);
    return parsed;
  } catch (e) {
    console.warn("Fetch failed for", url, e);
    pageCache.set(url, { title: url, segments: [] });
    return pageCache.get(url);
  }
}

// ------------------------------
// Suche
// ------------------------------
async function searchAll(query) {
  if (!query || query.trim().length < 2) return [];
  const q = query.trim();
  const results = [];

  await Promise.all(PAGES.map(async (url) => {
    const { title, segments } = await getPageIndex(url);
    for (const seg of segments) {
      if (seg.text.toLowerCase().includes(q.toLowerCase())) {
        const snippet = makeSnippet(seg.text, q);
        results.push({
          url,
          title: title || url,
          snippet,
          query: q
        });
      }
    }
  }));

  // Relevanz: Treffer mit query näher am Anfang + kürzerer Snippet
  results.sort((a, b) => a.snippet.toLowerCase().indexOf(a.query.toLowerCase()) - b.snippet.toLowerCase().indexOf(b.query.toLowerCase()));
  return results.slice(0, MAX_SUGGESTIONS);
}

function renderSuggestions(items, host) {
  host.innerHTML = "";
  if (!items.length) {
    host.innerHTML = `<div class="empty">Keine Treffer</div>`;
    host.classList.add("visible");
    return;
  }
  const html = items.map(r => {
    const snippetHL = highlightSnippet(r.snippet, r.query);
    return `
      <a href="${makeDeepLinkUrl(r.url, r.query)}" class="item">
        <strong>${r.title}</strong>
        <span class="meta">${snippetHL}</span>
      </a>
    `;
  }).join("");
  host.innerHTML = html;
  host.classList.add("visible");
}

// ------------------------------
// Boot
// ------------------------------
window.addEventListener("DOMContentLoaded", () => {
  const input = $$("#q"); // dein Suchfeld
  const box = $$("#search-suggestions"); // Container, den du eingefügt hast
  if (!input || !box) return;

  const doSearch = debounce(async () => {
    const val = input.value;
    if (!val || val.trim().length < 2) {
      box.classList.remove("visible");
      box.innerHTML = "";
      return;
    }
    const items = await searchAll(val);
    renderSuggestions(items, box);
  }, 220);

  input.addEventListener("input", doSearch);

  // Schließen bei Klick außerhalb
  document.addEventListener("click", (e) => {
    if (!box.contains(e.target) && e.target !== input) {
      box.classList.remove("visible");
    }
  });

  // Mit Escape schließen
  input.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      box.classList.remove("visible");
      box.innerHTML = "";
      input.blur();
    }
  });
});
