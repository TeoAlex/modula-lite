# wpchill-folders is a hard-isolated root library

We need FileBird/HappyFiles-class media folders in Modula and later Download Monitor from one codebase. `wpchill-folders/` lives at the Modula Lite repo root as a self-contained library (PHP + React UI on `@wordpress/*` only + CSS): zero Modula imports inside it; hosts only call `init()` and register foldable object types. The copy unit is that directory. Transport is REST (`wpchill-folders/v1`) only — no `admin-ajax`. If Modula and DLM both vendor the library on one site, a class/function singleton loads it once (first wins). Modula-only extras (e.g. create gallery from a media folder) stay outside the library. Ships in Lite; features may split for monetization later.

**Considered options:** soft isolation under `apps/` (extraction never happens); headless data-only library (DLM does not get the product by copy-paste); host-prefixed APIs (breaks singleton and shared Media Library UX).
