---
'@scalar/api-reference': patch
---

Move keyboard focus into the API Client when it opens with reduced motion turned on. The remaining motion is so short that a switch of visibility became a transition of its own, so the dialog was still hidden while it looked for something to focus. Every remaining transition now jumps to its end at once and still reports that it ended.
