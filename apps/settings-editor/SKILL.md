---
name: modula-settings-editor-sidebar
description: How the Modula v2 settings editor (takeover / metabox sidebar) maps REST form schema to UI — including gallery-type Pro/extension gating, entitlements from PHP, option hints, and contextual upsell copy — and how to add or change fields without fighting the architecture.
---

# Modula settings editor — sidebar & form layout

## Canonical schema (PHP) → generated artifacts

**Do not hand-edit** `apps/settings-editor/generated/modula-settings-schema-v2.json` or `modula-settings-form-schema.js`. They are **build outputs** (live next to the React app, not under `docs/`).

**Source of truth for v2 types, defaults, enums, `items`, and document metadata:**

- `includes/v2/settings/data/settings-v2-document.php` — loaded by `Modula\V2\Settings\Settings_Schema_Document`; runtime `Registry::get_schema()` uses this tree (plus `modula_v2_settings_schema`).

**Editor navigation (top-level v2 document, not under `settings`):**

- **`editorNavigation`** — `require` of `includes/v2/settings/data/settings-v2-editor-navigation.php`: **`categories`** (tab `name`, `title`, `description`, `groups[]`, optional **`visibleWhen`** same shape as form-rules) and **`groupLabels`** (group id → English string). Omitted from **`modula-settings-schema-v2.json`**; emitted only as **`modula-settings-editor-structure.js`**.

**Presentation keys under `settings` in PHP (stripped from lean JSON, kept for form export):**

- `editorLabel` — row label in the sidebar when set on a field definition.
- `editorDescription` — short help surfaced in the editor (tooltip / row).
- `enumOptionLabels` — human labels for `enum` select options.
- `description` — help text surfaced on the schema / field row (user-facing copy belongs here when it does not need client-side `__()`).
- `editorControl` — merged into exported `control` (e.g. `allowsCustomImageSize`, `hideRowLabel`, special `kind` overrides). See `Settings_Schema_Exporter::apply_editor_control()`.
- **`proEnhancements`** (gallery `general.type` only) — product policy: which enum values need **Pro** vs **named extensions**. **Editor only**; not in lean REST JSON. See **Gallery type: Pro, extensions, upsells** below.
- **`editorGalleryTypeUpsell`** (gallery `general.type` only) — two strings: **`needsProMessage`** (Lite) and **`needsPlanUpgradeMessage`** (Pro but plan missing add-ons). Wrapped in `__()` at form-schema export. **Editor only**; stripped with other presentation keys.

`Settings_Schema_Document::strip_editor_presentation_keys_from_settings()` removes the above (plus `proEnhancements`, `editorGalleryTypeUpsell`) from the tree used for lean types / REST.

**Source of truth for flat (legacy) → grouped path:**

- `includes/v2/settings/class-field-registry.php` — `Adapter` and `Settings_Schema_Exporter` use the same mapping.

**Generated artifacts** (`apps/settings-editor/generated/`, commit if your branch keeps them — else rely on `npm run build:settings-editor` to run PHP first):

- `modula-settings-schema-v2.json` — export of the v2 document **without** `editorNavigation`, and **without** editor presentation keys under `settings` (`editorLabel`, `enumOptionLabels`, `editorDescription`, `proEnhancements`, `editorGalleryTypeUpsell`, etc.) — lean REST/types.
- `modula-settings-form-schema.js` — groups + fields + inferred `control` from `Field_Registry` + v2 `settings` subtree **before** stripping; includes `editorLabel`, merged `editorControl`, and **form-only** `editorUi` (e.g. collapsible metadata). User-facing strings are wrapped with `__( …, 'modula-best-grid-gallery' )` from `@wordpress/i18n` at codegen time so `wp_set_script_translations` can supply locale JSON. Imported by `data/formSchema.js`.
- `modula-settings-editor-structure.js` — **tab categories** (`SETTINGS_EDITOR_CATEGORIES`) and **per-group labels** (`GROUP_LABELS`) from v2 **`editorNavigation`** (`settings-v2-editor-navigation.php`). Same i18n pattern. Imported by **`constants/editorStructure.js`** (thin re-export so existing imports stay stable). Optional per-category **`auxiliaryPanel`** (e.g. `{ kind: 'formField', groupedPath: 'hover.effect' }`) is emitted here for the takeover middle column.

