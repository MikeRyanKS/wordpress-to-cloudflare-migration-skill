# When the client has to edit it: giving a static site a backend

`references/dynamic.md` covers reading a directory. This file covers the other
half of the question, and it is the one that decides the shape of the whole
job:

> **After handover, who changes the content — a developer, or the client?**

Ask it out loud, early, and write the answer down. It roughly doubles the work
and it adds an entire security surface that the read-only shape does not have.

## Two delivery shapes

| | **Repo-managed (simple)** | **Client-managed (backend)** |
|---|---|---|
| Content lives in | Markdown / JSON in the repo | A database |
| Edited by | A developer, in a PR | The client, in a browser |
| Goes live by | A push | A Publish button that dispatches the build |
| Needs | Nothing beyond the build | Database, auth, RLS, an admin page, accounts |
| Auth surface | None | The whole of it |
| Right for | Brochure sites, blogs, anything whose content changes a few times a year | Directories, listings, anything the client adds rows to |

A brochure site does **not** need a backend, and giving it one is the most
common way to turn a two-week job into a six-week job with a login screen
nobody uses. Most WordPress sites are edited twice a year. Ask how often, and
by whom, before you build an admin.

Conversely: a 100-entry directory that the client adds to monthly, delivered as
Markdown in a repo, is a site they cannot run. You will be their CMS forever.

## The client-managed architecture

Static build, database behind it, no server rendering:

```
Browser ──→ /admin/ (static page, publishable key)
                │  reads + writes via PostgREST, gated by RLS
                ▼
          Postgres (Supabase)
                ▲
                │  content:pull at build time → JSON in the repo
          Build (CI) ──→ dist/ ──→ Worker ASSETS binding
                ▲
                │  POST /api/publish  (Worker holds the dispatch token)
          Publish button
```

Four properties worth keeping:

- **The site stays prerendered.** The database is a build-time input, not a
  request-time dependency. The live site cannot be taken down by the database.
- **Content round-trips.** `content:pull` writes the DB to JSON in the repo;
  `content:push` sends it back. A developer or an agent edits the JSON; the
  client edits the admin. Both work, neither is privileged.
- **The pull runs on every build and fails the build if the database is
  unreachable.** Shipping the committed snapshot instead means quietly
  deploying stale content, which is worse than not deploying.
- **The browser never holds a privileged key.** Only the publishable key, with
  RLS doing the actual work. Delete any hardcoded key fallback in the client —
  a fallback that works is a fallback nobody notices is wrong.

## Security: the part that is genuinely dangerous

A read-only migration has almost no attack surface. The moment you add an
admin, you own all of this.

### "Has a valid session" is not "is an administrator"

**Supabase sign-up is open by default.** Anyone who can receive email can
create an account on the project. If the admin's only check is "is there a
session", you have published the edit button.

This is not theoretical: it is the default setting, and the default is open.

Close it at the database, not in the dashboard UI:

```sql
-- Refuse any auth.users insert that did not come from a direct SQL connection.
create or replace function public.accounts_are_made_in_sql_only()
returns trigger language plpgsql security definer as $$
begin
  if session_user in ('postgres', 'supabase_admin') then return new; end if;
  raise exception 'Accounts on this project are created in SQL by the owner.'
    using errcode = '42501';
end $$;
```

Notes that cost time to learn:

- Test it with **`session_user`**, not `current_user`. `SECURITY DEFINER`
  rewrites `current_user` and leaves `session_user` alone, which is exactly why
  the check uses it.
- A trigger like this blocks public sign-up, emailed invites **and** the
  dashboard's "Add user" — all three go through GoTrue as
  `supabase_auth_admin`. That is the point: one rule, no side doors.
- Sign-up returns a **decoy 200** for an address that already exists, by
  design, so you cannot use the sign-up response to test anything.
- Create the account and grant it in **one transaction**, so "can sign in but
  cannot edit anything" is not a state you can accidentally produce.

### Two allowlists, and they are not the same list

On a site with both an admin and privileged endpoints you will end up with:

1. **The RLS predicate** — who may write content.
2. **The Worker's `ADMIN_EMAILS`** — who may publish, and who may read leads.

An address in one and not the other is a half-working account, and **the
failure is quiet in both directions**. Document them together, grant them
together, and have the privileged endpoints **fail closed when the list is
unset** rather than falling back to "any signed-in user".

### The silent-write trap — read this before writing any admin

**PostgREST answers a `PATCH` or `DELETE` that a policy filters out with `200`
and an empty array. Not an error.**

So an account that is signed in but not on the allowlist gets told "Saved."
while nothing whatsoever was written. The UI is cheerful and the database is
untouched.

Every write from the browser must therefore:

```js
// Prefer: return=representation, then COUNT what came back.
const rows = await res.json();
if (editing.id && rows.length === 0) throw new Error(NOT_PERMITTED);
```

Switch one of those to `return=minimal` to save bandwidth and you have
reintroduced it. Say so in a comment next to the header.

### Never give the shared leads table a readable policy

If you use one leads table across several client sites (see
`references/forms.md`), it has RLS on with **no policies**, so only the
service-role key reaches it, and the admin reads leads through the Worker.

Giving it an `authenticated` `SELECT` policy to "simplify the admin" exposes
every other client's enquiries to anyone who can get a session — which, per
the first section, is anyone.

### Sanitise anything from the database that reaches the page as HTML

