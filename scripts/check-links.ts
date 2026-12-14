import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";
import { DOMParser, parseHTML } from "linkedom";
import { pagePath } from "../src/shared/language";
import { dist } from "./paths";
import { publicBaseUrl } from "./seo";

const localOrigin = "https://portfolio.invalid";
const htmlFiles = readdirSync(dist, {
  recursive: true,
  encoding: "utf8",
}).filter((path) => path.endsWith(".html"));
const pages = new Map(
  htmlFiles.map((path) => [
    path.replaceAll(sep, "/"),
    parseHTML(readFileSync(join(dist, path), "utf8")).document,
  ]),
);

const robots = readFileSync(join(dist, "robots.txt"), "utf8");
const sitemapUrl = /^Sitemap: (\S+)$/m.exec(robots)?.[1];
const published =
  publicBaseUrl() ?? (sitemapUrl ? new URL("./", sitemapUrl) : undefined);
const siteBase = published ?? new URL(localOrigin + "/");
assert.match(robots, /^User-agent: \*\r?\nAllow: \/$/m);
const verificationFile = "yandex_ccfdc1a8956b2dae.html";
assert.equal(
  pages.get(verificationFile)?.body.textContent.trim(),
  "Verification: ccfdc1a8956b2dae",
);
const notFound = pages.get("404.html");
assert(notFound);
assert.equal(
  notFound.querySelector('meta[name="robots"]')?.getAttribute("content"),
  "noindex",
);
const errorRefs = Array.from(
  notFound.querySelectorAll("[href], [src]"),
  (node) => node.getAttribute("href") ?? node.getAttribute("src")!,
);
for (const value of errorRefs) {
  const resolved = new URL(value, new URL("missing/nested/page", siteBase));
  assert.equal(resolved.origin, siteBase.origin);
  assert(resolved.pathname.startsWith(siteBase.pathname));
  assert(
    existsSync(join(dist, resolved.pathname.slice(siteBase.pathname.length))),
    value,
  );
}
for (const path of ["./", "en/"])
  assert(errorRefs.includes(new URL(path, siteBase).pathname));

const contentPages = new Map(pages);
contentPages.delete("404.html");
contentPages.delete(verificationFile);
if (published) {
  assert.equal(sitemapUrl, new URL("sitemap.xml", published).href);
  const sitemap = new DOMParser().parseFromString(
    readFileSync(join(dist, "sitemap.xml"), "utf8"),
    "text/xml",
  );
  const locations = Array.from(
    sitemap.getElementsByTagName("loc"),
    (node) => node.textContent,
  );
  assert.deepEqual(
    locations.sort(),
    [...contentPages.keys()]
      .map((name) => new URL(pagePath(name), published).href)
      .sort(),
  );
}

const spritePath = "assets/icons.svg";
const sprite = new DOMParser().parseFromString(
  readFileSync(join(dist, spritePath), "utf8"),
  "image/svg+xml",
);

function checkReference(source: string, value: string) {
  const url = new URL(value, new URL(pagePath(source), localOrigin));
  if (url.origin !== localOrigin) return;
  const target =
    decodeURIComponent(url.pathname.slice(1)) +
    (url.pathname.endsWith("/") ? "index.html" : "");
  assert(existsSync(join(dist, target)), `${source}: missing ${value}`);
  if (url.hash) {
    const id = decodeURIComponent(url.hash.slice(1));
    if (target === spritePath) {
      assert.equal(
        sprite.getElementById(id)?.localName,
        "symbol",
        `${source}: missing icon ${value}`,
      );
    } else {
      assert(
        pages.get(target)?.getElementById(id),
        `${source}: missing anchor ${value}`,
      );
    }
  }
}