**Regenerate** (repo root):

```bash
php scripts/generate-modula-settings-schemas.php
# or
npm run generate:settings-schemas
```

`npm run build:settings-editor` runs schema generation first. **CI and local builds need PHP** for that step.

## Takeover auxiliary panel (middle column)

Full-screen takeover can show a **third column** between the settings sidebar and the live preview: reorder list, or a schema-driven field picker.

| Piece | Role |
|--------|------|
| **`editorNavigation.categories[].auxiliaryPanel`** | Optional descriptor in **`includes/v2/settings/data/settings-v2-document.php`**. Keep **`settings-v2-editor-navigation.php`** aligned if you edit that file separately. Example: `{ kind: 'formField', groupedPath: 'hover.effect' }`. |
| **`TakeoverAuxiliaryPanelContext`** | `openFromChrome({ kind: 'galleryReorder' })` from preview toolbar; `openFromCategory(name, descriptor)` when syncing from nav; `closePanel()`. State includes `openedFrom: 'chrome' \| 'category'`. |
| **`GalleryTakeoverShell`** | When `sidebarMode === 'settings'`, syncs category auxiliary from **`SETTINGS_EDITOR_CATEGORIES`**. If **`openedFrom === 'chrome'`**, **do not** replace with a category panel when the user switches settings sections (reorder stays open). |
| **`TakeoverAuxiliaryPanelHost`** | Routes `descriptor.kind` → **`GalleryReorderPanel`** \| **`FormFieldAuxiliaryPanel`**. |
| **`FormFieldAuxiliaryPanel`** | Looks up **`getEnrichedFieldByGroupedPath`** in **`data/formSchema.js`**; branches on **`control.kind`** (`select` with options, `hoverEffect` via **`utils/buildHoverEffectOptions.js`**). Matches sidebar gating (**`isFieldVisible`**, Lite / upsell omission). |
| **Styles** | **`styles/takeover/_preview.scss`** — `.modula-gallery-takeover__aux-form-field*`. |

New panel kinds: extend **`TakeoverAuxiliaryPanelHost`** (and PHP discriminator) without changing shell layout.

Exporter: optional future **`auxiliaryPanel.title` / `description`** can use **`Settings_Schema_Exporter::form_schema_path_is_translatable()`** patterns for **`SETTINGS_EDITOR_CATEGORIES.*.auxiliaryPanel.(title|description)`**.

After large edits to `settings-v2-document.php`, normalize WPCS (tabs / `array(`) with:

```bash
php scripts/format-settings-v2-document.php
```

**Optional:** `modula-last-save-payload.json` in the plugin root (if present) only enriches export with `sampleValue` and `flatKeysInSampleNotInAdapter`; it is **not** required for generation.

The legacy Node script `scripts/generate-modula-settings-form-schema.mjs` is **deprecated** (kept only for emergencies/diffing).

## Runtime PHP → React (`modulaSettingsEditor`)

Read bootstrap in JS with **`getModulaSettingsEditorConfig()`** (`config/modulaSettingsEditorConfig.js`) or **`useModulaSettingsEditorConfig()`** in React components — avoids scattered `window.modulaSettingsEditor` access.

`includes/v2/admin/class-settings-editor-metabox.php` localizes:

- **`isPro`** — `defined( 'MODULA_PRO_VERSION' )` (boolean).
- **`activeExtensionSlugs`** — from `Extensions::get_active_extensions()` (Pro) or `Modula_Extensions_Base::get_active_extensions()` (Lite). Filter: `modula_settings_editor_active_extensions`.
- **`extensionEntitlements`** — map `slug => { available, enabled }` from **`get_extensions()`** (same class family as above), skipping dividers. Drives “upgrade subscription” vs “enable extension” in the UI. Filter: `modula_settings_editor_extension_entitlements`.
- **`upgradeUrl`** — pricing / upgrade link (constant or fallback URL).
- **`formUi.groupLabels`** — translated group titles (`Settings_Editor_Presenter` + `modula_settings_editor_form_ui`).
- **`groupUpsells`** — reserved group-level payloads (`modula_settings_editor_upsells` before translation); section notices are not rendered in the React editor.
- **`showRestDebug`** — when true, the **metabox** editor (not takeover) shows the collapsible **“Raw REST payload (debug)”** block after a successful GET. Default: `WP_DEBUG` and `current_user_can( 'manage_options' )`. Filter: `modula_settings_editor_show_rest_debug`.

