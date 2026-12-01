---
name: wordpress-to-cloudflare
description: >-
  Migrate a dynamic WordPress website to a prerendered Astro build on
  Cloudflare Workers — cheaper hosting, a much faster website, SEO not
  affected because every indexed URL is maintained. Handles the hard cases:
  Crocoblock/JetEngine custom post types, a WordPress directory with faceted
  filtering, heavy sites of hundreds of pages, multiple forms on one site,
  Elementor layouts, and transactional email. Use this whenever someone
  wants to move a site off WordPress, off shared hosting (Hostinger,
  GoDaddy, Bluehost, SiteGround, WP Engine), onto Cloudflare, Astro or
  static hosting, or wants a WordPress site faster, cheaper or rebuilt or
  modernised without losing rankings — even if they name only one piece of
  it, like "export my WordPress posts", "migrate a JetEngine directory",
  "replace Contact Form 7", "will I lose my SEO", "keep the same URLs",
  "reduce my hosting bill", or "move the DNS to Cloudflare". Also use it to
  decide whether a site can be migrated at all (carts and checkouts cannot),
  to give a migrated site a browser admin so the client can still edit their
  own content (a database-backed CMS behind a static build, with accounts
  and a publish button), and to maintain or document a site already migrated
  this way.
---

# WordPress → Astro on Cloudflare

You are replacing a running business website. Someone's enquiries, rankings and
inbox depend on it. The migration is judged almost entirely on what *doesn't*
change: the URLs, the inbound mail, the leads arriving.

That framing drives everything below. Speed is not the point; nothing silently
breaking is the point.

**Take only the parts that apply to the site in front of you.** This covers
brochure sites and client-managed directories alike, and roughly half of it is
conditional. The survey and the two questions below tell you which half. See
"The spine" for the table of what applies when.

## Before anything else: is this migratable?

**Read `references/triage.md` and run `scripts/survey.sh <domain>` before
promising anything.** A ten-minute survey decides whether this is a weekend job
or a rebuild that shouldn't be sold as a migration.

The survey prints the site's post types. What it finds puts the site in one of
three buckets:

| What the survey shows | Bucket | What it means |
|---|---|---|
| `post`, `page`, maybe `elementor_library` | **Brochure/blog** | Straightforward. Plan in days. |
| Custom post types + taxonomies, JetEngine, faceted filters | **Directory** | Doable. The archives and facets are the work. See `references/dynamic.md`. |
| `/cart/`, `/checkout/`, `/my-account/`, `orders`, WooCommerce, memberships | **Transactional** | **Stop.** This is not a static migration. |

The third bucket is the one that matters, because it is the one people
misjudge. A site with a cart, a checkout, logged-in accounts or stored orders
has server-side state and payment flows that a prerendered build and a small
Worker do not replace. You can migrate the *marketing* pages and leave the shop
on WordPress, or you can scope a genuine rebuild — but say which, in writing,
before any work starts. Quoting a migration and delivering a broken checkout is
how this goes badly wrong.

Say what you found plainly, including when the answer is "don't".

## Then the second question: who edits it afterwards?

Triage decides whether the site can be migrated. This decides the shape of
what you build, and it is asked far too late far too often:

> **After handover, does a developer change the content, or does the client?**

| | **Repo-managed (simple)** | **Client-managed (backend)** |
|---|---|---|
| Content lives in | Markdown / JSON in the repo | A database |
| Edited by | A developer, in a PR | The client, in a browser |
| Goes live by | A push | A Publish button that dispatches the build |
| Extra parts | None | Database, auth, RLS, an admin page, accounts, a publish endpoint |
| Auth surface | None | All of it |
| Suits | Brochure sites, blogs, anything edited a few times a year | Directories, listings, anything the client adds rows to |

Both ship as the same prerendered static site on the same Worker. The database
is a **build-time input**, never a request-time dependency, so the live site
cannot be taken down by it.

