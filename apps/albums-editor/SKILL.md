---
name: modula-albums-editor-sidebar
description: Modula v2 albums settings editor (takeover shell, milestone 1). Thin Cursor entry — read numbered guides in `apps/albums-editor/docs/contributors/` when present; mirror gallery-editor docs until album docs land.
---

# Modula albums editor — Cursor skill index

App folder: **`apps/albums-editor`**. Public CSS/API handles: `modula-albums-editor__*`, `modulaAlbumsEditor`, `#modula-album-takeover-root`.

React admin UI for **album settings v2**: schema-driven sidebar form bound to grouped REST values, **takeover-only** in milestone 1 (settings shell + placeholder canvas, no live preview).

**Start here:** [README.md](./README.md) — build status and sibling reference to [`apps/gallery-editor`](../gallery-editor/).

## Reading order (agents)

Until album-specific contributor docs exist, use the gallery-editor index as the pattern reference:

1. [gallery-editor README](../gallery-editor/docs/contributors/README.md)
2. [01-architecture-and-bootstrap](../gallery-editor/docs/contributors/01-architecture-and-bootstrap.md) — adapt mount `#modula-album-takeover-root`, config `modulaAlbumsEditor`, REST `modula/v2/album/{id}/settings`
3. [02-schema-and-generated-artifacts](../gallery-editor/docs/contributors/02-schema-and-generated-artifacts.md) — `generated/modula-albums-form-schema.js`, `modula-albums-editor-structure.js`
4. [03-form-pipeline-and-rendering](../gallery-editor/docs/contributors/03-form-pipeline-and-rendering.md)
5. [08-form-state-save-and-undo](../gallery-editor/docs/contributors/08-form-state-save-and-undo.md)
6. [11-category-hubs-and-visibility](../gallery-editor/docs/contributors/11-category-hubs-and-visibility.md)
7. [15-rest-query-and-cache](../gallery-editor/docs/contributors/15-rest-query-and-cache.md)
8. [19-appearance-light-dark](../gallery-editor/docs/contributors/19-appearance-light-dark.md)
9. [23-style-guide](../gallery-editor/docs/contributors/23-style-guide.md)

## Milestone 1 scope

| Included | Deferred |
| -------- | -------- |
| Takeover settings sidebar (nav + panel) | Live album preview |
| PATCH autosave + undo shortcuts | Metabox mode |
| Placeholder canvas column | Bulk edit, hover builder, proofing |
| Basic field kinds (toggle, select, range, color, text/number) | Extension import platform exposes |

## Build

```bash
# After PHP album schema generator exists:
# php scripts/generate-modula-albums-schemas.php
# npm run build:albums-editor
```

**Do not hand-edit** `generated/modula-albums-*.js` once real generation is wired.