for (const [source, doc] of contentPages) {
  const pageUrl = new URL(pagePath(source), siteBase);
  assert(
    !doc.querySelector('symbol[id^="icon-"]'),
    `${source}: icon sprite is embedded in HTML`,
  );
  for (const node of doc.querySelectorAll("[href], [src]")) {
    const value = node.getAttribute("href") ?? node.getAttribute("src");
    if (value) checkReference(source, value);
  }
  for (const element of doc.querySelectorAll(
    "[aria-labelledby], [aria-controls]",
  )) {
    for (const name of ["aria-labelledby", "aria-controls"]) {
      for (const id of element.getAttribute(name)?.split(/\s+/) ?? []) {
        assert(doc.getElementById(id), `${source}: unresolved ${name}="${id}"`);
      }
    }
  }
  const section = doc.querySelector(
    '.menu-wide [aria-current="page"] span',
  )?.textContent;
  const author = doc
    .querySelector('meta[name="author"]')
    ?.getAttribute("content");
  assert(section && author, source);
  assert.equal(doc.title, section + " | " + author, source);
  for (const variant of [".menu-wide", ".menu-compact"]) {
    const active = doc.querySelectorAll(variant + ' [aria-current="page"]');
    assert.equal(active.length, 1, source);
    assert.equal(
      active[0].getAttribute("href"),
      pagePath(source.split("/").pop()!),
      source,
    );
  }
  function checkHeadUrl(selector: string, path: string) {
    const matches = doc.querySelectorAll(selector);
    assert.equal(matches.length, 1, source + ": " + selector);
    const href = matches[0].getAttribute("href");
    assert(href, source);
    const expected = new URL(path, siteBase);
    assert.equal(new URL(href, pageUrl).href, expected.href, source);
    if (published) assert.equal(href, expected.href, source);
  }

  checkHeadUrl('link[rel="canonical"]', pagePath(source));
  const filename = source.split("/").pop()!;
  for (const language of ["ru", "en"]) {
    const target = (language === "en" ? "en/" : "") + filename;
    assert.equal(
      pages.get(target)?.documentElement.getAttribute("lang"),
      language,
      source,
    );
    checkHeadUrl(
      'link[rel="alternate"][hreflang="' + language + '"]',
      pagePath(target),
    );
    const switcher = doc
      .querySelector('a[data-language="' + language + '"]')
      ?.getAttribute("href");
    assert(switcher, source);
    assert.equal(
      new URL(switcher, pageUrl).href,
      new URL(pagePath(target), siteBase).href,
      source,
    );
  }
  if (filename === "index.html") {
    checkHeadUrl('link[hreflang="x-default"]', "./");
    const profile = JSON.parse(
      doc.querySelector('script[type="application/ld+json"]')!.textContent,
    );
    assert.equal(
      profile.url,
      doc.querySelector('link[rel="canonical"]')?.getAttribute("href"),
      source,
    );
    assert.equal(
      profile.mainEntity.name,
      doc.querySelector("h1")!.textContent.trim(),
      source,
    );
  }
  for (const link of doc.querySelectorAll("a[href]")) {
    const href = link.getAttribute("href")!;
    const destination = new URL(href, pageUrl);
    if (destination.origin === pageUrl.origin) {
      assert(
        !destination.pathname.endsWith("/index.html"),
        source + ": " + href,
      );
      assert(!destination.searchParams.has("lang"), source + ": " + href);
      assert.equal(link.getAttribute("target"), null, source + ": " + href);
    } else {
      assert.equal(link.getAttribute("target"), "_blank", source + ": " + href);
      assert(
        link.getAttribute("rel")?.split(/\s+/).includes("noopener"),
        source,
      );
    }
  }
  for (const button of doc.querySelectorAll("button[data-scroll-to]")) {
    assert(doc.getElementById(button.getAttribute("data-scroll-to")!), source);
  }
  assert(doc.querySelector('button.back-to-top[data-scroll-to="top"]'), source);
}

for (const file of readdirSync(join(dist, "assets/css"))) {
  const css = join(dist, "assets/css", file);
  for (const match of readFileSync(css, "utf8").matchAll(
    /url\(["']?([^)"']+)["']?\)/g,
  )) {
    const asset = resolve(dirname(css), match[1]);
    assert(existsSync(asset), `${relative(dist, css)}: missing ${match[1]}`);
  }
}
console.log(
  `Validated local links, assets, icons and language alternates on ${contentPages.size} content pages.`,
);
