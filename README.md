# empyrien.com

## Temporary publication scope

[Empyrien](https://www.empyrien.com/) currently lists only [Codification](https://www.empyrien.com/codification/) and [Word of God](https://www.empyrien.com/wordofgod/). Vercel copies the public files from `holding/` into `published/` using the command in `vercel.json`. The Word of God archive retains its separate repository and proxy. The GitHub Pages build uses `_config.yml` to exclude the same paused material as well as the older site. `pages-home.html` points its root to Empyrien.

All other sections below are available locally. To resume the previous publication, revert the temporary publication commit, check the navigation and both sitemaps, and review the files that will become public before deploying. The full-site instructions below describe the source tree.

## Three illustrated essays

Each essay opens with a situation and three possible replies. A reply poses a different follow-up question and changes the closing paragraph. Readers can also go straight to the essay. The choice lives only in the current page. “Revisit the first question” clears it.

- [Life after Death](https://www.empyrien.com/life-after-death/) begins with the sea. [Two births](https://www.empyrien.com/life-after-death/#womb) compares the growth of a body before birth with the growth of a soul during this life. The five pairs of images use `#worlds`, `#limbs`, `#senses`, `#threshold` and `#beyond`. Keep both halves of the analogy together. Each illustration in `story/` has a 640 px and a 1120 px WebP version.
- [Evolving Justice](https://www.empyrien.com/evolving-justice/) begins with a diverted stream. The dispute and the people in it are fictional. The two readings of 77 share the same points in `holding/essays.js`. [One stream](https://www.empyrien.com/evolving-justice/#responses) shows four possible responses to the same wrong. Keep the inline SVG groups `view-1` through `view-4` in sync with the animated layers’ `data-from` and `data-through` attributes. The stills appear in list view, in print and when scripts are off.
- [Progressive Revelation](https://www.empyrien.com/progressive-revelation/) begins at the edge of a field. [Nine dawns](https://www.empyrien.com/progressive-revelation/#messengers) follows the order in the Bahai.org overview. Keep the names, questions, nine positions in `sun.js` and links in both sets of table rows in the same order. `comparison.js` switches between a general comparison and [Care for others](https://www.empyrien.com/progressive-revelation/#kindness). Both sets print and remain available without JavaScript.

The primary texts, commentary and editorial examples have different roles. Check quotations and links against their source paragraphs when editing. In Life after Death, [the four kingdoms](https://www.empyrien.com/life-after-death/#kingdoms) draw on [‘Abdu’l‑Bahá’s analogy in Selections 163](https://www.bahai.org/library/authoritative-texts/abdul-baha/selections-writings-abdul-baha/7#228853520). They all belong to [Násút](https://www.empyrien.com/life-after-death/#nasut). The five realms describe relationships with God. Avoid presenting them as stages of an individual soul’s progress. Notes 17–19 distinguish the original Tablet of All Food, a provisional translation and scholarly interpretations.

The pages share `holding/reader.js`, `holding/essays.css`, `holding/walk.js`, `holding/walk.css` and type and base styles in `holding/life-after-death/`. The fonts are self-hosted under SIL Open Font Licenses. The opening illustrations have separate small and large WebP files. The closing images reuse the earlier covers. The valley, sunrise and points of light are drawn in code.

Each illustrated scene is a section with a stable fragment ID. Readers can use Next, the scene names, the arrow keys, Home and End, or Show all. Scrolling moves through the essay. Preserve ordinary reading without scripts and the return links from notes to passages inside scenes and closed sections.

## Checking the illustrated essays

Serve `holding/` as the web root. The site itself has no build step or Playwright dependency. To run the optional checks, install the Python package `playwright` and the browsers once, then run the test from the repository root.

```sh
python3 -m pip install playwright
python3 -m playwright install chromium webkit
python3 tools/verify_essays.py --browser both
```

The test starts a loopback server. It checks the opening replies and endings, phone and desktop navigation, rotation, scene and citation links, both tables, the valley layers, the four kingdoms, the five realms and reading without scripts. Preview the illustrations, sunrise, bridge and print layout after visual changes.

## Visual Gallery

*The Sphere* explores 15 questions about the Writings. [Choose a reading](https://www.empyrien.com/gallery/#readings) opens its searchable directory. The original [John and Elijah](https://www.empyrien.com/gallery/) reading keeps its published links. Other readings have standalone URLs such as [the watchman](https://www.empyrien.com/gallery/sphere/watchman/). Each point has its own fragment, such as [the eclipse](https://www.empyrien.com/gallery/sphere/choice/#eclipse).

[Study diagrams](https://www.empyrien.com/gallery/#diagrams) opens five independent visual studies with links to the source research. Their pages live in `holding/gallery/studies/`. The card previews and sitemap entries are defined in `tools/build_gallery.py`.

Edit the reading files in `tools/gallery/` and run `python3 tools/build_gallery.py`. The generator writes each page and updates the sitemap. The original annotated reading has its own HTML sections. Each additional JSON entry contains an opening question, five steps with source links, a comparison and an editorial note. Keep nine-digit reference IDs as strings, including initial zeros. Keep quotation, paraphrase and editorial connections distinct. Verify links against the original-language and English editions.

Add new readings to the order and colour lists in the generator. Include a 1200 × 630 JPEG named `sphere.jpg` in each reading directory and update the count in the homepage copy. All pages use `holding/gallery/sphere.js` and `gallery.css`. The route and colour are illustrative. In a browser without scripts, the passages and directory remain available as ordinary HTML.

## Codification

The Codification edition is in `holding/codification/guide.json`. Edit its entries and run `python3 tools/build_codification.py` to regenerate the public HTML and Markdown tables. Commit all three formats together.

Static site — no framework, no build step. Pushing to `main` deploys (Vercel).

## Structure

- `index.html` — landing: the dawn hero, then one arched door per area
- `journey/` — the guided introduction; the story is the `N` object in the page
- `vision/` — contents page; chapters in `vision/{faith,prophecy,pattern,trilemma,numbers,suddenly}/`
- `letters/` — Twenty-Seven Letters, the Vision's interlude
- `feast/` — Feast programmes. **Not linked from the rest of the site** (reached
  by URL or QR code) and styled on its own; see below
- `404.html`, `robots.txt`, `sitemap.xml` (the sitemap leaves out `/feast`)
- `assets/` — the shared design system, share cards (`assets/og/`)
- `tools/` — generators for the star geometry, icons, share cards and QR codes

## Design system

Every page outside `/feast` uses `assets/site.css` and `assets/site.js`.

- **Type:** Cormorant Garamond (display), Literata (text), Source Code Pro
  (labels). All three contain every transliteration glyph the site uses
  (á í ú ḍ ḥ ṣ ẓ ʻ ʼ). Many fonts silently lack ḥ and ṣ (Newsreader, JetBrains
  Mono, DM Mono…), so check coverage before swapping any of them.
- **Colour:** tokens at the top of `site.css`. Night, parchment ink, and gold
  as the only light; starlight and ember are the only other accents.
  `--ink-4` is for decoration only — it fails contrast as text.
- **The star:** every nine-pointed star (brand mark, favicon, astrolabe,
  ornaments) is drawn from `tools/star.py`.
- **Articles** are a grid: text runs in a reading column; add `.wide` to let a
  figure, the arches or the timeline step out into a broader one.
- **No script needed:** every page reads with JavaScript off. `[data-reveal]`
  content is hidden only after `site.js` has run (see the inline script in
  each `<head>`), and reduced motion switches every animation off.

### Adding an area

Copy one `<a class="doorway">` in `index.html` and draw its window: an SVG
clipped to the arch path, 200×280. The row of doors re-centres for any count.
Then add the area to the top bar, the mobile menu and the footer on every page.

### Adding a Vision chapter

Copy a chapter page and keep its parts: the numeral head, the article, and the
next-chapter door at the end. Then update the contents list in `vision/`, the
previous chapter's next door, `sitemap.xml`, and give it a share card.

### Share cards and icons

```
node tools/og/render.mjs [name …]   # assets/og/*.png from tools/og/card.html
python3 tools/make-icons.py         # favicon.ico, favicon-32.png, apple-touch-icon.png
```

The card renderer needs Node 22+ and Google Chrome; add new pages to `CARDS`
in `render.mjs`. The icon script needs Pillow. `favicon.svg` is edited by hand.

## Feast programmes

`feast/index.html` lists the programmes; each programme is a folder such as
`feast/kalimat/`. Three shared files do all the work:

- `feast/style.css` — theming via `data-theme` / `data-contrast` / `data-face` /
  `data-lead` on `<html>`, plus a `--scale` custom property for text size
- `feast/feast.js` — display preferences, reader assignment, pronunciation
  margin notes, the slideshow, and the generated ambient tone
- `feast/glossary.js` — pronunciation entries, keyed by the exact word as it
  appears in the text
- `feast/qr.js` — a small byte-mode QR encoder, so the code on the page can be
  redrawn in the browser to carry the current reader assignments

### Sharing reader assignments

There is no server, so assignments travel in the link rather than being stored
anywhere: `?f=` is the roster (names, `~`-separated, percent-encoded) and `?s=`
is one base-36 character per reading in page order giving that reader's index,
or `-` for unassigned. Opening such a link imports the list into that device's
`localStorage` and then cleans the query string off the address bar.

The QR code on the programme page is regenerated from that link whenever the
assignments change, so scanning it hands over the programme *and* the list.
Rosters too large to encode (past ~250 characters) fall back to the static
plain-URL code and the Copy link button.

`feast/qr.js` is generated, not hand-written:

```
pip install segno opencv-python-headless numpy
python3 tools/gen-qr-js.py > feast/qr.js
python3 tools/verify-qr.py
```

`gen-qr-js.py` emits the spec tables straight out of `segno` so none of them
are transcribed by hand. `verify-qr.py` renders the encoder's output and
decodes it with OpenCV, checking the text survives the round trip and that the
symbol is never larger than the one segno picks for the same input. Note that
exact matrix equality with segno is *not* the test: in byte mode segno always
appends one extra `0x00` pad codeword, so the two produce different but equally
valid symbols.

### Adding a programme

Copy `feast/kalimat/index.html`, then:

1. Set `<body data-program="…">` to a unique id — reader names and assignments
   are stored per programme in `localStorage` under that id.
2. Give each `<article class="reading">` a unique `data-key` (used for
   assignments) and a `data-label` (shown in the slideshow, e.g.
   "Reading 3 of 9").
3. Quote passages verbatim and link each one to its paragraph on
   `bahai.org/library/…` using the `#`-anchor of that paragraph.
4. Regenerate the QR code for the new URL and paste the SVG into `.qr-frame`.

Nothing needs a build step, and the readings live in the HTML rather than in
JavaScript, so a programme still reads and prints with scripting turned off.

### Regenerating a QR code

```
pip install segno
python3 tools/make-qr.py https://empyrien.com/feast/<slug>/
```

### Editing the date

Each programme has a single `<p class="dateline">` in the masthead, marked with
a comment. Feast dates move a little year to year — check the current list at
<https://www.bahai.org/action/devotional-life/calendar>.

## Deploying

Push to `main`; Vercel deploys in a few seconds. The Vercel team blocks
deployments whose commit author isn't a team member, so set this repo's
`git config user.email` to the Empyrien address before committing.
