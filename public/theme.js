try {
  document.documentElement.dataset.theme =
    localStorage.getItem("folio-mode") || "light";
} catch {}