Get this wrong in either direction and it costs:

- **A brochure site does not need a backend.** Building one is the most common
  way to turn a two-week job into a six-week job with a login screen nobody
  uses. Ask how often the content changes and who changes it. Most WordPress
  sites are edited twice a year.
- **A directory the client adds to monthly, delivered as Markdown in a repo,
  is a site they cannot run.** You will be their CMS forever, for free.

If the answer is client-managed, read `references/client-managed.md` before you
design any of it. Adding an admin means "has a valid session" stops being the
same claim as "is an administrator", and there are four specific traps — one of
which reports success while writing nothing — that are much cheaper to know
about than to discover.

## The spine — and taking only the parts that apply

**This skill covers a range of sites, and no single migration needs all of
it.** Decide what applies from the survey and the two questions above, then
work only those steps. Half of what follows is conditional, and applying a
conditional part to a site that does not have it is not thoroughness — it is
noise that costs days and credibility. Asking a client for a database login
and starting a mail-provider approval for a five-page brochure site tells them
you have not understood their site.

| # | Step | Reference | Applies |
|---|---|---|---|
| 0 | Establish access | `access-and-handoffs.md` | **always, first** |
| 1 | Capture the URL list | `url-parity.md` | **always** |
| 2 | Export the content | `content-export.md` | **always** |
| 3 | Rebuild design and routes | `design-fidelity.md` | **always**, unless the client has explicitly bought a redesign |
| — | Custom post types, taxonomies, facets | `dynamic.md` | the survey found a custom post type or a filter plugin |
| 4 | Wire the forms | `forms.md` | the site has at least one form |
| 5 | Build the admin | `client-managed.md` | the **client** will edit content after handover |
| 6 | Set up email | `email.md` | the site sends mail, **or** anyone uses a mailbox at the domain |
| 7 | Cut over DNS | `cutover.md` | **always** |
| 8 | Write the handover docs | `handover.md` | **always** |

Five of those are unconditional; the rest are not. Read a reference when you
reach its step and have established that it applies — they are long, and only
one is relevant at a time.

**A brochure or blog site** typically needs 0, 1, 2, 3, 7, 8, plus forms if it
has any. No `dynamic.md`, no `client-managed.md`, often no `email.md` beyond
not breaking the mail records that already exist. That is a smaller job and it
should be quoted and run as one.

**A directory the client maintains** needs all of it, and the admin and the
facets are where the time goes.

If you are unsure whether a part applies, the survey and a question to the
client settle it in minutes. Guessing wrong in the direction of "build it
anyway" is the expensive mistake.

Steps 1 and 8 are the two people skip and the two that cause the most damage
later. Step 1 is the contract you are held to. Step 8 is why anyone can touch
the site in six months.

Step 0 is the one that is skipped every single time, and it costs days rather
than damage — see the section right below.

Step 3 is the one that is consistently **under-estimated**. On the migration
these notes come from it took longer than the content export, the route rebuild
and the forms put together, and the design was rebuilt five times. Read that
reference before quoting, not after.

## Step 0 — Establish access before you start

Roughly 90% of a migration is work you can do unattended. The other 10% is
categorically a human's: creating credentials, accepting terms, paying for
things, and confirming a real email landed in a real inbox. That 10% is
unavoidable and **scattered across the whole timeline.**

Discover it as you go and the job stalls over and over — you reach the deploy
with no API token, the cutover with nobody holding the registrar password, the
forms with a mail provider that needs three days of approval nobody started.
Each is a day lost to a two-minute task.

So settle all of it at the start, in one conversation — but **inventory your
own access before you ask for anything.**

**Check your connectors first.** Hosting panels, registrars, DNS and edge
providers, databases and mail providers all have them, and the environment may
already be wired up for this client's stack. Asking for credentials you already
hold is a wasted round trip and a poor first impression. Three places to look:
your own tool list (including tools listed but not yet loaded), connectors that
are present but **not yet authorized**, and whatever is already signed in or
set — the git CLI's auth status, the deploy tool's `whoami`, the *names* of
secrets already configured.

