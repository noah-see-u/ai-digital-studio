# AI Digital Studio · Phase 1

A standalone portfolio of three working restaurant website concepts.

| Demo | Design |
| --- | --- |
| [Jade Window 翠窗茶餐廳](site/cha/index.html) | Jade tiles, retro café typography, English and Traditional Chinese side by side |
| [Kinu Counter](site/sushi/index.html) | Minimal Tokyo sushi counter with editorial food photography |
| [Wattle & Steam](site/coffee/index.html) | Warm terracotta, rounded forms and Melbourne café colours |

All brands, menus, hours and enquiries are fictional. Locations refer to real neighbourhoods for context. The example contact addresses use the reserved `.example` suffix. Enquiries preview an example date, time and party size locally. They never send or store data, check availability or make reservations.

## Open locally

Open [site/index.html](site/index.html) in your browser. The ready-to-run site uses relative links and local assets. It has no runtime dependencies, accounts, tracking or API calls. Fonts are served alongside the site.

To preview it over HTTP, run this from the project folder and open [localhost:8765](http://127.0.0.1:8765/).

```sh
python3 -m http.server 8765 --bind 127.0.0.1 --directory site
```

Edit `content.json` for brand details, menu items and hours, `build.py` for page structure, and `site/assets/` for styling, interactions and images. Run `python3 build.py` to regenerate the four static HTML pages.

## Free public hosting

**Cloudflare Pages Direct Upload.** On a free Cloudflare account, go to Workers & Pages and create a Pages project using drag and drop. Upload `AI-Digital-Studio-Phase-1-static.zip` and deploy. The archive has `index.html` at its root. Share the assigned `pages.dev` URL. [Cloudflare instructions](https://developers.cloudflare.com/pages/get-started/direct-upload/) · [Free plan limits](https://developers.cloudflare.com/pages/platform/limits/)

**GitHub Pages with automatic publishing.** Publish this project as a standalone public GitHub repository on the Free plan. Include the entire project, including the hidden `.github/workflows/pages.yml` file. In **Settings → Pages**, select **GitHub Actions** under **Source**. Go to **Actions → Test and publish portfolio → Run workflow**, and choose `main` for the first deployment. Share the URL shown in the successful publish job. [GitHub setup instructions](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

Later pushes to `main` rebuild all four pages and run the desktop and mobile Chromium checks. A successful run publishes the static folder to the same URL. A failed test skips publishing, so the previous live version stays available. The workflow can also be run manually from the Actions tab.

## Visual provenance

The menu visuals are rendered directly from the fictional menus in `content.json`. The current website and download packages use menu previews throughout. Each homepage book uses a 61-frame Blender render sequence with a near-frontal camera. The selected book follows pointer movement. Each rendered spread shows a selection, while the corresponding large-print HTML and dedicated restaurant menus show all 12 dishes and drinks per concept. The Jade Window cover has window-grille corner tooling. The Kinu cover uses indigo cloth, silver rules, a vermilion seal and a band of seigaiha waves. Wattle & Steam uses terracotta cloth and brass wattle sprigs. The large-print inserts echo their cover motifs in the margins. The rendered books sit on three light tabletop finishes under soft side lighting. The editable Blender scenes are kept separately.

DM Sans, Fraunces and Cormorant Garamond are bundled as Latin WOFF2 files under the SIL Open Font License 1.1. The site uses system fallbacks for Chinese and Japanese. The original license notices are in `site/assets/fonts/`. [DM Sans](https://github.com/google/fonts/tree/main/ofl/dmsans) · [Fraunces](https://github.com/google/fonts/tree/main/ofl/fraunces) · [Cormorant Garamond](https://github.com/google/fonts/tree/main/ofl/cormorantgaramond)

## Verification

[Browser results](previews/test-results.txt) and eight full-page screenshots are in `previews/`. Chromium browser tests covered all four pages at 1440 × 1000, 390 × 844 and 320 × 750. They checked links, image loading, horizontal fit, keyboard navigation and focus, all menu filters, date validation, enquiry previews and the absence of network requests or browser storage during that interaction. Additional checks verified the JavaScript-off fallback. Mobile widths were emulated. Physical phones, Safari, Firefox, screen readers and a public deployment were outside this test run.

To rerun the checks with Node.js and the preview server running, install the optional test runner and its browser. These dependencies are for verification only.

```sh
npm install --no-save --no-package-lock playwright
npx playwright install chromium
node tests/browser.cjs
```
