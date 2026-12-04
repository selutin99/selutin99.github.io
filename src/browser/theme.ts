type Theme = "auto" | "light" | "dark";

const storageKey = "aseliutin.theme";
const system = matchMedia("(prefers-color-scheme: dark)");
const isTheme = (value: string | null | undefined): value is Theme =>
  value === "auto" || value === "light" || value === "dark";

function readTheme(): Theme {
  const query = new URL(location.href).searchParams.get("theme");
  if (isTheme(query)) return query;
  try {
    const saved = localStorage.getItem(storageKey);
    if (isTheme(saved)) return saved;
  } catch {
    /* Local file previews can disable storage. */
  }
  return "auto";
}

let mode = readTheme();
let changedHere = false;

function paint() {
  document.documentElement.dataset.theme = mode;
  const dark = mode === "auto" ? system.matches : mode === "dark";
  for (const meta of document.querySelectorAll<HTMLMetaElement>(
    'meta[name="theme-color"]',
  )) {
    meta.content = dark ? "#161820" : "#ffffff";
  }
  for (const button of document.querySelectorAll<HTMLButtonElement>(
    "[data-theme-choice]",
  )) {
    button.setAttribute(
      "aria-pressed",
      String(button.dataset.themeChoice === mode),
    );
  }
}

function relayTheme() {
  if (
    location.protocol !== "file:" &&
    !new URL(location.href).searchParams.has("theme") &&
    !changedHere
  )
    return;
  for (const link of document.querySelectorAll<HTMLAnchorElement>(
    "a[data-site-link]",
  )) {
    const target = new URL(link.href);
    target.searchParams.set("theme", mode);
    link.href = target.href;
  }
}

paint();
system.addEventListener("change", paint);
document.addEventListener("DOMContentLoaded", () => {
  const control = document.querySelector<HTMLElement>(".themes");
  if (!control) return;
  control.hidden = false;
  control.addEventListener("click", (event) => {
    if (!(event.target instanceof Element)) return;
    const next = event.target.closest<HTMLElement>("[data-theme-choice]")
      ?.dataset.themeChoice;
    if (!isTheme(next)) return;
    mode = next;
    changedHere = true;
    try {
      localStorage.setItem(storageKey, mode);
    } catch {
      /* The links can carry the choice. */
    }
    const current = new URL(location.href);
    if (current.protocol === "file:" || current.searchParams.has("theme")) {
      current.searchParams.set("theme", mode);
      try {
        history.replaceState(null, "", current.href);
      } catch {
        /* Restricted file origin. */
      }
    }
    paint();
    relayTheme();
  });
  paint();
  relayTheme();
});
window.addEventListener("pageshow", () => {
  if (!changedHere) mode = readTheme();
  paint();
  relayTheme();
});
