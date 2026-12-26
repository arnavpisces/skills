# Production and proofing

## Start a clean edition

Set SK to the absolute directory containing this skill's SKILL.md. Use the installed copy if it has moved. Select a product and a fresh edition directory after source discovery. This example uses shell variables, with an optional search root for the second command.

```sh
SK="${CODEX_HOME:-$HOME/.codex}/skills/product-magazine"
PRODUCT="Product name"
python3 "$SK/scripts/issue.py" find "$PRODUCT"
python3 "$SK/scripts/issue.py" find "$PRODUCT" "$HOME/Projects"
DEST="/absolute/path/to/product-docs/Issue 01"
python3 "$SK/scripts/issue.py" new "$PRODUCT" "$DEST"
```

Edit the new Source directory. Leave the kit unchanged. Record an issue plan there before commissioning images. For each spread write down the reader question, featured action, primary source, visual device, page pair and expected text length. Save a short production note with the final sources, scope, sample labels, image provenance and checks. No tokens, personal data or machine-specific secrets.

## Compose Guide.html

Use the starter markup and magazine.css as a type specimen. The layout is deliberate, with a fixed 800 × 1066.66 CSS pixel trim and 600 × 800 point PDF. Keep the exact stylesheet and reader script tags. Change the document title, language, body data-brand (short folio name) and data-edition. Replace all double-bracketed copy, including attributes. Use HTML escaping for product data. Give every page a unique simple ID and a data-title for the PDF outline. Keep one section.page per page, without wrapper spreads. Front and back covers stand alone when the total is even.

- Add data-head and data-sec for the running header and footer. Keep labels short. The footer links back to the contents.
- One empty nav.menu generates a linked contents list. Add data-teaser to chapter starts, optionally data-short for a shorter title. Use about 5–8 entries at the default spacing. Add one internal link per cross-reference using the section ID. Use verified absolute destinations for external links.
- Set data-preview on 3–4 visually different interior pages. The front cover is included automatically. Favor a feature opener, one readable example, a different color or structure and an unexpected final image.
- Each .c block is absolutely positioned, with 48 px side margins. Set top or bottom. Use .feature to start at 86 px. Keep the last text above y=986. Use .cols inside a block for 336 px columns with a 32 px gutter. Do not nest .c blocks. Use .line, .thick, .row, .tag and .cap for structure.
- Typography defaults to 22 px Instrument Serif. Use .lead, .display, .quote and an occasional italic. Use h2 for condensed display headlines and .mast for a wide title. For a single line only, data-fit="704" fits the column. If it distorts, change the type size, remove data-fit or break the line yourself. Very short names can sit next to a secondary line. Long product names can use a verified shorter mark with the full name below. Never solve a crowded page by shrinking the entire page or hiding overflow.
- Choose .black, .blue, .ice, .yellow or natural paper. Adjust ink variables for the product. Keep colors simple, with one strong accent on a spread. Make issue-specific rules in the edition's stylesheet using stable section IDs.

## Give each spread a job

Use the following as options, with the starter supplying the basic elements.

1. A picture-led feature uses .opener with .art on top and .c.story at y=515. Use a short headline, standfirst and two short columns. Across the fold, show a real action in a product view with a conclusion below. Alternate the side of the image as the story develops.
2. A typographic pause on saturated paper can lead with a time, quantity or word at 160–220 px. State units and illustrative status. Below it, a serif sentence explains what changed. Use .dir with rows of h4 and p to show 2–4 choices and their effects.
3. An evidence page can compare two observations in a small semantic table, followed by a conclusion. Use tabular numbers, explicit units, a common baseline and direct labels. Pair it with a full-bleed quiet photograph. Keep text out of the busy region.
4. A connected-systems page can follow a single item through numbered .nrow elements. Each contains a span for the number, then a div with h4 and p naming the system and what it proves. Include an uncertain or pending state when relevant.
5. A final practical directory can link .dir > a rows to verified destinations. If unavailable, use .dir > div with the in-product path. Follow with a quiet image and the resolution of the opening question.

## Place art and product evidence

Use local PNG, JPEG or WebP files in Source/Art and Source/Screens. Use simple filenames and relative src attributes. For full bleed use img.coverart. For a partial image use img.art with a height and deliberate object-position. Aim for at least 1600 × 2134 pixels for full pages where available. Do not upscale a poor source to meet this target. Keep final prompts as separate text beside the art or in the production note. Do not embed private material in remotely hosted assets.

For product images use a meaningful crop of a real view. Prefer a controlled sample account or local fixture when real records are sensitive. Capture at high pixel density and size the figure to read in print. Zoom is a convenience. Verify that hidden content, adjacent tabs, personal details and credentials are absent. Do not include unsanitized originals in the issue. Example structure for a real screen captured with a fixture follows.

```html
<figure>
  <img class="screen" src="Screens/history.png" alt="Two revisions with different approval states">
  <figcaption class="fignote"><span>Fig. 02 / Revision history</span><span>Sample data</span></figcaption>
</figure>
```

## Build and inspect

```sh
python3 "$DEST/Source/build.py"
```

The builder uses Node with Playwright, sharp and Chrome or Chromium, plus Python with pypdf 6, pypdfium2 and Pillow. It looks for the bundled Codex runtimes. If needed, use isolated dependencies outside the source tree, set NODE_PATH to the local node_modules, ensure an installed browser is available to Playwright, and run with the Python environment that has those packages. Avoid global installs and product dependency changes.

The build embeds fonts and artwork, blocks network dependencies, exercises print plus desktop, tablet and phone sizes, checks page bounds, keyboard navigation, contents, screen zoom when present, links and PDF bookmarks. Inspect the reported page ID on failure. Rebuild from source after a correction. Outputs left from an earlier successful build may be stale.

Open Proofs/All pages.jpg, then the full-size page PNGs. Read small labels and verify hierarchy, widows, orphans, contrast, letter spacing, art placement, facing pages, folios, narrow gutters, table cells, line breaks and figure crops. Pay particular attention to the first and last spreads. Open the finished Reader.html offline, try a contents jump, spreads, keyboard controls and zoom. Inspect the PDF as a PDF and verify intended destinations against their sources. The checks cannot determine editorial truth or whether an external URL is correct.

Deliver Magazine.pdf, Reader.html, Preview.jpg and the portable Source directory. Proofs are internal working files. The PDF is designed for digital reading. Confirm separate bleed, color and trim requirements before describing it as press ready.