**Modula Pro** clears Lite upsells via `add_filter( 'modula_settings_editor_upsells', '__return_empty_array' )` so copy/URLs stay Lite-only.

## Command palette (search / jump)

- **UI:** `components/SettingsCommandPalette.jsx` — portal overlay (command-palette layout, not WP `Modal`) + filterable list; **Ctrl/Cmd+K** opens from shell; **Ctrl/Cmd+K** again closes (ref synced so it does not immediately reopen).
- **Index:** `utils/buildSettingsCommandPaletteIndex.js` (categories, groups, fields from `SETTINGS_EDITOR_CATEGORIES` + enriched schema); **visibility** matches the sidebar via `utils/settingsCommandPaletteFilter.js` (`isCategoryVisible`, `isFieldVisible`, advanced toggle).
- **Navigate:** Takeover — `GalleryTakeoverShell` sets category + `scrollSettingsEditorTargetIntoView` (`utils/scrollSettingsEditorTargetIntoView.js`). Metabox — `TabPanel` remount via `tabPanelNonce` + `initialTabName` in `SettingsEditorShell.jsx`.

## Gallery type: Pro, extensions, upsells

**Canonical definition** — `includes/v2/settings/data/settings-v2-document.php` → `settings.general.type`:

- **`proEnhancements.base`** — gallery type enum values that require a **Pro license** (`requiresPro` gate).
- **`proEnhancements.extensionBased`** — map **extension slug** (e.g. `modula-slider`) → list of **gallery type** enum values that require that extension (`requiresExtension` gate).

**Enrichment** — `logic/enrichFormFields/patches/generalGalleryType.js` reads `field.schema.proEnhancements` and sets **`control.optionGates`**: per-option `{ kind: 'requiresPro' }` or `{ kind: 'requiresExtension', extensionSlug }`.

**Lock resolution** — `logic/proGateLock.js`:

- **`resolveProGateLock(gate, editor)`** — pass **`editor`** from `getModulaSettingsEditorConfig()` / hook (`isPro`, **`extensionEntitlements`**). Reasons: `needs_pro`, `needs_plan_upgrade` (not on plan / no entitlement row), `needs_enable` (on plan but toggled off).
- **`gateLockHint(reason)`** — short suffix for select labels (e.g. “Upgrade subscription”, “Enable extension”).
- **`hasExtensionPlanUpgradeBarrier(editor, optionGates)`** — true if any extension gate resolves to **`needs_plan_upgrade`** (used for upsell blurb, not for “enable extension” only).

**Select UI** — `components/field/FieldControl.js` (select branch): disabled options + label suffix from `resolveProGateLock` / `gateLockHint`.

**Upsell blurb** — `components/EditorUpsellBlurb.js`, rendered from **`components/SchemaFieldRow.js`** for any field whose schema includes an upsell object:

- **`editorGalleryTypeUpsell`** — `needsProMessage` (Lite), `needsPlanUpgradeMessage` (Pro + `hasExtensionPlanUpgradeBarrier`), primary CTA **View plans**.
- **`editorLightboxLiteUpsell`** — Lite only: `needsProMessage`, optional `compareUrl` + `freeVsPremiumLabel`, primary `getPremiumLabel` (or fallback string).
- **Toggle + Lite upsell (takeover)** — If `control.kind === 'toggle'` and the field carries `editorLightboxLiteUpsell`, **`SchemaFieldRow`** uses a **two-row grid** (switch with label on row 1; blurb + errors full width on row 2) so the upsell does not overlap the label. Details: `.cursor/skills/modula-settings-editor-upsell/SKILL.md` (section *Toggle fields + Lite upsell*).

**Codegen i18n** — `Settings_Schema_Exporter::form_schema_path_is_translatable()` includes the string paths for each `editor*Upsell` object so `modula-settings-form-schema.js` wraps them in `__()`.

**Changing policy or copy** — Edit `proEnhancements` / `editorGalleryTypeUpsell` in **`settings-v2-document.php`**, regenerate schemas, rebuild the editor bundle. Do not duplicate gating rules only in React.

## Why it still feels “schema + patches”

