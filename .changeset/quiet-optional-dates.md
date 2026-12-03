---
"@scalar/api-client": patch
---

Stop flagging an empty optional parameter as invalid when its schema has a format (`date`, `date-time`, `time`, `email`, `uri`). A required parameter left empty is still flagged.
