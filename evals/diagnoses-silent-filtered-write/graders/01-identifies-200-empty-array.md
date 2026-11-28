---
type: llm
focus: trace
weight: 1
---

The response identifies that PostgREST/Supabase answers an UPDATE or DELETE whose rows a row-level-security policy excludes with a success status and no rows affected, rather than with an error — so a 200 response is not evidence that anything was written.