A migration starts with content that came from WordPress, which feels
trustworthy. **The day you ship an admin, that stops being true** — the
content now comes from whoever holds an account, and "has an account" is
exactly the claim you just stopped trusting.

Two sinks, and the second one is easy to miss:

**Rich text.** A bio or description field rendered with `set:html` needs an
allowlist sanitiser. Apply it at the **data boundary** — a content-collection
schema transform — not at the template, so every present and future consumer
gets the safe string and no new template can reintroduce the hole.

Build the allowlist from the data, then assert it stays a no-op. On the
migration this is drawn from, all 116 entries used `<p>` and `<br>` with no
attributes and no links, so the sanitiser changed **nothing** — 521 of 521
built pages byte-identical. That measurement is what let the change ship
without arguing about it.

`scripts/safe-html.mjs` holds the policy and a self test for both primitives —
copy it into `src/lib/` and run it as-is to check your project's own copy. Then
add a project check that walks the real content through the policy and fails if
it changes anything, and put it in CI next to the URL gate. It is not the
protection; the sanitiser is. It tells you when the protection has started
doing visible work, so nobody discovers the allowlist by having their
formatting silently dropped.

**JSON written into a `<script>` element.** This one is wider and predates any
admin:

```js
<script type="application/ld+json" set:html={JSON.stringify(graph)} />
```

An HTML parser ends a `<script>` at the first `</script>` in its text **no
matter what JSON thinks the quoting is**. A directory entry named
`Acme </script><script>alert(1)</script> CPA` closes the block and opens a real
one. It affects JSON-LD and any client-side filter index you emit the same way.

Escape on the way out — `<`, `>`, `&`, U+2028 and U+2029 as `\uXXXX` escapes.
They are ordinary JSON string escapes, so every parser reads back the original
character and nothing on the page changes.

### Write a diff, never delete-then-insert

A join table save written as "delete all this entry's rows, insert the chosen
ones" has a failure mode that is much worse than it looks. If the insert fails
— a stale checkbox referencing a term someone deleted in another tab is
enough — the delete has already happened. The entry is left in **no taxonomy at
all**, invisible on every archive it used to appear on, while the page says
"Saved."

Add what is new, remove only what was unticked, and check both responses. Then
a failure cannot cost links the editor never touched.

## The publish flow

Cloudflare **Workers has no deploy hook** — that is a Pages feature. So the
Publish button calls an endpoint on the Worker, which dispatches a GitHub
Actions run with a token only it holds. Putting that token in the page hands
anyone who views source the ability to deploy.

**Do not leave it fire-and-forget.** "Rebuild started" was the last thing one
admin ever said, and a build can fail on a perfectly good save: the URL parity
gate is hard, and a failed content pull fails the build by design. Both look
exactly like success from the editor, so the client believes a change is live
until someone happens to look.

Poll a status endpoint and report the real outcome. Two details:

- **Record the newest run id *before* dispatching** and wait for a different
  one. Otherwise the first poll reads the previous completed run and announces
  its result — usually "Published", for a build that has not started.
- A fine-grained token with `Contents: write` can dispatch but **cannot read
  run status**; that needs `Actions: read`. Detect the 403 and report the
  missing permission, rather than reporting a build failure that did not
  happen. Also: **set a calendar reminder for the token's expiry.** The default
  is 30 days, and the Publish button stops working on that date with no notice.

## Admin UX details that matter more than they sound

- **A native `<dialog>` closes on Escape and asks nothing.** Twenty fields of a
  rewritten description go the same way as a stray keystroke. Snapshot the
  fields on open, compare on close, and `preventDefault()` the `cancel` event.
- **Never hide a ticked checkbox** when filtering a long list of terms. Hiding
  a selection is indistinguishable from having removed it — and if the form
  saves a diff, that is precisely the thing it must not imply.
- **Warn at the 1000-row cap** rather than silently editing a subset. PostgREST
  truncates there and returns whichever 1000 rows it liked, in no particular
  order. Pagination can wait; a silent subset cannot.
- **`run_worker_first` is an allowlist, not an addition.** Set it to an array
  and the Worker becomes unreachable for every path *not* listed — the asset
  handler answers instead, and it only speaks GET and HEAD, so a POST endpoint
  returns 405. `/api/*` must stay in it.
- **Nothing that must survive a deploy goes in `vars`.** `wrangler deploy`
  replaces that whole block from the config file; secrets are left alone.

## Before you "fix" a data fault, check whether it is load-bearing

A directory carried eight entries with a city in their meta and no city
taxonomy term, so they were missing from archives that rank. It read as an
obvious content fix, and it was written down as one.

It was not. Those entries were **duplicate imports** of firms that already had
their terms — identical address, phone and description, consecutive post IDs,
timestamps seconds apart. The missing terms were the only thing stopping the
same firm appearing twice on a ranking archive page. "Fixing" it would have
made the page worse.

The real defect was duplicate URLs, whose correct fix needs Search Console to
say which URL holds the impressions. Two general rules fell out of it:

- **A fault that has been there a long time may be doing something.** Work out
  what breaks when you fix it.
- **Verify against the built output, not your own notes.** A decisions doc
  confidently stated the migration had replicated the site's structured data.
  Measuring the built HTML showed the site's whole organisation graph had been
  dropped at cutover — 301 pages' worth — while the document said otherwise.
  Your notes are a hypothesis too.