A connector that exists but is unauthorized changes the ask entirely:
*"please authorize the X connector"* takes the client seconds, moves no
credential anywhere new, and is a far better request than a password. Prefer it
every time.

Map it **capability by capability**, because a connector rarely covers a whole
provider — one may write DNS records but not mint an API token, or set the
nameservers but not pay the invoice. Then **ask only for the gaps.**

`references/access-and-handoffs.md` has the inventory checklist, the full
login list with lead times, a message to send the client, and the cutover table
marking the owner of every step. The shape:

**The line is not "hard versus easy."** It is whether the step can be done
with a credential that was handed over, or needs a person who can be asked to
confirm something. Which produces two asymmetries worth holding on to:

- **Verification is agent work; authorisation is human work.** An agent can
  prove a thing is true far better than a person can. It cannot decide the
  risk is acceptable.
- **What is human-only is authorisation and real-world confirmation, not
  irreversibility.** The nameserver change is irreversible and perfectly
  delegable wherever you have registrar access — many registrars expose it
  through an API or a connector. Record the old values first, read the new
  ones off the provider's own page, and tell the human immediately before and
  after. Reversibility is not the test; delegability is.

**Only a human:** creates API tokens (the value is shown once), types any
secret value, accepts terms, adds a payment method, requests mail-provider
production access, confirms mail actually arrived, solves a bot-check to prove
people are not blocked, cancels the old host, signs the work off.

**Two things have lead times measured in days** and are routinely discovered
at the end: **Search Console access** — the only source for indexed URLs the
sitemap omits — and **mail-provider production approval**, which is an
application rather than a setting. Start both on day one.

**When one step needs a person, do not stop the job.** Finish everything that
does not depend on the answer, then name the blocker precisely: which
credential, where it is created, what is waiting on it. On an unattended run,
hold that step, complete the rest, and say afterwards what you held — and
never take a yes from anything other than the person.

## Step 1 — Capture the URL list first

Do this before touching anything, while the old site is still the source of
truth. `scripts/capture-urls.sh <domain> > docs/wordpress-urls.txt` pulls every
URL from the sitemaps and expands paginated archives.

That file is the contract. Every URL in it must exist in the build or have a
deliberate 301. `scripts/urlcheck.mjs` turns it into a build gate that fails CI
— not a checklist someone remembers to run.

**The sitemap is not the whole inventory.** Ask for a 16-month Search Console
Pages export as well. Faceted-filter plugins produce indexed, ranking URLs that
SEO plugins leave out of the sitemap, and on a directory those long-tail pages
are the ones earning money. And note what a URL list built this way cannot see:
cart, checkout and account pages are `noindex`, so they carry no impressions and
appear in neither source — the gate goes green on exactly the pages whose loss
hurts a business most.

Same URL is not the same page. Titles, meta descriptions, canonicals and JSON-LD
are what rankings actually rest on, and they live in the SEO plugin's post meta
rather than in the content. `references/url-parity.md` covers carrying them
across and diffing them.

Capture it early for a reason that only bites later: once the new site is live,
you can no longer ask the old one what it used to serve.

## Step 3 — Rebuilding

**Astro, `output: 'static'`, no adapter.** A Cloudflare Worker serves `dist/`
through the `ASSETS` binding and handles the few dynamic routes. Static
hosting plus one small Worker is enough for everything except the transactional
bucket.

**Match `trailingSlash` to what WordPress served** — almost always `'always'`.
Getting this wrong changes every URL on the site, which is the one thing the
job exists to prevent.

**Keep the media paths byte-identical.** WordPress serves images from
`/wp-content/uploads/YYYY/MM/…`. Keep that exact path in the new build. It
looks odd in an Astro project and it means every image URL already indexed, hot-
linked or embedded in a post still resolves. Renaming them is a self-inflicted
wound with no upside.

