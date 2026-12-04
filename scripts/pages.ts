import { readFileSync } from "node:fs";
import { join } from "node:path";
import { renderFile } from "pug";
import { src } from "./paths";
import type { Language } from "../src/shared/language";

type Json = string | number | boolean | null | Json[] | { [key: string]: Json };
interface Page {
  id: string;
  label: string;
  title: string;
  description: string;
  icon: string;
  script?: string;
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

export function renderPages() {
  const pages = [];
  const siteData = readData("site");
  const linkData = readData("links");
  for (const { id: language } of languages) {
    const site = localize(siteData, language) as { pages: Page[] } & Record<
      string,
      unknown
    >;
    const links = localize(linkData, language);
    const prefix = language === "en" ? "../" : "";
    for (const page of site.pages) {
      const languageUrl = (target: Language) =>
        prefix +
        (target === "en" ? "en/" : "") +
        page.id +
        ".html?lang=" +
        target;
      const filename = (language === "en" ? "en/" : "") + page.id + ".html";
      const html = renderFile(join(src, "templates/pages", page.id + ".pug"), {
        doctype: "html",
        pretty: true,
        site,
        links,
        page,
        language,
        languages,
        languageUrl,
        alternate: language === "ru" ? "en" : "ru",
        assets: prefix + "assets/",
        content: localize(
          readData(page.id === "index" ? "home" : page.id),
          language,
        ),
      });
      pages.push({ filename, html, language, title: page.title });
    }
  }
  return pages;
}
