---
'@scalar/components': patch
---

`ScalarDropdown` exposes `handleTargetClick` and `handleTargetKeydown`, so a dropdown that is only created when its target is first used can handle that first click or key without the event being sent again.

`ScalarDropdown` also leaves the focus where a click outside the menu put it. It no longer moves the focus back to its target, which also scrolled the page back to a target that had been scrolled out of view. Escape, Tab and choosing an item still return the focus to the target.
