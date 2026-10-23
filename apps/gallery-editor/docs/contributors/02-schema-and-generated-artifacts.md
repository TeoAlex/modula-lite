# Schema and generated artifacts

The editor **does not** hand-author a giant per-setting React tree. It starts from a **schema exported from PHP**, then applies a **presentation layer** in JavaScript.

## Source of truth (PHP)

| Area                                                                        | File / class (in `modula-lite`)                                                                           |
| --------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| v2 document (types, defaults, `items`, metadata)                            | `includes/v2/settings/data/settings-v2-document.php`                                                      |
| Legacy flat key → grouped path mapping                                      | `includes/v2/settings/class-field-registry.php`                                                           |
| Editor navigation (tab categories, groups, `visibleWhen`, `auxiliaryPanel`) | `includes/v2/settings/data/settings-v2-editor-navigation.php`                                             |
| Takeover sidebar V2 copy (`navHelp`, `panelDescription`, `hubHelp`)         | `includes/v2/settings/data/settings-v2-editor-sidebar-copy.php` (merged at export; inline nav keys win)   |
| Form schema + editor structure export                                       | `includes/v2/settings/class-settings-schema-exporter.php`, `scripts/generate-modula-settings-schemas.php` |

Presentation keys under `settings` in PHP (e.g. `editorLabel`, `editorDescription`, `editorControl`, `proEnhancements`, `editorSidebarNestedPanel`) are **editor-facing**; some are stripped from lean REST JSON but remain on the generated form schema consumed by React.

## Artifacts in `generated/` (gitignored; do not edit manually)

These files are **not in git**. Local `prestart:gallery-editor` / `build:gallery-editor` and the GitHub Actions release (`npm run plugin-zip`) regenerate them with PHP before webpack. Clone + start/build needs PHP. Album schema codegen lives in Pro with the Albums editor (ADR 0012).

| File                                  | Purpose                                                                                                                           |
| ------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `modula-settings-form-schema.js`      | Groups + fields + inferred `control` + i18n strings at codegen (`__(…, 'modula-best-grid-gallery')`)                              |
| `modula-settings-editor-structure.js` | Tab categories + `GROUP_LABELS` from `editorNavigation`, plus merged sidebar V2 copy (`navHelp` / `panelDescription` / `hubHelp`) |
| `modula-settings-schema-v2.json`      | Lean types/structure for REST/tooling                                                                                             |
| `modula-animation-catalog.js`         | Hover primitives, presets and Motion menus from `includes/v2/motion/data/animation-catalog.php` (via `data/animationCatalog.js`)  |

The app typically imports through **`data/formSchema.js`**, which imports **`../generated/modula-settings-form-schema.js`**.

The same codegen also writes **`apps/gallery-shared/motion/modula-motion-runtime.json`**, the catalog's label-free runtime projection (`Animation_Catalog::runtime_data()`: preset ids, recommendations, entrance tracks, speeds) that the visitor gallery and the preview play. It **is committed**, because Pro's albums editor bundles `gallery-shared` without running Lite's codegen; `tests/test-animation-catalog.php` fails when it is out of date.

## Regeneration

After you change the PHP document, registry, or exporter:

```bash
php scripts/generate-modula-settings-schemas.php
```

or `npm run generate:settings-schemas`, then rebuild the editor bundle (`npm run build:gallery-editor`).

**Note:** CI and local builds need **PHP** for this step. Without it, webpack cannot resolve the gitignored `generated/` imports.

## Link to React UI

- **`constants/editorStructure.js`** — thin re-export of generated editor structure (stable imports elsewhere).
- **`constants/sidebarV2Meta.js`** — resolvers for takeover sidebar copy (`getSidebarV2CategoryNavHelp`, `getSidebarV2CategoryPanelDesc`, `getSidebarV2HubRowHelp`, `getSidebarV2DrillDescription`). Edit PHP copy + regen; do not hardcode strings here.
- **`data/formSchema.js`** — loads `raw.groups`, per group: `enrichField` → `sortEnrichedFields` → `bucketFieldsIntoDisplayRows` → optional `insertCollapsibleGroups` → render.

Pipeline detail: [03-form-pipeline-and-rendering.md](./03-form-pipeline-and-rendering.md). Sidebar hubs: [11-category-hubs-and-visibility.md](./11-category-hubs-and-visibility.md) § Sidebar V2 copy.
