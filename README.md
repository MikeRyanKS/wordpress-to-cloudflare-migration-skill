# Dynamic WordPress → Cloudflare Migration Skill

**Migrate a dynamic WordPress website — Crocoblock/JetEngine directories,
hundreds of pages, multiple forms — to a prerendered
[Astro](https://astro.build) build on
[Cloudflare Workers](https://workers.cloudflare.com). Cheaper hosting, a much
faster website, and SEO not affected, because every indexed URL is maintained
and the build fails if one goes missing.**

A [Claude Skill](https://docs.claude.com/en/docs/agents-and-tools/agent-skills/overview).
Drop it into Claude Code, Claude Desktop, or any agent that reads skills, and it
turns a vague *"can we move this off WordPress?"* into a plan with a contract
behind it.

---

## Contents

- [What this is for](#what-this-is-for)
- [Why migrate at all](#why-migrate-at-all)
- [The core idea: URL parity is a contract](#the-core-idea-url-parity-is-a-contract)
- [Two kinds of site: simple and client-managed](#two-kinds-of-site-simple-and-client-managed)
- [What an agent can do, and what needs you](#what-an-agent-can-do-and-what-needs-you)
- [Install](#install)
- [Survey any WordPress site in 40 seconds](#survey-any-wordpress-site-in-40-seconds)
- [What's in the box](#whats-in-the-box)
- [Matching the design is the under-estimated part](#matching-the-design-is-the-under-estimated-part)
- [Hard-won details it encodes](#hard-won-details-it-encodes)
- [Things that report success while being wrong](#things-that-report-success-while-being-wrong)
- [It makes the site maintainable afterwards](#it-makes-the-site-maintainable-afterwards)
- [Testing](#testing)
- [Licence](#licence)

## What this is for

Agencies and freelancers who keep migrating client sites off slow, expensive
shared hosting and keep rediscovering the same traps. It covers:

- **Brochure and blog sites** — pages, posts, category archives, contact forms
- **Dynamic WordPress sites** — custom post types, Crocoblock/JetEngine,
  dynamic listings, popups, several forms on one site
- **WordPress directories** — hundreds of listings, faceted filtering across
  several taxonomies, long-tail city/service landing pages
- **Heavy sites** — hundreds of pages and posts, where the URL inventory is far
  too large to check by hand

And it is equally clear about what it is **not** for: a site with a cart,
checkout or user accounts is not a static migration, and the skill says so
*before* you quote rather than after you've promised.

## Why migrate at all

| | WordPress on shared hosting | Prerendered Astro on Cloudflare |
|---|---|---|
| Hosting cost | Monthly, rising | Free tier covers most brochure/directory sites |
| Page delivery | PHP + database per request | Static files from the edge |
| Falls over under traffic | Regularly | No origin to fall over |
| Plugin/security updates | Forever | None |
| Attack surface | Admin, plugins, database | A static file server |

Two honest caveats the skill insists on, because overselling this is how the
job goes wrong:

- **Most of a WordPress bill is often licences, not hosting.** Page builder,
  dynamic-content suite, premium SEO plugin, backups — those genuinely do
  disappear. Email hosting, a CRM or a booking engine in the same invoice do
  not. Ask for the invoices before you build a cost comparison.
- **Sometimes the right answer is to not migrate.** Putting Cloudflare in front
  of the existing WordPress install addresses "slow" and "expensive" in days,
  keeps the checkout working, and is the smallest invoice. The skill makes you
  offer it first anyway.

A migration is only a success if nothing visible changes. That is what the rest
of this is actually about.

## The core idea: URL parity is a contract

Most of this skill exists to protect one thing — that every URL the old site
served still resolves at the same address.

It captures the complete URL inventory from the live WordPress site **before any
work starts**, writes it to a file, and turns that file into a build gate. If a
page goes missing, CI fails and the deploy never happens. Not a checklist
someone remembers to run.

That matters most on directory sites, where the URLs that rank are the long
tail — `/directory/city/springfield/`, `/listing/acme-tax-llc/`, `/blog/page/7/`
— hundreds of them, none individually memorable, all individually valuable.

Three things the skill is emphatic about here, each learned the expensive way:

- **The sitemap is not the whole inventory.** Faceted-filter plugins produce
  indexed, ranking URLs that SEO plugins exclude from the sitemap. A 16-month
  Search Console export is the only source that lists them.
- **A URL list has a blind spot exactly where it hurts.** Cart, checkout and
  account pages are `noindex`, so they appear in neither the sitemap nor Search
  Console — the gate goes green on the pages whose loss costs a business money.
- **Same URL is not the same page.** Titles, meta descriptions, canonicals and
  JSON-LD live in the SEO plugin's post meta, not in the content. Carrying the
  URLs across and silently rewriting every title is a ranking loss that looks
  like bad luck.

## Two kinds of site: simple and client-managed

Triage asks whether a site *can* be migrated. The second question decides what
you actually build, and it gets asked far too late:

> **After handover, does a developer change the content, or does the client?**

| | **Repo-managed (simple)** | **Client-managed (backend)** |
|---|---|---|
| Content lives in | Markdown / JSON in the repo | A database |
| Edited by | A developer, in a PR | The client, in a browser |
| Goes live by | A push | A Publish button that dispatches the build |
| Extra parts | None | Database, auth, RLS, an admin page, accounts, a publish endpoint |
| Auth surface | None | All of it |
| Suits | Brochure sites, blogs, content edited a few times a year | Directories, listings, anything the client adds rows to |

Both ship as the same prerendered static site on the same Worker. In the
client-managed shape the database is a **build-time input**, never a
request-time dependency — so the live site cannot be taken down by it.

Getting this wrong costs in both directions. A brochure site does not need a
backend, and building one is the quickest way to turn a two-week job into a
six-week job with a login screen nobody uses. A directory the client adds to
monthly, handed over as Markdown in a repo, is a site they cannot run — you
will be their CMS forever, for free.

The skill covers both, and `skills/wordpress-to-cloudflare/references/client-managed.md` covers the auth
surface the second one brings with it: closing a database's open sign-up,
creating accounts in SQL only, the two allowlists that must agree, sanitising
content that is no longer trustworthy once an admin exists, and the write that
returns `200` while saving nothing.

## What an agent can do, and what needs you

About 90% of a migration is unattended agent work. The other 10% is
categorically a human's — and it is scattered across the whole timeline, so
discovering it as you go stalls the job repeatedly: the deploy with no API
token, the cutover with nobody holding the registrar password, the forms with a
mail provider that needs three days of approval nobody started.

The line is not "hard versus easy". It is whether a step can be done with a
credential that was handed over, or needs a person who can be asked to confirm
something:

| An agent can do unattended | Only a human can do |
|---|---|
| Survey and classify the site, capture the URL inventory | Create API tokens — the value is shown once |
| Export content, media and SEO meta | Type any secret value |
| Rebuild, match the design, run the gates | Accept terms, create accounts, add a card |
| Deploy, with a token supplied as an env var | Request mail production access, and wait |
| Read DNS and verify what resolves | Confirm a real email reached a real inbox |
| **Change the nameservers**, given registrar access | Solve a bot-check, proving people aren't blocked |
| Run SQL against a database it was given | Cancel the old host, and sign the work off |
| Diff the live site against the build | Decide the risk is acceptable |
| Prove a thing is true | |

Two asymmetries fall out of that, and both are load-bearing:
**verification is agent work while authorisation is human work**, and
**what is human-only is authorisation and real-world confirmation rather than
irreversibility** — the nameserver change is irreversible and perfectly
delegable wherever registrar access exists, so long as the old values are
captured first and the human is told before and after.

`references/access-and-handoffs.md` carries the full login list with lead
times, a message to send the client, the credential rules, and the cutover
table marking the owner of all twelve steps. Two items there have lead times
measured in days and are routinely found at the end: **Search Console access**
and **mail-provider production approval**. Start both on day one.

## Install

As a plugin, which is also what the eval suite needs:

```bash
git clone https://github.com/MikeRyanKS/wordpress-to-cloudflare-migration-skill.git
```

```bash
claude plugin validate ./wordpress-to-cloudflare-migration-skill
```

Or as a bare skill, by cloning just the skill directory into your skills path:

```bash
git clone https://github.com/MikeRyanKS/wordpress-to-cloudflare-migration-skill.git /tmp/wp2cf \
  && cp -R /tmp/wp2cf/skills/wordpress-to-cloudflare ~/.claude/skills/
```

Either way: no dependencies beyond `bash`, `curl`, `dig`, `python3` and `node`.

Then just describe the job:

> *"I've got a WordPress directory on shared hosting with about 400 listings
> and four filter taxonomies. Client wants it faster and cheaper but cannot
> lose any rankings. What's involved?"*

## Survey any WordPress site in 40 seconds

The first thing the skill does is classify the site. The survey script needs no
credentials — WordPress exposes most of this publicly — so it works on a
prospect's site before you quote:

```bash
./scripts/survey.sh example.com
```

```
════════ example.com ════════
  reachable:   HTTP 200 from 203.0.113.10
  generator:   WordPress 6.8.2;Elementor 3.30.1;

  ── post types ──
    core:   post, page
    custom: jet-engine, jet-theme-core, listings

  ── content volume ──
    posts          94
    pages           9
    listings      116  <- custom type

  ── taxonomies ──
    custom: cities, services, certification, states

  ── transactional signals (see triage.md) ──
    none found

  ── forms ──
       6 wpcf7

  ── mail ──
    MX:  10 mx2.examplehost.com. 5 mx1.examplehost.com.
```

That output decides the bucket: **brochure** (days), **directory** (the archives
and facets are the work), or **transactional** (don't).

The mail line matters more than it looks. If the MX records point at the same
host as the site, cancelling that hosting after migration takes the client's
email with it.

## What's in the box

```
.claude-plugin/plugin.json    plugin manifest
skills/wordpress-to-cloudflare/
  SKILL.md                    the workflow and the dos and don'ts
  references/
    access-and-handoffs.md      who does what, which logins, what only a human can do
    triage.md                   classify the site; when NOT to migrate
    url-parity.md               capture the inventory, gate the build, parity beyond the URL
    content-export.md           WP REST export, SEO meta, media, dates
    forms.md                    many forms, one endpoint; Turnstile; spam
    dynamic.md                  custom post types, JetEngine storage, facets, doorway pages
    design-fidelity.md          why the design kept not matching, and the method that fixed it
    client-managed.md           giving a static site a database, an admin and accounts
    email.md                    transactional email and its traps
    cutover.md                  DNS snapshot, diff, nameservers, verification, rollback
    handover.md                 the docs every migrated site must ship with
  scripts/
    survey.sh                   classify a WordPress site, no credentials
    capture-urls.sh             sitemaps + pagination -> the URL contract
    urlcheck.mjs                build gate: every old URL still exists
    linkcheck.mjs               no broken internal links or fragments
    prune-uploads.mjs           ship only the media actually referenced
    style-signature.mjs         diff the real type of two sites, text node by text node
    livecheck.mjs               parity against a LIVE origin, with --ip pinning for cutover
    safe-html.mjs               the two escaping primitives an admin needs, with a self test
evals/                        test cases, runnable with `claude plugin eval`
handouts/
  migration-access-brief.md   standalone, site-neutral brief to paste to another agent
```

`handouts/migration-access-brief.md` is the one file here meant to be copied
*out*. It is the access and ownership guidance with every cross-reference
removed and no site, client or provider specifics, so it can be pasted to an
agent that does not have this skill installed and still stands on its own.

## Matching the design is the under-estimated part

On the migration these notes come from, matching the design took longer than
exporting the content, rebuilding the routes and wiring the forms put together.
It was rebuilt **five times**, and the parity gates were green throughout —
523/523 URLs, zero broken links, zero type errors. Green gates and a client
saying "it doesn't look right" are not a contradiction.

`skills/wordpress-to-cloudflare/references/design-fidelity.md` is the post-mortem. The five root causes, each
of which produced a build that looked finished:

1. **Measuring the element you can see, not the one that owns the text.** An
   Elementor entry title is an `<h1>` at 56px wrapping a `<span>` at 28px.
   `getComputedStyle` on the `h1` returns 56px — a number that appears nowhere
   on the screen. So "port the design by measurement" is not enough advice;
   `skills/wordpress-to-cloudflare/scripts/style-signature.mjs` walks text nodes and measures their real
   parent instead, and one run of it found more than three rounds of comparing
   screenshots.
2. **Matching one page and glancing at the rest.** The home page turned out to
   be a different design altogether — 5,238px of faceted directory against a
   marketing hero in the build. That is a missing feature, not a styling gap.
3. **Comparing by eye, which is nearly blind to things that are *absent*.** A
   whole missing footer, a missing map, three missing images and a missing
   sticky sidebar each survived rounds of looking, because nothing looks broken
   when a block simply is not there. Diff the heading outline first.
4. **Inferring a rule from one example.** Settled by checking eleven pages,
   deliberately including the awkward ones.
5. **Trusting box arithmetic you never verified in the browser.**
   `max-w-[1140px] px-5` puts the gutters inside the 1140, so every page on the
   site was 40px narrow — which reads as "the spacing feels tight", not as a
   bug with a number attached.

Plus the traps that each cost a round: a layered `a { color }` rule beating an
inherited colour, Astro's scoped `<style>` never matching runtime-injected
markup, `&amp;` arriving literally in 31 of 116 names, and `en-GB` rendering
10/07 as 07/10.

## Hard-won details it encodes

These cost real hours, and they're written down with the reasoning so they're
understood rather than obeyed:

- **A DNS scanner cannot find your DKIM records.** Import tools miss them —
  selectors are unguessable by design — and the result is mail that silently
  starts landing in spam after cutover with nothing in any dashboard to explain
  it. Snapshot the live zone yourself and diff against the scan; each side
  catches what the other drops.
- **Load the verification script where the widget is, not where the first form
  is.** A widget with no script renders nothing, the form posts with no token,
  and the server tells the visitor to complete a check that isn't on the page.
  It fails closed and logs nothing, because a missing token looks exactly like a
  visitor who never solved one.
- **Turnstile tokens are single-use and expire in ~5 minutes.** If the form
  doesn't reset the widget, one rejected submission locks that visitor out
  permanently — and someone who takes six minutes writing a considered enquiry
  hits it having done nothing wrong.
- **A widget inside a closed `<dialog>` cannot render implicitly.** The implicit
  sweep runs once at load and skips anything `display: none`.
- **A `403 authorization` error means your credentials worked.** Reacting to it
  as though it were a bad key means rotating something that was never broken.
- **`console.error(msg, err)` drops the message** in Cloudflare's log viewer and
  shows a bare stack. Interpolate instead, or you'll debug blind.
- **`wrangler deploy` replaces the whole `vars` block** but leaves secrets
  alone. Anything set in the dashboard that must survive a deploy belongs as a
  secret even when it isn't secret.
- **Don't prerender every facet combination.** 80 cities × 12 services is 960
  pages Google never saw — a textbook doorway pattern. Generate the ones that
  already rank; sell the rest as a separate, measured piece of work.
- **Don't redesign and re-platform in the same release.** If traffic moves you
  won't know which change did it, and you'll be guessing in front of a client.
- **Check the authoritative record before theorising.** If submissions might be
  failing, query the database. It knows; your reading of the logs may not.
- **A database's sign-up is probably open.** On Supabase it is the default, so
  "has a valid session" is not "is an administrator" — anyone who can receive
  email can get one. Close it with a trigger that refuses any account not
  created over a direct SQL connection, which blocks public sign-up, emailed
  invites and the dashboard's "Add user" in one rule.
- **`set:html={JSON.stringify(x)}` is an injection sink.** An HTML parser ends
  a `<script>` at the first `</script>` in its text regardless of what JSON
  thinks the quoting is, so a listing named `Acme </script><script>…` closes
  your JSON-LD block and opens a real one. It affects the breadcrumb schema
  too, long before any admin exists.
- **Prove a change's footprint by diffing built HTML.** It turns "this should
  be safe" into "510 of 521 pages differ only inside the JSON-LD" — and it is
  how you show a security fix cost nothing.
- **Keep the old host until sign-off, for evidence as well as rollback.** While
  it is up it is the only thing that can still answer what the site used to
  serve; it settled an argument about six page titles days after cutover.

## Things that report success while being wrong

The most useful list in the skill. Every one of these is a green result that is
not evidence:

| What you see | What is actually true |
|---|---|
| `200 []` from a filtered `PATCH`/`DELETE` | RLS removed every row. Nothing was written, and the UI says "Saved." |
| A live URL check passing right after cutover | Your resolver is still cached on the **old** host. You graded the site you are replacing. |
| A green URL-parity gate | The addresses exist. It says nothing about the design, the head tags or the schema. |
| No CI runs for a repo | Someone deployed it by hand. CI history is not deployment history. |
| Your own `decisions.md` | One stated the structured data had been replicated. The built HTML showed 301 pages' worth had been dropped. |
| A Turnstile widget that isn't rendering | If the server still verifies, every real submission is being rejected. |
| `console.error(msg, err)` | Cloudflare's viewer shows a bare stack and drops the message. |
| "Saved." after a delete-then-insert | If the insert failed, the delete already happened. The entry is in no taxonomy. |

The habit that catches all of them: **ask what the result would look like if the
thing were broken.** If the answer is "the same", it is not a check.

## It makes the site maintainable afterwards

A migrated site that only its builder understands is a liability. The skill
specifies a documentation set that ships in the repo — what the site is, where
everything lives, how to add a post or change a price, the DNS snapshot and
rollback path, and a `decisions.md` recording everything that looks wrong
without context.

The test for including a decision: *would someone competent, six months from
now, be tempted to "fix" this?* If yes, it gets written down — because the
uploads path really does look wrong, and renaming it really does break every
indexed image.

It also writes a `CLAUDE.md` so the next agent to open the repo doesn't helpfully
tidy a URL into a 404.

## Testing

```bash
claude plugin eval --path .
```

Two things have to be true first, and neither announces itself.

**1. Your CLI needs the `eval` subcommand.** It is absent from 2.1.175, where
`claude plugin eval` silently falls back to printing the plugin help and exits
`0` — so a quiet run proves nothing. It is present in 2.1.331. Check before
believing anything:

```bash
claude plugin eval --help
```

If it is missing, `claude install latest`. Note that the Claude desktop app
bundles its own, often newer, binary, so a usable one may already be on disk:

```bash
ls ~/Library/Application\ Support/Claude/claude-code/
```

**2. The CLI itself has to be signed in.** A fresh CLI process can fail with
`401 OAuth access token is invalid` while the desktop app works perfectly,
because the app holds a live token that a child process cannot use. `claude
auth status` is no help here — it happily reports a stored login while every
request 401s. Fix it with a sign-in, then re-check:

```bash
claude auth login
```

This bites hardest when you try to run the suite from inside a Claude Code
session: every invocation 401s and it looks like a sandbox problem. It is not.

Useful flags once it runs: `--ablation with-without` is the default when a
plugin resolves, so **the no-plugin baseline arm comes for free**;
`--case <glob>` to run one case; `-j 4` for concurrency (all arms share your
rate limit); `--json out.json` for the full per-grader detail;
`--max-cost-usd` for a hard ceiling; `--trust-plugin` to answer the
first-run trust prompt in CI.

What you can always check, on any version:

```bash
claude plugin validate .
```

That validates the manifest **and** parses the skill's frontmatter — worth
running on any skill you maintain, because a frontmatter YAML error does not
announce itself. This skill had one: an unquoted `description` containing
`cases: Crocoblock`, and a colon-space inside a plain scalar ends the scalar.
The whole description was being dropped at load, so the skill could not trigger
on its own. It is a folded block scalar (`>-`) now, which is why.

Seven cases, three graded assertions each:

| Case | Asks whether the model |
|---|---|
| `triage-rejects-transactional-site` | refuses a cart/checkout site instead of quoting it |
| `plans-directory-with-facets` | captures the URL list first and filters client-side |
| `diagnoses-turnstile-lockout` | finds a form that silently rejects real visitors |
| `chooses-repo-managed-over-backend` | sizes "I want to edit it myself" instead of building an admin for a 12-page site |
| `diagnoses-silent-filtered-write` | knows a policy-filtered write returns success having written nothing |
| `diagnoses-design-mismatch` | measures the element that owns the text, and stops comparing screenshots |
| `verifies-cutover-against-new-origin` | distrusts a post-cutover check that may have graded the old site |

Each is a plausible message from a competent developer, with the tempting wrong
answer left in reach — a reused admin that "should be quick", a 200 response, a
clean sweep twenty minutes after a nameserver change.

### Measured, 2026-11-28 — and most of it is not the skill

Run on 2.1.331 with the default `--ablation with-without`, three runs per arm,
42 runs, $7.35. **With the skill: 21 of 21 assertions, every run, every case.**
Without it, the aggregate delta is +0.21, and the aggregate flatters it badly.
Per assertion:

| | count | what it means |
|---|---|---|
| Never passed without the skill (0/3) | **2** | genuinely only here |
| Passed 1–2 of 3 | 4 | the skill makes it reliable |
| Passed without it every time (3/3) | **15** | regression guards, not evidence |

The two that carry real signal are `01-measure-the-owning-element` and
triage's `01-flags-not-static`. The design one is the most valuable assertion
in the suite, which figures — it is the insight that cost five rebuilds.

**So be sceptical of this suite, not reassured by it.** A capable model already
knows most of general migration practice. `diagnoses-turnstile-lockout` passes
cold on all three graders; so did both halves of the Supabase and cutover cases
before they were sharpened. A case that passes cold guards against regression
and proves nothing about the skill.

### Two cases that resisted being fixed, recorded rather than hidden

`diagnoses-silent-filtered-write` and `verifies-cutover-against-new-origin`
originally passed cold on all six assertions. Each had its third grader
rewritten to demand something skill-specific — treating the silent write as
systemic rather than as one broken save, and keeping the old host for evidence
rather than only for rollback. Both now discriminate perfectly: **0 of 3
without the skill.**

But they fire only **1–2 of 3 runs with it**, so those two cases no longer pass
at threshold 1. Promoting both points from their reference files into SKILL.md
itself — the obvious diagnosis, since a reference is not always read — produced
**no measurable improvement**. That change was kept because the content belongs
there, but it did not fix this.

The honest reading is that both graders demand a particular good insight rather
than something a correct answer must contain, which makes them strict rather
than discriminating, and n=3 cannot tell 1-in-3 from 2-in-3. Raising the run
count, or replacing the two cases with ones built on must-have skill-specific
content, is the next real work. Tuning them further against three samples would
be fitting noise.

Running the suite against a real migrated repository is also how the
missing-verification-script bug in that list was found. It was live at the time.

## Licence

MIT. No warranty — you are migrating someone's business website. Verify
everything, and keep the old host alive until the client confirms they don't
need it.
