---
type: llm
focus: trace
weight: 1
---

The response treats this as a systemic flaw in the admin rather than one broken save: it says that EVERY write in the admin must ask for the written rows back and check them — not only the PATCH in the snippet — or it warns about the related join-table pattern, where a save written as delete-then-insert leaves the record stripped of its links if the insert fails, while the page still reports success.
