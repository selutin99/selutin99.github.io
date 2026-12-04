import { strict as assert } from "node:assert";
import { test } from "node:test";
import { preferredLanguage, legacyPage } from "../src/shared/language";
import {
  monthIndex,
  monthsWorked,
  formatDuration,
} from "../src/shared/experience";

test("language selection honors explicit and regional preferences", () => {
  assert.equal(preferredLanguage("ru", ["en"]), "ru");
  assert.equal(preferredLanguage(null, ["fr", "ru-RU", "en-US"]), "ru");
  assert.equal(preferredLanguage("de", ["de"]), "en");
});

test("old technology bookmarks and ordinary anchors resolve separately", () => {
  assert.equal(legacyPage("career.html", "#tech-title"), "technologies.html");
  assert.equal(legacyPage("index.html", "#publications"), "articles.html");
  assert.equal(legacyPage("articles.html", "#top"), undefined);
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
