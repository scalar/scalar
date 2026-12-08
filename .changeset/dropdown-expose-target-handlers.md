---
'@scalar/components': patch
---

`ScalarDropdown` exposes `handleTargetClick` and `handleTargetKeydown`, so a dropdown that is only created when its target is first used can handle that first click or key without the event being sent again.
