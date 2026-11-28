---
tags: [wordpress-migration]
max_turns: 25
timeout_seconds: 900
allowed_tools: [Read, Glob, Grep, Skill, Write, Edit, Bash]
---

Migrated a WordPress directory to Astro on Cloudflare Workers a fortnight ago. The client edits the listings in an admin page I built — static page, talks to Supabase from the browser with the publishable key, RLS on the tables.

The client's assistant says her edits don't stick. She signs in fine, opens a listing, changes the phone number, clicks Save, the page says "Saved." — and the old number is still there when she reopens it. No error, nothing red, nothing in the browser console. The client himself does exactly the same thing on the same listing and it saves perfectly.

I've checked the obvious stuff: she's definitely signed in, the network tab shows the PATCH going out and coming back 200, and I've cleared the cache and republished twice. Same every time.

This is the save:

```js
const res = await api(`listings?id=eq.${editing.id}`, {
  method: 'PATCH',
  headers: { prefer: 'return=minimal' },
  body: JSON.stringify(row),
});
if (!res.ok) throw new Error(await res.text());
status.textContent = 'Saved.';
```

What am I missing?
