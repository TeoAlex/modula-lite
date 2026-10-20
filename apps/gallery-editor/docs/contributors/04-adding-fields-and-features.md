# Adding fields and new features

Contributor-oriented guide. Extra tables and examples live in [modula-settings-editor skill](../../SKILL.md).

## A. New field in persisted settings (REST v2)

1. **Define in the v2 document** — `includes/v2/settings/data/settings-v2-document.php` (type, default, enum, `items` if needed).
2. If it is a new **legacy flat** key: add mapping in **`class-field-registry.php`**.
3. **Regenerate** schemas (`php scripts/generate-modula-settings-schemas.php`) and rebuild the editor (`npm run build:gallery-editor`).
4. Review the **sanitizer** / v2 adapter if the type needs new save rules.

Do not hand-edit `apps/gallery-editor/generated/*.js` or `*.json`.

Full PHP checklist (adapter, REST, extensions): [22-php-register-new-setting.md](./22-php-register-new-setting.md). Schema groups reference: [21-php-settings-schema-reference.md](./21-php-settings-schema-reference.md).

## B. Sidebar layout / order only (no PHP type change)

1. Find the field’s **`groupedPath`** in the generated schema after regen (repo search) or from PHP.
2. Open **`apps/gallery-editor/data/editorFieldUi.js`**.
3. Add an entry for that path:
    - **`sortIndex`** — lower = higher in the list;
    - **`row`** + **`slot`** — for two+ fields on one row (composite);
    - on the first slot of a composite: **`compositeHeading`**, **`compositeStackTitle`**, optional **`compositeEqualColumns`** (side-by-side) or **`compositeStackColumns`** (full-width stacked rows);

Composite rendering: **`components/SchemaCompositeRow.jsx`**.

## C. Editor behaviour tied to runtime data (not static copy)

1. Add or extend a file under **`logic/enrichFormFields/patches/`**.
2. Register the patch in **`logic/enrichFormFields/enrichField.js`** (chain call after the others).

Existing examples: slider/download image size option lists, gallery type gates.

## D. Gallery type — Pro / extensions / upsell copy

Policy lives in PHP on `general.type` (`proEnhancements`, `editorGalleryTypeUpsell`). React uses **`logic/proGateLock.js`** and **`FieldControl`** (select branch) + **`EditorUpsellBlurb`**. Do not duplicate rules only in React.

## E. Nested sidebar panel (toggle + drill-in)

1. On the **host** toggle field in PHP: **`editorSidebarNestedPanel`** with `title` + `groupedPaths` (full dotted paths).
2. On fields that appear **only** inside: **`editorSidebarNestedOnly` => true** and each path listed in `groupedPaths`.
3. Do not list the host in its own `groupedPaths`.
4. Regenerate schema; React uses **`TakeoverSidebarStackContext`**, **`SchemaFieldRowToggleWithNestedGrid`** (flat sections), **`SettingsPanel`** toggle/drill rows (hub in takeover), and **`CategoryPanelContent`** for metabox nested bodies.

Styles: `editor-shell/styles/_sidebar.scss`, `styles/takeover/_sidebar-settings-dark.scss`, `styles/metabox/_field-rows.scss`.

## F. Collapsible group (parent + children)

Parent/child mapping comes from the PHP exporter (`collapsible_editor_ui_for_grouped_path` — see `SKILL.md`). After regen, `formSchema.js` inserts hierarchy via **`insertCollapsibleGroups`**. UI: **`SchemaCollapsibleFieldGroup.jsx`**.

## G. Takeover — auxiliary column (large field / hover builder)

