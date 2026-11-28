# Rebuilding the design so it actually matches

The parity gates cannot see the design. On the migration this file is drawn
from, `523/523` URL parity, zero broken links and zero type errors were green
through **five** rounds of a design that did not match the live site. Green
gates and a client saying "it doesn't look right" are not a contradiction.

So budget for this properly. Matching the design took longer than exporting
the content, rebuilding the routes and wiring the forms put together.

## Why it kept being wrong

Five root causes. Every one produced a build that looked finished.

### 1. Measuring the element you can see, not the one that owns the text

This is the big one, and it makes "port the design by measurement" actively
misleading advice if you stop there.

On an Elementor or JetEngine page the outer tag is frequently not what you
see. An entry title arrives as an `<h1>` at 56px wrapping a `<span>` at 28px.
`getComputedStyle($('h1')).fontSize` returns **56px — a number that appears
nowhere on the screen.** Build to it and every heading on the site is twice
the size it should be, measured "correctly".

The fix is to measure from the text outwards: walk every visible text node and
report the computed style of `node.parentElement`, the element that actually
owns the glyphs. `scripts/style-signature.mjs` does exactly this in 47 lines.

### 2. Matching one page and glancing at the rest

The first pass matched the entry template, looked at the others, and called
them close. The home page turned out to be a **different design altogether**:
the live page was 5,238px of faceted directory — a search box, a 320px filter
sidebar, a sort control and ten rich cards — against a marketing hero with a
six-card grid in the build. That is not a styling gap; it is a missing feature
that two rounds of design work went past.

Enumerate the templates before you start, and treat each as its own job:

| Template | Typically |
|---|---|
| Home | Often the faceted listing itself, not a landing page |
| Entry / single | The money page |
| Taxonomy archive | Same layout as home, one facet pre-selected |
| Archive pagination | Frequently differs from page 1 |
| Post / article | Sidebars and related-content columns live here |
| Hand-built landing pages | Each one is bespoke |
| Utility | 404, thank-you, legal |

### 3. Comparing by eye

Three rounds of looking at screenshots found less than one run of a 47-line
script. Screenshot comparison has a specific blind spot that matters more than
its imprecision: **it finds things that are wrong, and is nearly blind to
things that are absent.**

Each of these was missing *entirely* and survived rounds of looking: three
certification badge images, the address map, the entire footer design, and a
sticky "Related Posts" column on the post template. Nothing looks broken when
a whole block simply is not there — the page just looks a bit plain, and
"a bit plain" reads as a styling note rather than a missing section.

So diff two things, mechanically, and in this order:

1. **Structure** — the heading outline and the block sequence. Catches
   omissions.
2. **Style signature** — size, weight and colour per text run. Catches
   everything else.

### 4. Inferring a rule from one example

The internal link graph was wrong twice, both times from generalising off a
single page. An entry whose qualifications read "CTC, CTP, CTS, CPA" links
**three** of them, not four — the taxonomy only contains three. And no entry
page linked its own city, even where it had a city term, so "obviously it
should link the city" would have added 95 archives to a link graph that does
not contain them.

Both were settled by checking **eleven** live entry pages, chosen to include
the awkward ones: an entry with every field populated, one with almost none,
one with only a Yelp rating and no Google rating, one with a non-ASCII
character in its filename.

A rule you have seen once is a hypothesis.

### 5. Trusting arithmetic you did not verify in the browser

`max-w-[1140px] px-5` puts the gutters **inside** the 1140, so the site served
1100px of content where the live site served 1140. Every page on the site was
40px narrow, which reads as "the spacing feels a bit tight" rather than as a
bug with a number attached.

Measure a known inset from the live page and assert against it — the entry
body's content started at x=197 and ended at x=1047 at a 1440 viewport, and
those two numbers pin the container maths better than any amount of reasoning
about box models.

## The method that worked

1. **Open both sites at a fixed viewport width.** 1440 unless you know better.
   Every coordinate you write down is meaningless without it.
2. **Diff the heading outline first.** `document.querySelectorAll('h1,h2,h3,h4,h5,h6')`
   mapped to `tag + text`, both sides. Fix the structure before any styling —
   styling a block that should not exist is wasted work.
3. **Run the style signature on both** and close every difference it reports.
   Re-run after each fix; one change often moves several rows.
4. **Spot-check coordinates** of the elements that frame the page: container
   edges, the header's height and top gap, the sidebar's width.
5. **Then 768 and 375**, checking for overflow rather than re-measuring.
6. **Only then prune unreferenced media.** Matching the design pulls in assets
   you would otherwise have deleted and had to re-download.

Keep the script in the repo. It earns its place the first time someone edits a
template six months later.

## Specific traps, each of which cost a round

**A layered `a { color }` base rule beats an inherited colour.** Hit twice —
breadcrumb links and a contact row both rendered brand blue where the live
site had them inheriting. If a link's colour is wrong and the rule looks
right, the base layer is winning. Set the colour on the anchor.

**Astro scopes a plain `<style>` to elements in the template.** Markup your
script injects at runtime matches none of those rules. Combined with
Tailwind's preflight — which zeroes the browser's own input borders — this
shipped an admin editor in which **no field had a border at all**. Any
stylesheet that must reach runtime-injected markup needs `is:global`.

**WordPress post meta holds HTML-encoded text.** 31 of 116 entry names carried
a literal `&amp;` and rendered as "Adam R. Rosenberg &amp; Company, CPAs".
Decode text meta fields — and do **not** decode the rich-text field, where the
entities are correct and decoding them is how you create an injection sink.

**Pin the date locale explicitly.** `en-GB` formatted an entry modified
2025-10-07 as `07/10/2025` where the live site showed `10/07/2025`: the same
characters, a different day, and invisible until the 13th of a month.

**Match the heading outline, not just the look.** The live listing card's name
was a `<span>`; the rebuild used an `<h2>`, so an archive page shipped ten
`h2`s against the live page's one. That is an SEO change smuggled in as a
styling choice.

**Use the exact asset the live site served, at its natural size.** The header
logo was the uncropped 500×500 original forced into a 180×40 box; WordPress
served a cropped 387×127 asset. Forcing the wrong file into the right box
squashes the mark, and it is the first thing a client notices.

**An SVG `clipPath` with a percentage-width rect resolves against the
viewport, not the element.** Half-filled rating stars rendered grey.

**Reproduce the client's mistakes.** A misspelling in the footer and a
hard-coded copyright year were carried over verbatim and recorded in
`decisions.md` as content fixes for a release of their own. Correcting them in
the migration makes "nothing changed" untrue and buries a real content change
in a diff nobody will read again.

## Tooling bugs that present as content bugs

When an extractor or a check disagrees with the page, suspect the tool:

- A copy extractor that skipped text under 25 characters — sensible for body
  copy — silently dropped three section headings from a page.
- An asset check reported three live images missing because its regex did not
  treat a backtick as a string delimiter, so it swallowed a path out of a
  bundled template literal.

Both looked like missing content. Both were the tooling.

## When it is done

Every row of the style signature agrees on both sides, the heading outline
agrees, the framing coordinates agree at 1440, and 768 and 375 show no
overflow. Not "it looks the same in a screenshot".

And say this to the client in these terms: it is matched by measurement, and
here is the script that proves it. "Looks right to me" invites an argument you
cannot win.
