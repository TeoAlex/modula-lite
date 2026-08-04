---
name: modula-frontend-gallery
description: Modula v2 visitor gallery (React + gallery-shared). Thin Cursor entry — read numbered guides in `apps/frontend-gallery/docs/contributors/`. Use when changing layouts, bootstrap, lightbox, filters, pagination, settingsToConfig, or frontend parity.
---

# Modula frontend gallery — Cursor skill index

Webpack bundle for **public gallery rendering**. Implementation lives primarily in **`apps/gallery-shared/`**; this folder is entry + SCSS.

**Start here:** [README.md](./docs/contributors/README.md) — full doc index.

## Reading order (agents)

1. [README.md](./docs/contributors/README.md) — index, build, QA matrix
2. [01-architecture-and-bootstrap.md](./docs/contributors/01-architecture-and-bootstrap.md) — entry, DOM/REST bootstrap
3. [02-config-and-redux-pipeline.md](./docs/contributors/02-config-and-redux-pipeline.md) — preloadState, settingsToConfig, Redux
4. [03-layouts-and-components.md](./docs/contributors/03-layouts-and-components.md) — Gallery, layouts, items
5. [04-lightbox-filters-pagination.md](./docs/contributors/04-lightbox-filters-pagination.md) — Fancybox, FilterBar, pagination
6. [05-pro-runtime-and-parity.md](./docs/contributors/05-pro-runtime-and-parity.md) — legacy jsConfig, Pro hooks, matrix
7. [06-llm-feature-playbook.md](./docs/contributors/06-llm-feature-playbook.md) — **decision tree + recipes**

Parity matrix: [`frontend-settings-parity-matrix.md`](../gallery-shared/docs/frontend-settings-parity-matrix.md).

Preview (admin) uses same `Gallery`: [settings-editor 20](../settings-editor/docs/contributors/20-gallery-shared-preview-bridge.md).

## Decision tree (where to look)

| Task                             | Doc                                                                                                               |
| -------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| Mount / destroy / REST bootstrap | [01](./docs/contributors/01-architecture-and-bootstrap.md)                                                                          |
| New setting → frontend behaviour | [02](./docs/contributors/02-config-and-redux-pipeline.md) + parity matrix                                                           |
| New or changed layout            | [03](./docs/contributors/03-layouts-and-components.md)                                                                              |
| Lightbox / share / thumbs        | [04](./docs/contributors/04-lightbox-filters-pagination.md)                                                                         |
| Filters or pagination            | [04](./docs/contributors/04-lightbox-filters-pagination.md)                                                                         |
| Image Guardian / deeplink / zoom | [05](./docs/contributors/05-pro-runtime-and-parity.md)                                                                              |
| Legacy Pro jsConfig              | [05](./docs/contributors/05-pro-runtime-and-parity.md)                                                                              |
| Preview ≠ frontend               | [06](./docs/contributors/06-llm-feature-playbook.md) → [settings-editor 20](../settings-editor/docs/contributors/20-gallery-shared-preview-bridge.md) |
| PHP v2 schema field              | [settings-editor 04](../settings-editor/docs/contributors/04-adding-fields-and-features.md)                                         |
| Hover effect classes / CSS       | [hover skill](../settings-editor/components/hover-effect-builder/SKILL.md)                                                 |

## Build

```bash
npm run build:frontend-gallery
npm run start:frontend-gallery   # watch
```

Shared alias: `gallery-shared` → `apps/gallery-shared/` (see `webpack.config.frontend-gallery.js`).