The editor does **not** hand-author a React form tree. It loads the **generated** form schema (`generated/modula-settings-form-schema.js`) bundled via `data/formSchema.js`. Editor-only concerns (order, grouped rows, extra UI flags) are layered on top:

1. **`data/editorFieldUi.js` (`EDITOR_UI_BY_PATH`)** — Per-field `groupedPath` keys: `sortIndex`, shared `row` id (composite rows), `slot`, `compositeHeading`, `compositeStackTitle`, `compositeEqualColumns`, `compactStack`, etc. **Does not change saved values.**
2. **`logic/enrichFormFields/enrichField.js`** — Builds `editorUi` as: **`...(field.editorUi || {})`** from JSON (collapsible, future export-time flags) **then** `EDITOR_UI_BY_PATH`, then `_orig` index. Then runs **`patches/*.js`** (gallery layout, slider/download image size option lists, etc.). **Still does not change REST shape** — only `control` / display.
3. **`data/formSchema.js`** — Loads raw groups, runs `enrichField` + `sortEnrichedFields`, then `bucketFieldsIntoDisplayRows` / `getDisplayBucketsForFields` for rendering.
4. **Components** — `SettingsGroupCard` reads **`formUi.groupLabels`** from **`useModulaSettingsEditorConfig()`** when present, then falls back to **`GROUP_LABELS`** (re-exported from **`constants/editorStructure.js`**, generated from PHP). → `SchemaFieldRow` / `SchemaCompositeRow` → `FieldControl`.

So: **schema = source of truth for structure and binding**; **PHP document + presenter + `Settings_Schema_Exporter` + `editorFieldUi` + enrich patches = presentation layer**.

## Changing order or grouping fields in a group

1. Open **`apps/settings-editor/data/editorFieldUi.js`**.
2. Add or adjust the entry for **`'<group>.<groupedKey>'`** (matches `groupedPath` in the form schema).
3. **`sortIndex`** — Lower sorts first. Fields without an entry use `10000 +` original schema index (see `sortEnrichedFields` in `logic/enrichFormFields/sortAndBucket.js`).
4. **Composite row (two+ fields on one row, optional stack heading)**  
   - Same **`row`** string for each field in the row.  
   - **`slot`** 0, 1, 2… for left-to-right order.  
   - On the **first** cell (slot 0): **`compositeHeading: true`** and **`compositeStackTitle: __('…', 'modula-best-grid-gallery')`** when you want a title above the row (e.g. “Gutter”, “Max images count”).  
   - **`compositeEqualColumns: true`** — Equal-width columns for two-field rows (optional).  
   - Renderer: **`components/SchemaCompositeRow.js`** (heading comes from `compositeStackTitle`, with a legacy fallback if missing).

## Labels, descriptions, and toggles

- **Group titles** — Source: v2 document **`editorNavigation.groupLabels`** in `includes/v2/settings/data/settings-v2-editor-navigation.php`. `Settings_Editor_Presenter::get_group_labels_for_export()` reads that tree; codegen emits **`generated/modula-settings-editor-structure.js`**; `constants/editorStructure.js` re-exports for the bundle. Translated `formUi.groupLabels` at runtime overrides display.
- **`editorLabel` / user-facing `description`** — Prefer **`settings-v2-document.php`** on the field definition so the exported form schema carries copy; the PHP exporter wraps visible strings in `__()` in the generated `.js` module. Regenerate after PHP edits (`php scripts/generate-modula-settings-schemas.php`).
- **Strings that must stay translated via WordPress i18n at runtime** — keep `__()` in React (e.g. composite stack titles in `editorFieldUi.js`) or in PHP presenter output, not duplicated in patches for the same field.
- **`editorControl`** — Use in PHP for flags like **`allowsCustomImageSize`** (slider vs download image size); patches read `field.control` and attach **dynamic** `options` / `optionLabels` from **`getModulaSettingsEditorConfig()`** (e.g. `gridImageSizes`, `sliderImageSizes`).
- **Do not** edit `generated/modula-settings-form-schema.js` by hand; regenerate with PHP.

## Special control kinds

Some controls are implemented in **`components/field/FieldControl.js`** (`dimensions`, tuple breakpoints, etc.). **General width/height** uses a single field whose control is `dimensions` (one object) — that is different from **two separate schema integers** side by side, which use **composite rows** + `editorLabel` “Desktop” / “Mobile”.

