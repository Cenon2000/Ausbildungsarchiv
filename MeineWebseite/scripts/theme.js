// scripts/theme.js
(() => {
  const STORAGE_KEY = "color-scheme"; // "system" | "light" | "dark"
  const root = document.documentElement;

  const apply = (mode) => {
    // System = KEINE Theme-Klasse -> Standard aus :root
    root.classList.remove("light-mode", "dark-mode");
    if (mode === "light") root.classList.add("light-mode");
    if (mode === "dark")  root.classList.add("dark-mode");
  };

  const setAria = (mode) => {
    document.querySelectorAll('.theme-swatches [data-theme]').forEach(btn => {
      const active = btn.getAttribute("data-theme") === mode;
      btn.setAttribute("aria-pressed", String(active));
      btn.setAttribute("aria-checked", String(active));
      btn.classList.toggle("is-active", active);
    });
  };

  const saved = localStorage.getItem(STORAGE_KEY);
  const initial = (saved === "light" || saved === "dark" || saved === "system") ? saved : "system";

  // Anwenden
  apply(initial);
  setAria(initial);

  // Klick-Handling
  document.addEventListener("click", (e) => {
    const btn = e.target.closest('.theme-swatches [data-theme]');
    if (!btn) return;

    const mode = btn.getAttribute("data-theme"); // "system" | "light" | "dark"
    localStorage.setItem(STORAGE_KEY, mode);
    apply(mode);
    setAria(mode);
  });

  // (Optional) Tastatur-Links/Rechts durch die Swatches
  document.addEventListener("keydown", (e) => {
    if (!e.target.closest('.theme-swatches')) return;
    if (!["ArrowLeft","ArrowRight"].includes(e.key)) return;
    const btns = [...document.querySelectorAll('.theme-swatches [data-theme]')];
    const idx  = btns.findIndex(b => b.getAttribute("aria-pressed") === "true");
    let next   = idx >= 0 ? idx : 0;
    next = e.key === "ArrowRight" ? (next + 1) % btns.length : (next - 1 + btns.length) % btns.length;
    btns[next].click();
    btns[next].focus();
    e.preventDefault();
  });
})();