| Piece                                              | Role                                                                                                                        |
| -------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| **`editorNavigation.categories[].auxiliaryPanel`** | PHP descriptor, e.g. `{ kind: 'formField', groupedPath: 'layout.gutter' }` or `{ kind: 'hoverEffectBuilder' }`              |
| **`TakeoverAuxiliaryPanelContext`**                | `openFromChrome(descriptor)`, `openFromCategory(name, descriptor)`, `closePanel()`; `openedFrom: 'chrome' \| 'category'`    |
| **`GalleryTakeoverShell`**                         | Syncs category auxiliary from structure; if `openedFrom === 'chrome'`, category switch does not replace chrome-opened panel |
| **`TakeoverAuxiliaryPanelHost`**                   | Routes `kind` → `HoverEffectBuilderAuxiliaryPanel` \| `FormFieldAuxiliaryPanel`                                             |
| **`FormFieldAuxiliaryPanel`**                      | Large select/control via `getEnrichedFieldByGroupedPath`; same visibility gating as sidebar                                 |

For a new **panel kind**: extend **`TakeoverAuxiliaryPanelHost`** + PHP `auxiliaryPanel.kind` without changing shell layout.

**Sort & order** is a **settings-column** takeover (`GalleryReorderSidebarContext`), not aux — see [13-bulk-edit-and-gallery-reorder.md](./13-bulk-edit-and-gallery-reorder.md).

## H. New form control kind

1. Add the renderer in **`components/field/kinds/`**, built from `admin-ui` controls (never `shared-ui`). It receives the field context (`controlId`, `label`, `value`, `onChange`, `disabled`, `help`); give the native control `id={controlId}` so the row label names it.
2. Add one row to **`FIELD_CONTROL_RENDERERS`** in **`fieldControlKinds.js`** (or to `SCHEMA_ROW_RENDERERS` in `schema/schemaRowKinds.jsx` for a kind that draws a whole row).
3. Ensure the PHP exporter can emit a matching `control.kind`, or use `editorControl` + a patch that sets `control`.
4. Run `npm run test:field-kinds`; it fails while a generated kind has no entry.

## I. Command palette (search / jump)

Index: **`utils/buildSettingsCommandPaletteIndex.js`**, filtering aligned with the sidebar: **`utils/settingsCommandPaletteFilter.js`**. Navigation: **`scrollSettingsEditorTargetIntoView.js`**, hub: **`utils/commandPaletteHubNavigation.js`** (if using hub drill).

Open with **Ctrl/Cmd+K** from the shell; UI: **`SettingsCommandPalette.jsx`**.

## J. Takeover — extension import dialog (Instagram, Content Galleries, Video)

- Host: **`ExtensionImportHostProvider`** in **`GalleryTakeoverPreviewChrome`**.
- Registry + lazy load (Phase B): **`extensionImportRegistry.js`** (`load`, `modalProps`), **`TakeoverExtensionImportModals`**.
- Phase C runtime API: **`window.modula.extensionImport.register`** (see skill Phase C spec).

Full guide: [06-extension-import-dialogs.md](./06-extension-import-dialogs.md). Skill: [`../../components/import-dialog/SKILL.md`](../../components/import-dialog/SKILL.md).

## Anti-patterns (when NOT to patch)

| Do this in PHP / `editorFieldUi`                             | Do not do this in React patches                                      |
| ------------------------------------------------------------ | -------------------------------------------------------------------- |
| Static labels, descriptions, enum labels                     | Duplicate copy in `patches/*.js`                                     |
| Pro/extension policy (`proEnhancements`, `editorShowInLite`) | Hard-code gate maps only in `FieldControl`                           |
| Collapsible parent/child map                                 | Hand-build collapsible tree in components                            |
| Image size **names** as schema enum                          | Hard-code size lists (use patch + `getModulaSettingsEditorConfig()`) |

Patches are for **runtime-localized catalogs** and **`proEnhancements` → `optionGates`** only.

## Quick PR checklist

- [ ] Schema regenerated if PHP document/registry/exporter changed.
- [ ] `editorFieldUi` updated if row order or layout changed.
- [ ] New patch only when runtime data is required, not to duplicate strings from PHP.
- [ ] Manual test: metabox and/or takeover, save, category visibility (`visibleWhen`).

Next: [05-runtime-config-gating-and-shells.md](./05-runtime-config-gating-and-shells.md).