**Port the design by measurement — and measure the right element.** Full
method and the five root causes in `references/design-fidelity.md`. The short
version, because the obvious reading of "measure it" is what produced four of
those rounds:

- **The parity gates cannot see the design.** 523/523 URL parity and zero
  broken links stayed green through five rounds of a design that did not match.
- **`getComputedStyle` on the tag you can see returns the wrong number.** An
  Elementor entry title is an `<h1>` at 56px wrapping a `<span>` at 28px.
  Measure the h1 and you build every heading to a size that appears nowhere on
  the page. Walk text nodes and measure `node.parentElement` instead —
  `scripts/style-signature.mjs` does it in 47 lines, and one run of it found
  more than three rounds of comparing screenshots.
- **Eye comparison is nearly blind to things that are absent.** A whole missing
  footer, a missing map and three missing images read as "looks a bit plain".
  Diff the heading outline first, then the styles.
- **Match one template at a time.** The home page of a directory is usually the
  faceted listing itself, not a landing page, and that is a missing feature
  rather than a styling gap.

**Carry over only referenced media.** `scripts/prune-uploads.mjs` deletes
uploads nothing in the build references. Run it *after* the design work, not
before — matching the design pulls in assets you'd otherwise delete and
re-download.

## Step 4 — Forms

Full detail in `references/forms.md`. The shape:

- **One endpoint, many forms.** `POST /api/contact` with a hidden `form` field
  naming which form it was. Sites in these buckets routinely have three or four
  forms; one endpoint with a discriminator beats four near-identical handlers.
- **One shared leads table** across all a studio's client sites, with `source`
  naming the site. One query answers "all leads, all clients".
- **The service-role key lives only on the Worker.** The browser never talks to
  the database.
- **Turnstile plus a honeypot**, and read the Turnstile section of that file
  before you wire it — tokens are single-use and the failure mode is a form
  that silently refuses real people.
- **Never ship half a Turnstile pair.** A build without the site key renders no
  widget while a Worker that still verifies rejects every submission. If you
  are not doing both halves, do neither and keep the honeypot.
- **Know how the client finds out a lead arrived.** With no mail provider
  configured, a lead is written to the database and seen only by someone who
  opens the admin. That is a defensible choice and a terrible surprise. Say it
  out loud at handover.

## Step 5 — The admin, only if the site is client-managed

Skip this entirely for a repo-managed site. If the client edits their own
content, `references/client-managed.md` is required reading before you design
any of it. The four things that reference exists for:

- **Sign-up on a hosted database is probably open by default.** It is on
  Supabase. So "has a valid session" is not "is an administrator", and the
  admin's gate must test an allowlist, not a session.
- **A write that RLS filters comes back `200 []`, not an error.** PostgREST
  removes the rows rather than failing, so an account that is signed in but not
  allowed is told "Saved." while nothing is written. Ask for the representation
  and count the rows — in **every** write, not just the one you are debugging.
  One unchecked write is the whole hole again.
- **Write join-table saves as a diff, never delete-then-insert.** If the insert
  fails — a stale checkbox naming a term someone deleted in another tab is
  enough — the delete has already happened, and the record is left with no
  taxonomy at all, invisible on every archive, while the page says "Saved."
  Add what is new, remove only what was unticked, and check both responses.
- **You now have two allowlists** — who may write content, and who may publish
  and read leads — and an address in one but not the other is a half-working
  account that fails quietly. Grant them together.
- **The content stopped being trustworthy.** Sanitise anything from the
  database that reaches a page as HTML, including JSON written into a
  `<script>`, and apply it at the data boundary rather than the template.

Publishing goes through the Worker, which holds the dispatch token, because
Workers has no deploy hook. Poll for the build's outcome: a rebuild can fail on
a gate, and from the editor that looks exactly like success.

## Step 7 — Cutover

Full detail in `references/cutover.md`. The order exists because mail is the
part with no undo:

