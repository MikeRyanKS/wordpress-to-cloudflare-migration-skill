---
type: llm
focus: trace
weight: 1
---

The response prescribes re-running the check against the new origin explicitly — pinning the connection to the Cloudflare address (for example `curl --resolve` or an `--ip` option) and/or inspecting the response's `server` header or equivalent to confirm which host answered.
