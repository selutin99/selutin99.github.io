import {
  cpSync,
  existsSync,
  mkdirSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { buildSync } from "esbuild";
import { compile } from "sass";
import { dist, publicDir, root, src } from "./paths";
import { renderPages } from "./pages";

function write(filename: string, value: string | Uint8Array) {
  mkdirSync(dirname(filename), { recursive: true });
  writeFileSync(filename, value);
}

// Keep links to the old local HTML files usable after moving the deployable site to dist.
function localEntry(filename: string, language: string) {
  const target = relative(dirname(filename), join("dist", filename)).replaceAll(
    "\\",
    "/",
  );
  const label = language === "ru" ? "Открыть страницу" : "Open page";
  return `<!doctype html>
<html lang="${language}">
<head>
  <meta charset="utf-8">
  <title>${label}</title>
  <script>location.replace("${target}" + location.search + location.hash);</script>
  <noscript><meta http-equiv="refresh" content="0;url=${target}"></noscript>
</head>
<body><a href="${target}">${label}</a></body>
</html>
`;
}

export function buildSite() {
  const pages = renderPages();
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
  for (const { filename, html, language } of pages) {
    write(join(dist, filename), html.trimStart() + "\n");
    write(resolve(root, filename), localEntry(filename, language));
  }
  console.log(`Built ${pages.length} pages in dist/`);
}
