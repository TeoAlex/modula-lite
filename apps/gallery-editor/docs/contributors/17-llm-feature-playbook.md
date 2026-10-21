# LLM feature playbook

Single entry for agents adding or changing settings-editor behaviour. Use with [modula-settings-editor skill](../../SKILL.md) decision tree.

## Before you code

1. Read [01-architecture-and-bootstrap.md](./01-architecture-and-bootstrap.md) if unfamiliar with the app.
2. Identify layer: **PHP schema**, **presentation** (`editorFieldUi` / patches), **UI component**, **preview/import**, or **REST**.
3. **Any visual / styling / layout chrome change?** Read [23-style-guide.md](./23-style-guide.md) first — scales, `--mod-se-*` tokens, component contracts, UX rules.
4. Regenerate after PHP document changes: `php scripts/generate-modula-settings-schemas.php`.
5. **Never hand-edit** `generated/*`.

## Decision tree

```text
Does it persist in gallery settings (REST v2 grouped)?
├─ YES → settings-v2-document.php + registry + sanitizer
│         ├─ Layout/order only? → editorFieldUi.js
│         ├─ Runtime options list? → enrichFormFields/patches/
│         ├─ Pro/extension gate? → 07-upsells-and-pro-gating.md
│         ├─ visibleWhen? → field in PHP or form-rules.json → 11
│         └─ Hub navigation? → settings-v2-editor-navigation.php → 11
└─ NO → item-level or workflow
          ├─ Preview item field? → 12-preview-item-modals.md
          ├─ Many items? → 13-bulk-edit-and-gallery-reorder.md
          ├─ Import? → 06 extension OR 16 folder/zip
          ├─ Proofing? → 14-proofing-manager.md
          └─ New REST read? → 15-rest-query-and-cache.md
```

## Recipes

### Add a new persisted boolean setting

1. Add field under appropriate group in `settings-v2-document.php` (type, default).
2. Map flat key in `class-field-registry.php` if legacy key exists.
3. `php scripts/generate-modula-settings-schemas.php` + `npm run build:gallery-editor`.
4. Optional: `editorFieldUi.js` for `sortIndex`.
5. Optional: `form-rules.json` if visibility depends on other fields.
6. Test save in metabox and takeover; verify sanitizer accepts value.

### Add enum select with Pro-only options

1. Define enum + `proEnhancements` in PHP on the field.
2. Add patch (copy `generalGalleryType.js`) → `optionGates` in `logic/enrichFormFields/enrichField.js`.
3. Regenerate + test Lite/Pro matrix ([07](./07-upsells-and-pro-gating.md)).

### Add hub drill section (Layout category)

1. Edit `settings-v2-editor-navigation.php` → `hubSections` entry `type: 'drill'`, `groupedPaths`.
2. Regenerate structure JS.
3. Optional: helper line in `includes/v2/settings/data/settings-v2-editor-sidebar-copy.php` (`hubHelpByDrillLabel` / `hubHelpByGroupedPath`), then regen structure.
4. Test drill Back stack in takeover V2 context header + command palette jump ([11](./11-category-hubs-and-visibility.md)).

### Add takeover auxiliary panel kind

1. PHP: `auxiliaryPanel: { kind: 'yourKind' }` on category.
2. Implement panel component.
3. Route in `TakeoverAuxiliaryPanelHost.jsx` ([04](./04-adding-fields-and-features.md) §G).

### Add preview chrome button

1. `GalleryPreviewCanvasToolbar.jsx` — wire click handler.
2. Use existing context or controller hook from [09](./09-live-preview-and-takeover.md).
3. Item mutations → `galleryUploadApi` + `previewItemsCommit`.

### Add extension import dialog

Follow [06-extension-import-dialogs.md](./06-extension-import-dialogs.md) registry checklist + skill Phase B/C.

### Add field visibility rule

1. Single dependency: `visibleWhen` on field in PHP document.
2. Pattern across paths: new entry in `data/form-rules.json`.
3. Verify `isFieldVisible` and command palette filter ([11](./11-category-hubs-and-visibility.md)).

### Add new control kind

1. `components/field/kinds/` (admin-ui controls) + one row in `FIELD_CONTROL_RENDERERS` (`fieldControlKinds.js`).
2. PHP exporter emits matching `control.kind` or patch sets `control`.
3. `npm run test:field-kinds` ([04](./04-adding-fields-and-features.md) §H).

### Style a new takeover or metabox surface for both appearances