## Collapsible groups (lightbox toolbar)

**`Settings_Schema_Exporter::collapsible_editor_ui_for_grouped_path()`** (called from **`build_form_schema`**) attaches **`collapsibleChildKeys`** (parent) and **`collapsibleChildOf`** (children) on **`editorUi`**. Those keys are present on the **generated form schema** and preserved because **`enrichField`** merges `field.editorUi` first.

**`data/formSchema.js`** runs **`insertCollapsibleGroups`** to wrap those rows for **`SchemaCollapsibleFieldGroup`**.

To change the parent/child map (e.g. new toolbar children), edit the static map inside **`class-settings-schema-exporter.php`** (keep in sync with REST `groupedPath` values), then regen JSON.

## Checklist when adding a sidebar tweak

1. Find the field’s **`groupedPath`** in `generated/modula-settings-form-schema.js` after a regen (search the path string), or read **`settings-v2-document.php`** + **`class-field-registry.php`** for source.
2. **New or changed grouped field (type, default, enum):** edit **`includes/v2/settings/data/settings-v2-document.php`**, then `php scripts/generate-modula-settings-schemas.php` (and `format-settings-v2-document.php` if needed).
3. **New flat legacy key:** add mapping in **`class-field-registry.php`** and typed definition under the right group in **`settings-v2-document.php`**, then regen + **`npm run build:settings-editor`** when bundling.
4. Prefer **`EDITOR_UI_BY_PATH`** for layout (order, composite row, heading title).
5. Use **`logic/enrichFormFields/patches/`** only for behavior tied to **localized runtime data** (image size catalogs, etc.) or legacy glue — not for static copy you can put in PHP.

## Files (quick map)

| Area | Path |
|------|------|
| Flat ↔ grouped map | `includes/v2/settings/class-field-registry.php` |
| V2 document (types, items, PHP source) | `includes/v2/settings/data/settings-v2-document.php`, `class-settings-schema-document.php` |
| Schema JSON export + collapsible form `editorUi` | `includes/v2/settings/class-settings-schema-exporter.php`, `scripts/generate-modula-settings-schemas.php`, `scripts/format-settings-v2-document.php` |
| Generated types JSON (React) | `apps/settings-editor/generated/modula-settings-schema-v2.json` |
| Generated form schema (React, i18n) | `apps/settings-editor/generated/modula-settings-form-schema.js` |
| Editor strings / upsells | `includes/v2/settings/class-settings-editor-presenter.php` |
| Tab categories + `GROUP_LABELS` (generated) | `generated/modula-settings-editor-structure.js`; barrel `constants/editorStructure.js` |
| Sidebar category icons | `constants/takeoverCategoryIcons.js` |
| Editor layout metadata | `data/editorFieldUi.js` |
| Enrichment pipeline | `logic/enrichFormFields/` (`enrichField.js`, `patches/*.js`) |
| Gallery type gates + upsell patch | `logic/enrichFormFields/patches/generalGalleryType.js` |
| Pro / extension lock helpers | `logic/proGateLock.js` |
| Schema upsell blurb | `components/EditorUpsellBlurb.js` |
| Metabox `modulaSettingsEditor` | `includes/v2/admin/class-settings-editor-metabox.php` |
| Composite row UI | `components/SchemaCompositeRow.js` |
| Single field row | `components/SchemaFieldRow.js` |
| Control widgets | `components/field/FieldControl.js` |
| Takeover aux context | `context/TakeoverAuxiliaryPanelContext.js` |
| Takeover aux routing + form-field panel | `components/TakeoverAuxiliaryPanelHost.jsx`, `components/FormFieldAuxiliaryPanel.jsx` |
| Hover effect option list helper | `utils/buildHoverEffectOptions.js`, `components/field/kinds/hoverEffectKind.jsx` |

When in doubt, **grep `EDITOR_UI_BY_PATH` and existing `patch*Fields` patterns** (e.g. `layout.gutter`, `pagination.maxImagesCount`) and copy the same approach.

## Repo helpers

- **Add a Cursor Agent Skill (project scope):** use the **`Add skill`** editor command (`.cursor/commands/add-skill.md`) to scaffold `.cursor/skills/<name>/SKILL.md` for Modula contributors.
