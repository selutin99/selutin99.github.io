import {
  cpSync,
  existsSync,
  mkdirSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { dirname, join, relative } from "node:path";
import { buildSync } from "esbuild";
import { compile } from "sass";
import { dist, publicDir, root, src } from "./paths";
import { renderNotFound, renderPages } from "./pages";
import { publicBaseUrl, sitemapXml } from "./seo";

function write(filename: string, value: string | Uint8Array) {
  mkdirSync(dirname(filename), { recursive: true });
  writeFileSync(filename, value);
}

export function buildSite() {
  const base = publicBaseUrl();
  const pages = renderPages(base);
  const styles = [
    "common",
    ...pages
      .filter((page) => page.language === "ru")
      .map((page) => page.filename.slice(0, -5)),
  ];
  const compiledStyles = styles.map((name) => ({
    name,
    css: compile(
      join(
        src,
        "styles",
        name === "common" ? "common.scss" : "pages/" + name + ".scss",
      ),
    ).css,
  }));
  const scripts = buildSync({
    entryPoints: [
      "language",
      "theme",
      "back-to-top",
      "experience",
      "publications",
    ].map((name) => join(src, "browser", name + ".ts")),
    outdir: join(dist, "assets/js"),
    bundle: true,
    format: "iife",
    target: "es2022",
    write: false,
  });
  if (existsSync(dist)) {
    if (relative(realpathSync(root), realpathSync(dist)) !== "dist")
      throw new Error("Unexpected dist directory");
    rmSync(dist, { recursive: true });
  }
  cpSync(publicDir, dist, { recursive: true });
  for (const output of scripts.outputFiles) write(output.path, output.contents);
  for (const { name, css } of compiledStyles)
    write(join(dist, "assets/css", name + ".css"), css + "\n");
  for (const { filename, html } of pages)
    write(join(dist, filename), html.trimStart() + "\n");
  write(join(dist, "404.html"), renderNotFound(base) + "\n");
  const robots = ["User-agent: *", "Allow: /"];
  if (base) {
    write(join(dist, "sitemap.xml"), sitemapXml(base, pages));
    robots.push("Sitemap: " + new URL("sitemap.xml", base).href);
  }
  write(join(dist, "robots.txt"), robots.join("\n") + "\n");
  console.log(`Built ${pages.length} pages in dist/`);
}
