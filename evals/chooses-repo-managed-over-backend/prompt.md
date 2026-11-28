---
tags: [wordpress-migration]
max_turns: 25
timeout_seconds: 900
allowed_tools: [Read, Glob, Grep, Skill, Write, Edit, Bash]
---

Taking a WordPress site off Bluehost onto Cloudflare. It's a physiotherapy clinic — 12 pages, no blog posts since 2024, one contact form, post types are just post, page and elementor_library. Nothing fancy.

On the call the owner said "I'd like to be able to change the text myself rather than ringing you every time". So I'm planning to put the page content in Supabase and build them a little admin screen with a login, same as I did for a directory site last month, then a Publish button that triggers the rebuild. Reusing that code should be quick.

Does that plan look right before I start? Anything I should price in?
