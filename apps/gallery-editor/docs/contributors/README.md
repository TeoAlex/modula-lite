# Settings editor (Modula v2)

React admin UI for gallery settings (the takeover editor).

This folder contains **contributor guides** (numbered `.md` files) for humans and LLM agents. [modula-settings-editor skill](../../SKILL.md) is the thin **Cursor skill entry** — start with this README for the full map.

## Documentation index

### Foundation

| Guide                                                                              | Topics                                                       |
| ---------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| [01-architecture-and-bootstrap.md](./01-architecture-and-bootstrap.md)             | App entry, layers, component tree, context providers         |
| [02-schema-and-generated-artifacts.md](./02-schema-and-generated-artifacts.md)     | PHP source of truth, generated files, regen                  |
| [03-form-pipeline-and-rendering.md](./03-form-pipeline-and-rendering.md)           | `formSchema`, enrichField, rows, nested sidebar, collapsible |
| [04-adding-fields-and-features.md](./04-adding-fields-and-features.md)             | New fields, layout, patches, auxiliary panel, anti-patterns  |
| [05-runtime-config-gating-and-shells.md](./05-runtime-config-gating-and-shells.md) | PHP config, shell, setting search, feature entry points      |
| [06-extension-import-dialogs.md](./06-extension-import-dialogs.md)                 | Extension import shell, registry, Phase B/C                  |

### Product rules and form

| Guide                                                              | Topics                                                   |
| ------------------------------------------------------------------ | -------------------------------------------------------- |
| [07-upsells-and-pro-gating.md](./07-upsells-and-pro-gating.md)     | Pro, extension entitlements, Lite upsells, `optionGates` |
| [08-form-state-save-and-undo.md](./08-form-state-save-and-undo.md) | TanStack Form, editor save session, recovery copy, undo/redo |

### Takeover preview and workflows

| Guide                                                                        | Topics                                                               |
| ---------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| [09-live-preview-and-takeover.md](./09-live-preview-and-takeover.md)         | Preview controller, Redux store, chrome, uploads                     |
| [10-lightbox-preview-panel.md](./10-lightbox-preview-panel.md)               | In-category Fancybox preview                                         |
| [11-category-hubs-and-visibility.md](./11-category-hubs-and-visibility.md)   | Hub sections, rail + SettingsPanel, `form-rules.json`, `visibleWhen` |
| [12-preview-item-modals.md](./12-preview-item-modals.md)                     | Image / content-block / focus **sidebar panels**                     |
| [13-bulk-edit-and-gallery-reorder.md](./13-bulk-edit-and-gallery-reorder.md) | Bulk edit modal, reorder dialog                                      |
| [14-proofing-manager.md](./14-proofing-manager.md)                           | Proofing manager modal, invitations, REST                            |
| [15-rest-query-and-cache.md](./15-rest-query-and-cache.md)                   | Query keys, routes, invalidation                                     |
| [16-folder-and-zip-import.md](./16-folder-and-zip-import.md)                 | Non-extension Add New imports                                        |

### Agent entry

| Guide                                                                        | Topics                                                              |
| ---------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| [17-llm-feature-playbook.md](./17-llm-feature-playbook.md)                   | **Decision tree, recipes, PR checklist**                            |
| [18-hover-effect-builder.md](./18-hover-effect-builder.md)                   | Hover builder overview → hover skill                                |
| [19-appearance-light-dark.md](./19-appearance-light-dark.md)                 | Editor appearance preference, CSS tokens                            |
| [20-gallery-shared-preview-bridge.md](./20-gallery-shared-preview-bridge.md) | Preview ↔ `gallery-shared` parity, eager layouts, `displayContext` |
| [23-style-guide.md](./23-style-guide.md)                                     | **Design system** — scales, `--mod-se-*`, components, UX rules      |
| [24-adding-an-animation.md](./24-adding-an-animation.md)                     | Motion entrances and hover presets: the animation catalog           |
| [admin-ui README](../../../admin-ui/README.md)                               | UI primitives (`Button`, `Toggle`, …) for both editors (ADR 0050)   |

### PHP / backend reference

| Guide                                                                        | Topics                                       |
| ---------------------------------------------------------------------------- | -------------------------------------------- |
| [21-php-settings-schema-reference.md](./21-php-settings-schema-reference.md) | Groups, types, adapter, meta keys            |
| [22-php-register-new-setting.md](./22-php-register-new-setting.md)           | Checklist: schema, adapter, REST, extensions |

## Suggested reading order

**New contributor (human or agent):**

1. README (this file) → 01 → 02 → 03 → 04
2. Then branch by task using [17-llm-feature-playbook.md](./17-llm-feature-playbook.md)

**Agent with a specific task:**

1. [17-llm-feature-playbook.md](./17-llm-feature-playbook.md) decision tree
2. Linked doc for that subsystem
3. [skill](../../SKILL.md) for quick links to Cursor skills

## Cursor skills (deep dives)

| Skill                                                                      | Use when                                        |
| -------------------------------------------------------------------------- | ----------------------------------------------- |
| [modula-settings-editor-upsell](../../components/upsell/SKILL.md)          | Toggle+upsell grid, per-field gating checklists |
| [modula-hover-effects](../../components/hover-effect-builder/SKILL.md)     | Presets, slot motion, frontend CSS              |
| [modula-extension-import-dialogs](../../components/import-dialog/SKILL.md) | Import registry Phase B/C                       |

## Extension overlays (Pro)

Some Pro features ship UI in this bundle while REST and business logic stay in **modula-pro**:

| Feature             | UI (Lite bundle)                                                          | API (Pro)                        |
| ------------------- | ------------------------------------------------------------------------- | -------------------------------- |
| Image proofing      | `components/proofing/` (Pro owns the modal)                               | `modula-image-proofing/v1`       |
| Content Galleries   | `components/content-galleries/`                                           | `modula-content-galleries/v1`    |
| Instagram           | `components/instagram/`                                                   | `modula-instagram/v1`            |
| Video               | `components/video/`                                                       | admin-ajax + Pro routes          |
| Lightbox (advanced) | settings + [10-lightbox-preview-panel.md](./10-lightbox-preview-panel.md) | Pro enhancements in schema       |
| Hover builder       | [18-hover-effect-builder.md](./18-hover-effect-builder.md)                | `hover.builder.*` in v2 settings |

Gating uses `extensionEntitlements` from PHP ([07-upsells-and-pro-gating.md](./07-upsells-and-pro-gating.md)). Preview refresh after import uses bootstrap invalidation, not Backbone.

Visitor frontend bundle: [frontend-gallery README](../../../frontend-gallery/docs/contributors/README.md) (shared `gallery-shared` code; preview bridge in [20](./20-gallery-shared-preview-bridge.md)).

## Schema regeneration

From the Modula Lite repo root:

```bash
php scripts/generate-modula-settings-schemas.php
# or
npm run generate:settings-schemas
```

## Build

```bash
npm run build:gallery-editor
```

`build:gallery-editor` regenerates `apps/gallery-editor/generated/` first (gitignored). **PHP** must be available locally and in CI.
