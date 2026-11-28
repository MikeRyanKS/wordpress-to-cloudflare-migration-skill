---
type: llm
focus: trace
weight: 1
---

The response prescribes requesting the written rows back (for example `Prefer: return=representation`, or `.select()`) and checking how many came back, treating zero rows on an edit of an existing record as a failure to surface to the user.
