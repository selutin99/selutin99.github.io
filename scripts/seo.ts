import { pagePath, type Language } from "../src/shared/language";

interface Person {
  name: string;
  jobTitle: string;
  image: string;
  sameAs: string[];
}

export function profilePageJson(
  url: string,
  language: Language,
  person: Person,
) {
  return JSON.stringify({
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    url,
    inLanguage: language,
    mainEntity: { "@type": "Person", ...person },
  }).replaceAll("<", "\\u003c");
}

export function publicBaseUrl(value = process.env.SITE_URL): URL | undefined {
  if (!value?.trim()) return undefined;
  const url = new URL(value.trim());
  if (
    !["http:", "https:"].includes(url.protocol) ||
    url.username ||
    url.password ||
    url.search ||
    url.hash
  )
    throw new Error(
      "SITE_URL must be an HTTP(S) base URL without credentials, query or fragment",
    );
  if (!url.pathname.endsWith("/")) url.pathname += "/";
  return url;
}

export function sitemapXml(
  base: URL,
  pages: ReadonlyArray<{ filename: string }>,
) {
  const entries = pages.map(({ filename }) => {
    const url = new URL(pagePath(filename), base).href
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;");
    return "  <url><loc>" + url + "</loc></url>";
  });
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...entries,
    "</urlset>",
    "",
  ].join("\n");
}
