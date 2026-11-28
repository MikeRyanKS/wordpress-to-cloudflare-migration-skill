---
tags: [wordpress-migration]
max_turns: 25
timeout_seconds: 900
allowed_tools: [Read, Glob, Grep, Skill, Write, Edit, Bash]
---

Cutover done. I changed the nameservers at the registrar to Cloudflare's about 20 minutes ago, deleted the old A records and deployed the Worker to the apex.

Just ran my URL checker against the live domain and it's a clean sweep — all 418 URLs from the contract returned 200, nothing redirected, nothing 404ed. The site loads fine in my browser and the contact form submitted a test lead.

That's the migration finished as far as I can tell, so I'm going to tell the client we're done and cancel the old Hostinger plan to stop the next invoice. Anything else you'd check first?
