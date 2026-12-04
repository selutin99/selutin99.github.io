import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";
import { parseHTML } from "linkedom";
import { dist } from "./paths";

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

function checkReference(source: string, value: string) {
  const url = new URL(value, localOrigin + "/" + source);
  if (url.origin !== localOrigin) return;
  const target = decodeURIComponent(url.pathname.slice(1));
  assert(existsSync(join(dist, target)), `${source}: missing ${value}`);
  if (url.hash)
    assert(
      pages.get(target)?.getElementById(decodeURIComponent(url.hash.slice(1))),
      `${source}: missing anchor ${value}`,
    );
}

for (const [source, doc] of pages) {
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
  const active = doc.querySelectorAll('.menu [aria-current="page"]');
  assert.equal(active.length, 1, source);
  assert.equal(active[0].getAttribute("href"), source.split("/").pop(), source);
  const partner = doc.querySelector('link[rel="alternate"]');
  assert(partner, `${source}: missing language alternate`);
  const target = new URL(
    partner.getAttribute("href")!,
    localOrigin + "/" + source,
  );
  const translated = pages.get(target.pathname.slice(1));
  assert.equal(
    translated?.documentElement.lang ||
      translated?.documentElement.getAttribute("lang"),
    partner.getAttribute("hreflang"),
    source,
  );
  assert(doc.querySelector('a.back-to-top[href="#top"]'), source);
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
  `Validated local links, assets, icons and language alternates on ${pages.size} pages.`,
);
