(function () {
  const TARGET_URL = "monatsberichte.html";
  const TOTAL = 36; // deine Zielanzahl
  const plannedEl = document.getElementById("mb-planned");
  const writtenEl = document.getElementById("mb-written");
  if (!plannedEl || !writtenEl) return;

  // prüft, ob die verlinkte HTML wirklich existiert
  async function linkExists(href) {
    try {
      // absolute URL aus relativem href zur monatsberichte.html bilden
      const url = new URL(href, location.origin + "/" + TARGET_URL.replace(/[^/]+$/, ""));
      // zuerst HEAD versuchen, Fallback GET (manche Server erlauben kein HEAD)
      let res = await fetch(url, { method: "HEAD", credentials: "same-origin" });
      if (!res.ok) res = await fetch(url, { method: "GET", credentials: "same-origin" });
      return res.ok;
    } catch { return false; }
  }

  async function updateStats() {
    let planned = 0;
    let written = 0;

    try {
      const res = await fetch(TARGET_URL, { credentials: "same-origin" });
      const html = await res.text();
      const dom = new DOMParser().parseFromString(html, "text/html");

      // alle Themen-Links in den Cards der Monatsberichte-Seite
      const links = dom.querySelectorAll(".card .card_items a[role='menuitem']");
      // gezählt werden nur <a> mit Text != "-"
      const meaningful = Array.from(links).filter(a => (a.textContent || "").trim() !== "-");
      planned = meaningful.length;

      // von diesen: „geschrieben“, wenn href auf eine echte .html zeigt
      const candidates = meaningful.filter(a => {
        const href = (a.getAttribute("href") || "").trim();
        return href && /\.html?$/.test(href) && href !== "#";
      });

      // Existenzprüfung parallel (max. 8 gleichzeitige Requests drosseln)
      const pool = 8;
      let i = 0, okCount = 0;
      async function worker() {
        while (i < candidates.length) {
          const idx = i++; 
          if (await linkExists(candidates[idx].getAttribute("href"))) okCount++;
        }
      }
      await Promise.all(Array.from({ length: Math.min(pool, candidates.length) }, worker));
      written = okCount;

    } catch (e) {
      console.warn("Konnte monatsberichte.html nicht auslesen:", e);
    }

    // Grenzen & Anzeige
    const plannedClamped = Math.min(planned, TOTAL);
    const writtenClamped = Math.min(written, TOTAL);
    plannedEl.textContent = `${plannedClamped}`;
    writtenEl.textContent = `${writtenClamped}`;
  }

  // beim Laden + alle 5 Minuten aktualisieren
  updateStats();
  setInterval(updateStats, 5 * 60 * 1000);
})();

