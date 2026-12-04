export type Language = "ru" | "en";

export function preferredLanguage(
  explicit: string | null,
  preferences: readonly string[],
): Language {
  if (explicit === "ru" || explicit === "en") return explicit;
  for (const tag of preferences) {
    const language = tag.split("-")[0].toLowerCase();
    if (language === "ru" || language === "en") return language;
  }
  return "en";
}

const legacySections: Record<string, string> = {
  "index.html#projects": "projects.html",
  "index.html#publications": "articles.html",
  "index.html#career": "career.html",
  "career.html#tech-title": "technologies.html",
};

export function legacyPage(filename: string, hash: string): string | undefined {
  return legacySections[filename + hash];
}
