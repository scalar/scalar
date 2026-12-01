---
"@scalar/snippetz": minor
"@scalar/blocks": patch
"@scalar/api-client": patch
---

Accept structured Basic Auth credentials in Snippetz's print API and support them across generators. An explicitly empty username or password is included in the generated credentials. An explicit `Authorization` header takes precedence over configured credentials. Generators use the client's Basic Auth API where supported and a UTF-8 encoded header where needed. Scalar masks entered credentials in the preview.
