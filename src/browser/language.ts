import { legacyDestination } from "../shared/language";

function updateLanguageLinks() {
  const next = legacyDestination(
    new URL(location.href),
    document.documentElement.lang,
  );
  if (next) {
    location.replace(next.href);
    return;
  }
  for (const link of document.querySelectorAll<HTMLAnchorElement>(
    "a[data-language]",
  )) {
    link.hash = location.hash;
  }
}

updateLanguageLinks();
window.addEventListener("hashchange", updateLanguageLinks);
window.addEventListener("pageshow", updateLanguageLinks);
