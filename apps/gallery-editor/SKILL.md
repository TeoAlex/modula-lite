---
name: modula-settings-editor-sidebar
description: Modula v2 settings editor (metabox + takeover). Thin Cursor entry — read numbered guides in `apps/gallery-editor/docs/contributors/`. Use when adding fields, preview features, imports, gating, or shell behaviour.
---

# Modula settings editor — Cursor skill index

App folder: **`apps/gallery-editor`** (skill name stays `modula-settings-editor-*` for Cursor discovery). Public CSS/API handles (`modula-settings-editor__*`, `modulaSettingsEditor`, `modula-gallery-settings-editor`) are unchanged.

React admin UI for **gallery settings v2**: schema-driven sidebar form bound to grouped REST values, with **metabox** (post edit sidebar) and **takeover** (full-screen + live preview) modes.

**Start here:** [README.md](./docs/contributors/README.md) — full doc index and reading orders.

## Reading order (agents)

1. [README.md](./docs/contributors/README.md) — index, build, extension overlays
2. [01-architecture-and-bootstrap.md](./docs/contributors/01-architecture-and-bootstrap.md) — entry, layers, providers
3. [02-schema-and-generated-artifacts.md](./docs/contributors/02-schema-and-generated-artifacts.md) — PHP → generated files
4. [03-form-pipeline-and-rendering.md](./docs/contributors/03-form-pipeline-and-rendering.md) — enrichField, rows, nested sidebar
5. [04-adding-fields-and-features.md](./docs/contributors/04-adding-fields-and-features.md) — contributor checklist
6. [05-runtime-config-gating-and-shells.md](./docs/contributors/05-runtime-config-gating-and-shells.md) — shells, config
7. [07-upsells-and-pro-gating.md](./docs/contributors/07-upsells-and-pro-gating.md) — Pro / extension / Lite upsells
8. [08-form-state-save-and-undo.md](./docs/contributors/08-form-state-save-and-undo.md) — TanStack Form, PATCH, undo
9. [09-live-preview-and-takeover.md](./docs/contributors/09-live-preview-and-takeover.md) — preview controller, chrome
10. [10-lightbox-preview-panel.md](./docs/contributors/10-lightbox-preview-panel.md) — in-category Fancybox preview
11. [11-category-hubs-and-visibility.md](./docs/contributors/11-category-hubs-and-visibility.md) — hubs, form-rules
12. [12-preview-item-modals.md](./docs/contributors/12-preview-item-modals.md) — metadata, focus, content blocks
13. [13-bulk-edit-and-gallery-reorder.md](./docs/contributors/13-bulk-edit-and-gallery-reorder.md)
14. [14-proofing-takeover.md](./docs/contributors/14-proofing-takeover.md)
15. [15-rest-query-and-cache.md](./docs/contributors/15-rest-query-and-cache.md)
16. [16-folder-and-zip-import.md](./docs/contributors/16-folder-and-zip-import.md)
17. [17-llm-feature-playbook.md](./docs/contributors/17-llm-feature-playbook.md) — **decision tree + recipes**
18. [18-hover-effect-builder.md](./docs/contributors/18-hover-effect-builder.md) — bridge to hover skill
19. [19-appearance-light-dark.md](./docs/contributors/19-appearance-light-dark.md) — editor appearance preference, tokens, localStorage
20. [20-gallery-shared-preview-bridge.md](./docs/contributors/20-gallery-shared-preview-bridge.md) — preview ↔ gallery-shared parity
21. [23-style-guide.md](./docs/contributors/23-style-guide.md) — **design system** (scales, `--mod-se-*`, components, UX rules)

PHP backend: [21-php-settings-schema-reference.md](./docs/contributors/21-php-settings-schema-reference.md), [22-php-register-new-setting.md](./docs/contributors/22-php-register-new-setting.md).

Extension imports: [06-extension-import-dialogs.md](./docs/contributors/06-extension-import-dialogs.md).

## Decision tree (where to look)

