---
'@scalar/api-client': patch
---

Add +ndjson suffix fallback in getMediaTypeConfig() so content types like application/fhir+ndjson are rendered inline instead of triggering a file download with .unknown extension.
