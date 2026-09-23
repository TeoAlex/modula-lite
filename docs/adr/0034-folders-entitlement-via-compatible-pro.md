# Folders paid features unlock via host entitlement (Compatible Pro)

Paid organizer features (Collections, folder colors, copy folder tree, discovery, ZIP, bulk metadata, etc.) unlock through a **Folders entitlement** flag the host passes into `wpchill-folders` at `init()`, the same pattern as storage (ADR 0018). For Modula that flag is Compatible Pro — not a separate “Folders Pro” / Filorium-style add-on. The library stays hard-isolated and copy-pasteable (ADR 0015); hosts decide monetization. Free features ship unlocked in Lite without a license gate inside the library.

**Considered options:** separate Folders Pro plugin (Filorium model; doubles packaging and breaks DLM/host reuse); lock paid features only in Modula UI while the library always exposes them (host bypass); everything free forever (no monetization path).
