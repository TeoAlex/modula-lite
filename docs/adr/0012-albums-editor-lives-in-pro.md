# Albums editor source lives in Pro

The Albums editor React app is a Pro-only product surface. Source, webpack, enqueue, and album schema codegen live in modula-pro. This repo keeps the shared code (`editor-shell`, `admin-ui`, `gallery-shared`; Shared UI and shared-styles until ADR 0050 retired them); Pro compiles against them at build time via `MODULA_LITE_PATH` or a sibling `modula-lite` clone (CI checks out the paired lite branch). This repo does not ship or rebuild the Albums editor. Album schema artifacts are not generated or committed here. See Pro ADR 0002.

Considered: keep the app in lite and gitignore generated schemas so WordPress.org still served the bundle. Rejected on the 3.0 train — lite CI cannot regenerate those schemas without Pro, a second copy would drift, and Pro and lite ship together (no enqueue shim).
