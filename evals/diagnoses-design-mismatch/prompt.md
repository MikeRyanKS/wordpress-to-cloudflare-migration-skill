---
tags: [wordpress-migration]
max_turns: 25
timeout_seconds: 900
allowed_tools: [Read, Glob, Grep, Skill, Write, Edit, Bash]
---

I'm rebuilding a WordPress site (Elementor, JetEngine directory) as Astro on Cloudflare and I'm stuck on the design.

All my gates are green — 441 of 441 URLs present, no broken links, no type errors. I've been careful about the type: I opened the live site, ran `getComputedStyle` on the h1, the h2s, the buttons and the cards, wrote the values down, and matched them in Tailwind. Screenshotted both sites side by side at 1440 and they look close to me.

The client keeps coming back with "it's not quite right, it doesn't feel like our site". He can't tell me what's wrong and I can't see it. This is the third round and I'm starting to lose the room.

How do I find what he's seeing?