1. Read [23-style-guide.md](./23-style-guide.md) for scales, semantic `--mod-se-*` roles, radius, and component contracts.
2. For controls (button, toggle, range, segmented, text, row): `import { … } from 'admin-ui'` inside `AdminUiScope` — see [`apps/admin-ui/README.md`](../../../admin-ui/README.md). Selects are the panel's menu select (`components/field/SelectMenuControl.jsx`). Do not add new `@wordpress/components` ToggleControl/RangeControl/Button for those roles.
3. Inside `AdminUiScope` use `var(--modula-admin-*)`; use `var(--mod-se-*)` only for what renders outside a scope (canvas, stage, shell chrome) — see [19-appearance-light-dark.md](./19-appearance-light-dark.md) / `editor-shell/styles/_appearance-vars.scss`. There is no blue accent (ink instead, [ADR 0050](../../../../docs/adr/0050-admin-ui-is-the-one-design-system.md)); never use WP admin theme colour.
4. If WP `@wordpress/components` need overrides (legacy), scope dark rules under `[data-appearance='dark']` and add light rules under `[data-appearance='light']`.
5. Portaled UI (modals/palette): modifier class + duplicate token block on the portal root, not descendant selectors from `__app`.
6. Verify in takeover top bar and metabox appearance menus; run `npm run build:gallery-editor`.

## Grep hints

| Looking for      | Pattern                                                               |
| ---------------- | --------------------------------------------------------------------- |
| Field path usage | `rg 'groupedPath.*your.key'` or `rg 'your\\.key' apps/gallery-editor` |
| Layout metadata  | `EDITOR_UI_BY_PATH` in `editorFieldUi.js`                             |
| Visibility       | `form-rules.json`, `isFieldVisible`, `visibleWhen`                    |
| Pro gates        | `proGateLock`, `optionGates`, `editorShowInLite`                      |
| Preview persist  | `previewItemsCommit`, `runPersistTask`                                |
| Query keys       | `getQueryKey`, `invalidateQueries` in `query/` and `hooks/`           |

## PR checklist

- [ ] PHP schema/regenerated artifacts in sync
- [ ] No duplicated product rules only in React
- [ ] Metabox + takeover smoke-tested
- [ ] Category/field visibility correct for relevant gallery types
- [ ] Save/autosave works; undo if settings changed
- [ ] Preview/bootstrap refresh after item-level changes
- [ ] Lite vs Pro behaviour verified if gated
- [ ] Light and dark appearance readable if new chrome/styles added ([19](./19-appearance-light-dark.md)); visual work matches [23](./23-style-guide.md)

## Full doc index

| #   | Doc                                                                        |
| --- | -------------------------------------------------------------------------- |
| 01  | [Architecture and bootstrap](./01-architecture-and-bootstrap.md)           |
| 02  | [Schema and generated artifacts](./02-schema-and-generated-artifacts.md)   |
| 03  | [Form pipeline and rendering](./03-form-pipeline-and-rendering.md)         |
| 04  | [Adding fields and features](./04-adding-fields-and-features.md)           |
| 05  | [Runtime config, gating, shells](./05-runtime-config-gating-and-shells.md) |
| 06  | [Extension import dialogs](./06-extension-import-dialogs.md)               |
| 07  | [Upsells and Pro gating](./07-upsells-and-pro-gating.md)                   |
| 08  | [Form state, save, undo](./08-form-state-save-and-undo.md)                 |
| 09  | [Live preview and takeover](./09-live-preview-and-takeover.md)             |
| 10  | [Lightbox preview panel](./10-lightbox-preview-panel.md)                   |
| 11  | [Category hubs and visibility](./11-category-hubs-and-visibility.md)       |
| 12  | [Preview item modals](./12-preview-item-modals.md)                         |
| 13  | [Bulk edit and gallery reorder](./13-bulk-edit-and-gallery-reorder.md)     |
| 14  | [Proofing manager](./14-proofing-manager.md)                               |
| 15  | [REST, query, and cache](./15-rest-query-and-cache.md)                     |
| 16  | [Folder and ZIP import](./16-folder-and-zip-import.md)                     |
| 17  | This playbook                                                              |
| 18  | [Hover effect builder](./18-hover-effect-builder.md)                       |
| 19  | [Editor appearance](./19-appearance-light-dark.md)                         |
| 20  | [Gallery-shared preview bridge](./20-gallery-shared-preview-bridge.md)     |
| 23  | [Style guide](./23-style-guide.md)                                         |

Cursor skills: [upsell](../../components/upsell/SKILL.md), [hover](../../components/hover-effect-builder/SKILL.md), [extension import](../../components/import-dialog/SKILL.md).

Frontend visitor gallery: [frontend-gallery README](../../../frontend-gallery/docs/contributors/README.md) + [parity matrix](../../../gallery-shared/docs/frontend-settings-parity-matrix.md).
