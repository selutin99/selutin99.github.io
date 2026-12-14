import { strict as assert } from "node:assert";
import { test } from "node:test";
import { legacyDestination } from "../src/shared/language";
import {
  experienceYears,
  jobPeriod,
  monthIndex,
  monthsWorked,
  formatDuration,
} from "../src/shared/experience";

const base = new URL("https://example.org/portfolio/");
function destination(path: string) {
  const current = new URL(path, base);
  return legacyDestination(current, path.startsWith("en/") ? "en" : "ru")?.href;
}

test("canonical pages and ordinary anchors never redirect", () => {
  for (const path of [
    "./",
    "en/",
    "en/#main",
    "articles.html#top",
    "?theme=dark",
    "?lang=fr",
  ])
    assert.equal(destination(path), undefined, path);
});

test("old language links and bookmarks reach their clean URLs in one hop", () => {
  for (const [from, to] of [
    ["index.html", "./"],
    ["en/index.html", "en/"],
    ["?lang=en", "en/"],
    ["en/?lang=ru#top", "./#top"],
    ["index.html?lang=ru#main", "./#main"],
    ["en/index.html?lang=en&theme=dark#main", "en/?theme=dark#main"],
    ["en/career.html?lang=ru#tech-title", "technologies.html"],
    ["en/#publications", "en/articles.html"],
    ["index.html?lang=en#projects", "en/projects.html"],
    ["career.html?lang=en&theme=light#main", "en/career.html?theme=light#main"],
  ]) {
    assert.equal(destination(from), new URL(to, base).href, from);
    assert.equal(destination(to), undefined, to);
  }
});

test("experience counts shared months once and skips gaps", () => {
  const july = monthIndex("2020-07");
  assert.equal(
    monthsWorked([
      { start: july, end: july + 2 },
      { start: july + 2, end: july + 3 },
      { start: july + 7, end: july + 7 },
    ]),
    5,
  );
  assert.equal(formatDuration(13, "en"), "1 year 1 month");
  assert.equal(formatDuration(0, "ru"), "0 месяцев");
});

test("profile years change in the anniversary month, counting a job transition once", () => {
  const periods = [jobPeriod("2019-07", "2026-04"), jobPeriod("2026-04")];
  assert.equal(experienceYears(periods, new Date("2026-12-12")), 7);
  assert.equal(experienceYears(periods, new Date("2027-06-30")), 7);
  assert.equal(experienceYears(periods, new Date(2027, 6, 1)), 8);
});

test("profile years skip gaps and stop growing after the last job", () => {
  const periods = [
    jobPeriod("2020-01", "2020-12"),
    jobPeriod("2022-01", "2022-12"),
  ];
  assert.equal(experienceYears(periods, new Date(2019, 0)), 0);
  assert.equal(experienceYears(periods, new Date(2022, 0)), 1);
  assert.equal(experienceYears(periods, new Date(2030, 0)), 1);
});
