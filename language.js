(() => {
  const pageLanguage = document.documentElement.lang;
  const url = new URL(location.href);
  const explicitLanguage = url.searchParams.get("lang");
  const languages = ["ru", "en"];
  const modes = ["auto", "light", "dark"];
  const themeKey = "aseliutin.theme";
  const file = url.pathname.split("/").pop() || "index.html";
  const systemTheme = matchMedia("(prefers-color-scheme: dark)");
  const routes = ["index.html", "projects.html", "articles.html", "career.html", "technologies.html"];

  function matchLanguage() {
    const preferences = navigator.languages?.length ? navigator.languages : [navigator.language];
    const browserLanguage = preferences.map(tag => tag.toLowerCase().split("-")[0]).find(tag => languages.includes(tag));
    const selected = languages.includes(explicitLanguage) ? explicitLanguage : browserLanguage || "en";
    const oldSections = {
      "index.html#projects": "projects.html",
      "index.html#publications": "articles.html",
      "index.html#career": "career.html",
      "career.html#tech-title": "technologies.html"
    };
    const legacy = oldSections[file + location.hash];
    if (selected === pageLanguage && !legacy) return;
    const folder = selected === pageLanguage ? "./" : selected === "en" ? "en/" : "../";
    const destination = new URL(folder + (legacy || file), location.href);
    destination.search = location.search;
    destination.hash = legacy ? "" : location.hash;
    location.replace(destination.href);
  }

  function readTheme() {
    const query = new URL(location.href).searchParams.get("theme");
    if (modes.includes(query)) return query;
    try {
      const saved = localStorage.getItem(themeKey);
      if (modes.includes(saved)) return saved;
    } catch { /* Local files may have no browser storage. */ }
    return "auto";
  }

  let mode = readTheme();
  let changedHere = false;
  function paint() {
    document.documentElement.dataset.theme = mode;
    const dark = mode === "auto" ? systemTheme.matches : mode === "dark";
    document.querySelectorAll('meta[name="theme-color"]').forEach(meta => {
      meta.content = dark ? "#161820" : "#ffffff";
    });
    document.querySelectorAll("[data-theme-choice]").forEach(button => {
      button.setAttribute("aria-pressed", String(button.dataset.themeChoice === mode));
    });
  }

  function updateLinks() {
    const relayTheme = location.protocol === "file:" || new URL(location.href).searchParams.has("theme") || changedHere;
    for (const link of document.querySelectorAll("a[href]")) {
      const target = new URL(link.href);
      if (target.origin !== location.origin || !routes.includes(target.pathname.split("/").pop())) continue;
      if (link.getAttribute("href").startsWith("#")) continue;
      if (link.hasAttribute("data-language")) {
        target.hash = location.hash;
      } else if (languages.includes(explicitLanguage)) {
        target.searchParams.set("lang", explicitLanguage);
      }
      if (relayTheme) target.searchParams.set("theme", mode);
      link.href = target.href;
    }
  }

  matchLanguage();
  paint();
  window.addEventListener("languagechange", matchLanguage);
  window.addEventListener("hashchange", matchLanguage);
  systemTheme.addEventListener("change", paint);
  document.addEventListener("DOMContentLoaded", () => {
    const control = document.querySelector(".themes");
    control.hidden = false;
    control.addEventListener("click", event => {
      const next = event.target.closest("[data-theme-choice]")?.dataset.themeChoice;
      if (!modes.includes(next)) return;
      mode = next;
      try { localStorage.setItem(themeKey, mode); } catch { /* Links carry the choice between pages. */ }
      const current = new URL(location.href);
      if (location.protocol === "file:" || current.searchParams.has("theme")) {
        current.searchParams.set("theme", mode);
        try { history.replaceState(null, "", current.href); } catch { /* Some local previews disallow URL changes. */ }
      }
      changedHere = true;
      paint();
      updateLinks();
    });
    paint();
    updateLinks();
  });
  window.addEventListener("pageshow", () => {
    if (!changedHere) mode = readTheme();
    paint();
    updateLinks();
  });
})();