1. Add the zone to Cloudflare — changes nothing on its own.
2. **Diff the imported records against your own snapshot of the live zone.**
   Scanners miss DKIM keys; your own sweep misses hosts that `ANY` hides. Each
   side catches what the other drops.
3. Add email records.
4. Move the nameservers.
5. **Prove inbound mail still arrives** before touching the website records.
6. Point the domain at the Worker.
7. Re-run the URL list against the live domain.

## Things that report success while being wrong

Every one of these cost real time, and they share a shape: a green result that
is not evidence. Learn the list — it is the single most useful thing on this
page.

| What you see | What is actually true |
|---|---|
| `200 []` from a PostgREST `PATCH`/`DELETE` | RLS filtered every row. **Nothing was written** and the UI says "Saved." |
| A live URL check passing right after cutover | Your own resolver is still cached on the **old** host. You graded the site you are replacing. |
| A green parity gate | The addresses exist. Says nothing about the design, the head tags or the structured data. |
| No CI runs for a repo | Someone deployed it by hand from a laptop. **CI history is not deployment history.** |
| Your own `decisions.md` | On one site it stated the structured data had been replicated. Measuring the built HTML showed 301 pages' worth had been dropped at cutover. |
| A Turnstile widget that is not rendering | If the Worker still verifies, **every real submission is being rejected.** |
| `console.error(msg, err)` in Cloudflare's log viewer | Renders as a bare stack and **drops the message** — the part that says what failed. |
| "Saved." after a delete-then-insert join save | If the insert failed, the delete already happened. The entry is in no taxonomy, invisible on every archive. |
| A rebuild dispatched by a Publish button | It may have failed on a gate. Nothing tells the editor unless you poll for it. |

The habit that catches all of them: **ask what the result would look like if the
thing were broken.** If the answer is "the same", it is not a check.

## Dos and don'ts

**Do capture the URL list before you start.** It is the only moment the old
site can still tell you what it served.

**Do make parity a build gate.** A check that fails CI is a guarantee; a check
someone runs when they remember is a hope.

**Do read the error before acting on it.** A `403 authorization` from AWS means
your credentials worked. An `invalid-input-response` from Turnstile means the
token was wrong, not the secret. Reacting to the first as if it were the second
means rotating a key that was never broken.

**Do interpolate error messages into log strings.** `console.error(msg, err)`
renders as a bare stack in Cloudflare's viewer and drops the message — the part
that says what actually failed. `console.error(\`${msg}: ${err.message}\`)`
keeps it. Two separate afternoons were lost to this.

**Do check the authoritative record before theorising.** If submissions might
be failing, query the database. It knows. Reasoning from logs you half-read
produces confident wrong answers.

**Do prove a change's footprint by diffing the built output.** Build, snapshot
`dist/`, make the change, rebuild, then diff normalised HTML file by file. It
turns "this should be safe" into "510 of 521 pages differ only inside the
JSON-LD, and the other 11 are the pagination pages whose titles I meant to
change". Normalise the bundler's content hashes and any per-build random ids
first, or everything differs and the tool is useless. This is also how you
prove a security fix cost nothing: a sanitiser that leaves 521 of 521 pages
byte-identical is not a debate.

**Do put a risk the client owns to the client, then record their answer.**
Scraped Google or Yelp ratings republished as your own `aggregateRating` are
against Google's review-snippet guidance and can earn a manual action — and
they are also the only way to get stars in the results. State the trade-off,
let them decide, write down who decided and when, and note which single line to
remove if it goes wrong. Keep the original recommendation in the record rather
than deleting it; it is what you will re-read if the risk lands.

**Do check whether a long-standing fault is load-bearing before fixing it.**
Eight directory entries were missing their city taxonomy term, which read as an
obvious content fix. They were duplicate imports of firms that already had
their terms, and the missing terms were the only thing keeping the same firm
from appearing twice on a page that ranks. Work out what breaks when you fix
it.

