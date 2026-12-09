---
'@scalar/components': patch
---

`ScalarDropdown` leaves the focus where a click outside the menu put it. It no longer moves the focus back to its target, which also scrolled the page back to a target that had been scrolled out of view. Escape, Tab and choosing an item still return the focus to the target.
