export type Language = "ru" | "en";

export function pagePath(filename: string): string {
  return filename.replace(/(^|\/)index\.html$/, "$1") || "./";
}

const legacySections: Record<string, string> = {
  "index.html#projects": "projects.html",
  "index.html#publications": "articles.html",
  "index.html#career": "career.html",
  "career.html#tech-title": "technologies.html",
};

export function legacyDestination(
  current: URL,
  language: string,
): URL | undefined {
  const filename = current.pathname.split("/").pop() || "index.html";
  const section = legacySections[filename + current.hash];
  const requested = current.searchParams.get("lang");
  const explicit = requested === "ru" || requested === "en";
  if (!section && !explicit && !current.pathname.endsWith("/index.html"))
    return;

  let prefix = "";
  if (explicit && requested !== language)
    prefix = requested === "en" ? "en/" : "../";
  const next = new URL(pagePath(prefix + (section ?? filename)), current);
  next.search = current.search;
  if (explicit) next.searchParams.delete("lang");
  if (!section) next.hash = current.hash;
  return next;
}
