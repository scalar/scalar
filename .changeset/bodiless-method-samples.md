---
'@scalar/blocks': patch
'@scalar/workspace-store': patch
---

Leave the request body and its Content-Type out of code examples for GET, HEAD and OPTIONS operations, so they match the request Try it sends. A GET example no longer throws in fetch or turns into a POST in curl when the operation declares a request body.

Keep the payload of a webhook example for every method, since the API sends it and not the reader's client.
