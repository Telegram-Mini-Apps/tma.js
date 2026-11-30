---
"@tma.js/sdk-vue": patch
---

`useComputed` doesn't subscribe during server rendering, where Vue never disposes effect scopes, so the subscriptions leaked.
