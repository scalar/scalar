---
"@scalar/mock-server": minor
---

`createMockServer()` now returns a Hono 5 application. If you mount it into another Hono application, upgrade the host application to Hono 5 as well.

Mock Server continues to require Node.js 22.19.0 or later.