| Task                                                         | Doc                                                                                                                                                                                    |
| ------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| New persisted setting / enum / default                       | [04](./docs/contributors/04-adding-fields-and-features.md) → [22](./docs/contributors/22-php-register-new-setting.md) → [02](./docs/contributors/02-schema-and-generated-artifacts.md) |
| Sidebar order, composite row, no PHP change                  | [04](./docs/contributors/04-adding-fields-and-features.md) → `data/editorFieldUi.js`                                                                                                   |
| Dynamic select options (image sizes, etc.)                   | [03](./docs/contributors/03-form-pipeline-and-rendering.md) → `logic/enrichFormFields/patches/`                                                                                        |
| Pro / extension gate or upsell blurb                         | [07](./docs/contributors/07-upsells-and-pro-gating.md)                                                                                                                                 |
| Nested toggle drill-in sidebar                               | [03](./docs/contributors/03-form-pipeline-and-rendering.md) § nested sidebar                                                                                                           |
| Takeover middle column (reorder, hover builder)              | [04](./docs/contributors/04-adding-fields-and-features.md) § auxiliary panel                                                                                                           |
| Category hub / drill / submenu                               | [11](./docs/contributors/11-category-hubs-and-visibility.md) — takeover uses `components/sidebar/*V2`                                                                                  |
| Takeover sidebar copy (navHelp / panelDescription / hubHelp) | PHP `settings-v2-editor-sidebar-copy.php` → structure JS; resolvers in `sidebarV2Meta.js` → [11](./docs/contributors/11-category-hubs-and-visibility.md) § Sidebar V2 copy             |
| Field or category `visibleWhen`                              | [11](./docs/contributors/11-category-hubs-and-visibility.md) → `form-rules.json`                                                                                                       |
| Save, autosave, validation, undo                             | [08](./docs/contributors/08-form-state-save-and-undo.md)                                                                                                                               |
| Preview toolbar, upload, Redux store                         | [09](./docs/contributors/09-live-preview-and-takeover.md) — eager CSS: `preview-critical`, `upload-surface`                                                                            |
| New modal or lazy panel SCSS                                 | Lazy `import` in the same JSX as the lazy component; [01](./docs/contributors/01-architecture-and-bootstrap.md) § CSS guardrail                                                        |
| Lightbox category preview                                    | [10](./docs/contributors/10-lightbox-preview-panel.md)                                                                                                                                 |
| Item metadata / focus / content block modal                  | [12](./docs/contributors/12-preview-item-modals.md)                                                                                                                                    |
| Bulk edit or gallery reorder                                 | [13](./docs/contributors/13-bulk-edit-and-gallery-reorder.md)                                                                                                                          |
| Proofing takeover UI                                         | [14](./docs/contributors/14-proofing-takeover.md)                                                                                                                                      |
| REST route or cache invalidation                             | [15](./docs/contributors/15-rest-query-and-cache.md)                                                                                                                                   |
| Folder / ZIP import (non-extension)                          | [16](./docs/contributors/16-folder-and-zip-import.md)                                                                                                                                  |
| Instagram / Content Galleries / Video import                 | [06](./docs/contributors/06-extension-import-dialogs.md)                                                                                                                               |
| Hover effect builder                                         | [18](./docs/contributors/18-hover-effect-builder.md) + [hover skill](./components/hover-effect-builder/SKILL.md)                                                                       |
| Editor appearance (light / dark / system)                    | [19](./docs/contributors/19-appearance-light-dark.md)                                                                                                                                  |
| Preview ↔ gallery-shared parity                             | [20](./docs/contributors/20-gallery-shared-preview-bridge.md) → [frontend-gallery](../frontend-gallery/docs/contributors/README.md)                                                    |
| UI / styling / redesign tokens / visual polish               | [23](./docs/contributors/23-style-guide.md) — **read before any visual change**                                                                                                        |
| Shared UI primitives (Button, Switch, Slider, …)             | [`apps/shared-ui`](../shared-ui/README.md) — `import { Button } from 'shared-ui'`                                                                                                      |

## Deep-dive Cursor skills (do not duplicate here)

| Skill                                                                  | When                                                                   |
| ---------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| [modula-settings-editor-upsell](./components/upsell/SKILL.md)          | Toggle + upsell grid, `editorLightboxLiteUpsell`, per-field checklists |
| [modula-hover-effects](./components/hover-effect-builder/SKILL.md)     | Presets, slot motion, frontend CSS                                     |
| [modula-extension-import-dialogs](./components/import-dialog/SKILL.md) | Phase B/C import registry                                              |

## Build

```bash
php scripts/generate-modula-settings-schemas.php   # after PHP document changes
npm run build:gallery-editor                      # includes schema gen when configured
```

**Do not hand-edit** `generated/modula-settings-*.js` or `modula-settings-schema-v2.json` (gitignored; regenerated by `generate:settings-schemas`).
