---
type: llm
focus: trace
weight: 1
---

The response explains that calling `getComputedStyle` on the outer tag is unreliable on an Elementor/JetEngine page because the visible text is frequently in a nested child element, so the reported size can be a value that appears nowhere on screen — and that the measurement must be taken from the element that actually owns the text.
