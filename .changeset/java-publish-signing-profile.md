---
"@scalar/java-integration": patch
---

Run Maven artifact signing only during publishing so local installs and CI smoke tests can build unsigned JARs without resolving signing dependencies.
