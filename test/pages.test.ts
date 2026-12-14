import assert from "node:assert/strict";
import { once } from "node:events";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { parseHTML } from "linkedom";
import { renderNotFound, renderPages } from "../scripts/pages";
import { publicBaseUrl, sitemapXml } from "../scripts/seo";
import { serve } from "../scripts/serve";

test("olympiad pages appear in both menus and in the sitemap", () => {
  const base = new URL("https://example.org/portfolio/");
  const pages = renderPages(base);
  const sitemap = sitemapXml(base, pages);
  for (const language of ["ru", "en"]) {
    const filename = language === "ru" ? "olympiads.html" : "en/olympiads.html";
    const page = pages.find((p) => p.filename === filename);
    assert(page);
    const { document } = parseHTML(page.html);
    assert.equal(document.documentElement.lang, language);
    assert.equal(
      document.querySelectorAll(
        'nav a[href="olympiads.html"][aria-current="page"]',
      ).length,
      2,
    );
    assert(document.querySelectorAll("main li").length > 0);
    for (const item of document.querySelectorAll("main li")) {
      const link = item.querySelector('h2 a[href^="https://"]');
      assert(link);
      assert(link.textContent.trim());
      assert.equal(link.getAttribute("target"), "_blank");
      assert.equal(item.querySelectorAll("a").length, 1);
    }
    assert(sitemap.includes("<loc>" + new URL(filename, base).href + "</loc>"));
  }
  assert(!sitemap.includes("404.html"));
  assert(!sitemap.includes("yandex_"));
});

test("both homepages use directory URLs in metadata, links and sitemap", () => {
  const base = new URL("https://example.org/portfolio/");
  const pages = renderPages(base);
  const sitemap = sitemapXml(base, pages);
  assert(!sitemap.includes("index.html"));
  const homes = { ru: base.href, en: new URL("en/", base).href };
  for (const [language, home] of Object.entries(homes)) {
    assert(sitemap.includes("<loc>" + home + "</loc>"));
    const filename = language === "ru" ? "index.html" : "en/index.html";
    const page = pages.find((p) => p.filename === filename);
    assert(page);
    const { document } = parseHTML(page.html);
    const href = (selector: string) =>
      document.querySelector(selector)?.getAttribute("href");
    assert.equal(href('link[rel="canonical"]'), home);
    assert.equal(href('link[hreflang="x-default"]'), homes.ru);
    for (const [target, url] of Object.entries(homes)) {
      assert.equal(href(`link[hreflang="${target}"]`), url);
      assert.equal(
        new URL(href(`a[data-language="${target}"]`)!, home).href,
        url,
      );
    }
    assert(!document.querySelector('a[href*="?lang="], a[href*="index.html"]'));
  }
});

test("nested missing URLs return the custom 404 and working homepage links", async (t) => {
  const directory = await mkdtemp(join(tmpdir(), "portfolio-404-"));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const html = renderNotFound();
  await writeFile(join(directory, "404.html"), html);
  await writeFile(join(directory, "index.html"), "home");
  await mkdir(join(directory, "en"));
  await writeFile(join(directory, "en/index.html"), "English home");
  const server = serve(0, directory);
  await once(server, "listening");
  t.after(
    () =>
      new Promise<void>((resolve, reject) =>
        server.close((err) => (err ? reject(err) : resolve())),
      ),
  );
  const base = new URL(
    "http://127.0.0.1:" + (server.address() as AddressInfo).port,
  );
  const missing = new URL("/en/missing/nested/", base);
  const response = await fetch(missing);
  assert.equal(response.status, 404);
  assert.match(response.headers.get("content-type") ?? "", /text\/html/);
  const { document } = parseHTML(await response.text());
  assert.equal(document.querySelector("h1")?.textContent, "404");
  const links = Array.from(document.querySelectorAll("main a"), (a) =>
    a.getAttribute("href"),
  );
  assert.deepEqual(links, ["/", "/en/"]);
  const head = await fetch(missing, { method: "HEAD" });
  assert.equal(head.status, 404);
  assert.equal(await head.text(), "");
  for (const link of links)
    assert.equal((await fetch(new URL(link!, missing))).status, 200);
});

test("the public base URL preserves project paths and rejects query parameters", () => {
  assert.equal(
    publicBaseUrl(" https://example.org/portfolio ")?.href,
    "https://example.org/portfolio/",
  );
  assert.throws(() => publicBaseUrl("https://example.org/?lang=en"));
  assert.equal(publicBaseUrl("  "), undefined);
});
