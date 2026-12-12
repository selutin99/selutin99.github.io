import { readFileSync } from "node:fs";
import { join } from "node:path";
import { renderFile } from "pug";
import { src } from "./paths";
import { profilePageJson } from "./seo";
import { experienceYears, jobPeriod } from "../src/shared/experience";
import type { Language } from "../src/shared/language";

type Json = string | number | boolean | null | Json[] | { [key: string]: Json };
interface Page {
  id: string;
  label: string;
  description: string;
  icon: string;
  script?: string;
  stylesheet?: string;
}

const languages = [
  { id: "ru", name: "Русский" },
  { id: "en", name: "English" },
] as const;

function readData(name: string): Json {
  return JSON.parse(
    readFileSync(join(src, "data", name + ".json"), "utf8"),
  ) as Json;
}

function localize(value: Json, language: Language): Json {
  if (Array.isArray(value))
    return value.map((item) => localize(item, language));
  if (value === null || typeof value !== "object") return value;
  if (Object.hasOwn(value, "ru") && Object.hasOwn(value, "en"))
    return localize(value[language], language);
  return Object.fromEntries(
    Object.entries(value).map(([key, item]) => [key, localize(item, language)]),
  );
}

export function renderNotFound(base?: URL): string {
  return renderFile(join(src, "templates/not-found.pug"), {
    doctype: "html",
    rootPath: base?.pathname ?? "/",
  });
}

export function renderPages(base?: URL) {
  const pages = [];
  const siteData = readData("site");
  const linkData = readData("links");
  const career = readData("career") as {
    jobs: { start: { value: string }; end?: { value: string } }[];
  };
  const periods = career.jobs.map(({ start, end }) =>
    jobPeriod(start.value, end?.value),
  );
  const experience = { periods, years: experienceYears(periods) };
  for (const { id: language } of languages) {
    const site = localize(siteData, language) as {
      name: string;
      pages: Page[];
    } & Record<string, unknown>;
    const links = localize(linkData, language) as Record<
      string,
      { url: string }
    >;
    const prefix = language === "en" ? "../" : "";
    const publicUrl = (path: string) =>
      base ? new URL(path, base).href : prefix + path;
    for (const page of site.pages) {
      const pathFor = (target: Language) =>
        (target === "en" ? "en/" : "") + page.id + ".html";
      const filename = pathFor(language);
      const pageUrl = (target: Language) => publicUrl(pathFor(target));
      const languageUrl = (target: Language) =>
        prefix + pathFor(target) + "?lang=" + target;
      const dataName = page.id === "index" ? "home" : page.id;
      const content = localize(
        dataName === "career" ? career : readData(dataName),
        language,
      );
      let profileJson: string | undefined;
      if (page.id === "index") {
        const home = content as { role: string; portrait: string };
        profileJson = profilePageJson(pageUrl(language), language, {
          name: site.name,
          jobTitle: home.role,
          image: publicUrl("assets/" + home.portrait),
          sameAs: [
            links.orcid.url,
            links.github.url,
            links.linkedin.url,
            links.institute.url,
          ],
        });
      }
      const stylesheet = page.stylesheet ?? page.id;
      const html = renderFile(join(src, "templates/pages", page.id + ".pug"), {
        doctype: "html",
        pretty: true,
        site,
        links,
        page,
        stylesheet,
        language,
        languages,
        languageUrl,
        pageUrl,
        entryUrl: base?.href ?? prefix + "./",
        profileJson,
        experience,
        assets: prefix + "assets/",
        content,
      });
      pages.push({ filename, html, stylesheet });
    }
  }
  return pages;
}
