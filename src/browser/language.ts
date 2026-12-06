import { legacyPage, preferredLanguage } from "../shared/language";

const current = new URL(location.href);
const requested = current.searchParams.get("lang");
const pageLanguage = document.documentElement.lang;
const filename = current.pathname.split("/").pop() || "index.html";

function matchLanguage() {
  // Only the entry directory negotiates language. Localized page URLs stay stable.
  const entry = pageLanguage === "ru" && current.pathname.endsWith("/");
  const language = preferredLanguage(
    requested === "ru" || requested === "en" || entry
      ? requested
      : pageLanguage,
    navigator.languages.length ? navigator.languages : [navigator.language],
  );
  const legacy = legacyPage(filename, location.hash);
  if (language === pageLanguage && !legacy) return;

  const prefix =
    language === pageLanguage ? "./" : language === "en" ? "en/" : "../";
  const next = new URL(prefix + (legacy ?? filename), current);
  next.search = location.search;
  next.hash = legacy ? "" : location.hash;
  location.replace(next.href);
}

function updateLinks() {
  for (const link of document.querySelectorAll<HTMLAnchorElement>(
    "a[data-site-link]",
  )) {
    const target = new URL(link.href);
    if (link.hasAttribute("data-language")) target.hash = location.hash;
    else if (requested === "ru" || requested === "en")
      target.searchParams.set("lang", requested);
    link.href = target.href;
  }
}

matchLanguage();
window.addEventListener("languagechange", matchLanguage);
window.addEventListener("hashchange", () => {
  matchLanguage();
  updateLinks();
});
document.addEventListener("DOMContentLoaded", updateLinks);
window.addEventListener("pageshow", updateLinks);
