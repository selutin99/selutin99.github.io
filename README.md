# selutin99.github.io

Personal website

## Development

Use npm with Node.js 22 (22.22.2 or later), 24 (24.15.0 or later), or 26 and above. Install the dependencies with `npm ci`

| Command                                 | Result                                                                                          |
| --------------------------------------- | ----------------------------------------------------------------------------------------------- |
| `npm run dev`                           | Starts a local server on port 5173. Changes in `src/` and `public/` trigger a rebuild           |
| `npm run build`                         | Checks types and builds the site in `dist/`                                                     |
| `npm run preview`                       | Serves the built site on port 4173                                                              |
| `npm run check`                         | Runs linters, checks formatting, runs tests, builds the site and validates HTML and local links |
| `npm run lint:fix` and `npm run format` | Automatically fixes code style and formatting issues                                            |

### Testing with network and CPU throttling

Run `npm run test:performance` to build the site and test both language versions of the homepage in your local installation of Google Chrome. The test uses a 390 × 844 viewport with caching disabled, download and upload speeds limited to 1.6 Mbps and 0.6 Mbps respectively, 150 ms of latency and a 4× CPU slowdown. It reports First Contentful Paint and page load time. In a separate check, it delays the portrait response and verifies that the text is visible and visitors can navigate using the mobile menu. Set `PERFORMANCE_URL` to test the published site.

## Deployment

GitHub Actions deploys the site to [selutin99.github.io](https://selutin99.github.io/) after every push to `main`. The `cd.yml` workflow runs the checks defined in `ci.yml` and deploys the verified build from `dist/` to GitHub Pages. You can also start a deployment manually from the Actions tab.

The build adds absolute `canonical` and `hreflang` URLs and lists the [sitemap](https://selutin99.github.io/sitemap.xml) in `robots.txt`. The Russian homepage is at `/` and the English homepage is at `/en/` regardless of browser language. The language switcher links directly to the translated page. Old `index.html` URLs, `?lang=` links and section bookmarks still work.

## Where to make changes

- `src/data/` — text, links, work experience, projects, publications and technologies. Shared values are stored once, with translations in the `ru` and `en` fields
- `src/templates/` — layout, components and page templates
- `public/assets/icons.svg` — shared icon set. Pages reference icons with the SVG `use` element
- `src/styles/` — shared styles, component styles and page-specific styles
- `src/browser/` — browser behaviour. URL helpers and work experience calculations are in `src/shared/`, with tests in `test/`
- `public/assets/` — images and local fonts. The build copies them to `dist/assets/`
- `scripts/` — build tools, development server and link checker