**Do measure what the old site actually emitted before adding structured
data.** An SEO plugin's `AccountingService` node on 287 archive pages was the
*site's own organisation*, repeated identically — not per-listing schema. Half
the plan was built on misreading it.

**Don't migrate a site with a cart, a checkout or user accounts** and call it a
migration. See triage.

**Don't let a scanner be your only DNS inventory.** Cloudflare's import cannot
find DKIM selectors — they're unguessable by design — and a missing DKIM record
means mail starts landing in spam with nothing in any dashboard to explain it.

**Don't put anything in `vars` that must survive a deploy.** `wrangler deploy`
replaces the whole `vars` block from the config file. Dashboard-added variables
are wiped; secrets are left alone. Anything set outside the repo belongs as a
secret even when it isn't secret.

**Don't rename the uploads paths**, change the trailing slash, or "tidy" slugs.
Every one of those is a URL change wearing a different hat.

**Don't leave the old host running but unreachable, and don't cancel it
early.** FTP to the old install is the only way back into the original site.
Keep it until the client confirms nothing is needed from it.

And keep it for a second reason, which is the one people forget: **while it is
up it is the only thing that can still answer what the old site used to
serve.** The export and head-capture scripts have no source once it is gone,
and "did we break this, or was it always like that?" becomes unanswerable. On
one migration it settled exactly that question days after cutover, about six
page titles that turned out to be deliberate rewrites. Cancel after sign-off,
not before.

**Don't redesign and re-platform in the same release.** Ship it looking like the
old site. If traffic moves afterwards, you need to know which change did it, and
with both changed at once you are guessing in front of a client.

**Don't quote before you survey, and don't quote fixed-price on a site you
haven't looked inside.** A short paid discovery is the professional move and
clients respect it. "I found something in your admin that changes the plan" is a
trust-building conversation before the work and a climbdown during it.

**Don't promise the hosting saving without seeing the invoices.** Most of a
WordPress bill is often licences, which genuinely do disappear — but email, a
CRM or a booking engine in the same invoice do not. See `references/triage.md`.

**Don't deploy a verification control you haven't tested as a human.** You can
prove bots are blocked. Only a person can prove people aren't.

**Don't trust your own machine's DNS to tell you the new site works.** For
hours after a nameserver change your resolver may still answer with the old
origin, so the post-cutover check passes against the site you just replaced.
Pin the connection to the new origin — `curl --resolve`, or
`scripts/livecheck.mjs --ip` — and confirm the `server` header says who
replied. Query an outside resolver for the A record and the zone's NS to tell
"not propagated" apart from "my cache is stale".

**Don't let "it came from WordPress" mean "it is trusted" once an admin
ships.** The content now comes from whoever holds an account, and closing
sign-up is the moment that claim stops being safe. Anything from the database
rendered as HTML needs sanitising — including JSON written into a `<script>`,
which is the one people miss. See `references/client-managed.md`.

**Don't treat a `200` as proof a write happened.** Ask for the representation
and count the rows.

**Don't redesign, re-platform and add a CMS in one release.** The same argument
as not redesigning while re-platforming, one step further: if leads stop
arriving you need to know which of the three did it.

## Step 8 — The site must ship with its documentation

A migrated site that only you understand is a liability. `references/handover.md`
specifies the docs set every migration produces — what the site is, how its pages
connect, where everything lives, how to change it, and the traps. Write it as you
go, in the repo, not afterwards from memory.

Two of those files are the ones people skip and then wish they had: a page graph
showing how the routes and the form flow actually fit together, and a
`decisions.md` recording everything that looks wrong without context.

That reference also covers the four generated machine-readable files — sitemap,
RSS, `robots.txt` and `/llms.txt` for AI crawlers. Carry over and verify any the
old site had; create the ones it didn't.

Commit messages are part of this. When something behaved surprisingly, record
why in the commit that fixes it — that is where the next person looks.
