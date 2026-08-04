# Form pipeline and rendering

This document describes **how a field travels from the generated schema to the screen**.

## 1. Raw load (`formSchema.js`)

- **`getFormSchemaGroupsById()`** builds a `Map` from `raw.groups` (from `generated/modula-settings-form-schema.js`).
- **`getFieldsForGroup(groupId)`** returns the field list for a group (e.g. `general`, `lightbox`).

Each field has at least:

- **`groupedPath`** — unique dotted id (e.g. `general.type`, `hover.effect`);
- **`groupedKey`** — segment after the first dot;
- **`control`** — widget kind (`toggle`, `select`, `dimensions`, …) and metadata;
- optional **`editorUi`** from the PHP export (e.g. collapsible groups).

## 2. Enrichment — `enrichField` (`logic/enrichFormFields/enrichField.js`)

Enrichment turns each **raw** form-schema field (from `generated/modula-settings-form-schema.js`) into an **editor-ready** field: merged `editorUi` for layout/sort, optional `control` overrides, and a stable **`_orig`** index for ordering fallbacks. It runs **once per field per group render path** (via `getEnrichedFieldsForGroup` → `enrichField`).

Nothing in this step writes to the REST API or mutates saved gallery values — it only shapes what the React layer sees.

### 2.1 Merge order for `editorUi`

`enrichField(field, index)` builds `editorUi` in this **exact spread order**:

```text
{ ...(field.editorUi || {}), ...EDITOR_UI_BY_PATH[groupedPath], _orig: index }
```

1. **`field.editorUi`** — whatever the PHP exporter attached to the generated field (e.g. `collapsibleChildKeys` / `collapsibleChildOf`, collapsible metadata, `sidebarNestedOnly`, flags from `editorControl` / exporter helpers).
2. **`EDITOR_UI_BY_PATH[groupedPath]`** — the entry from `data/editorFieldUi.js` for that path (if any). **This wins on key collisions** — React-side layout overrides codegen defaults for the same keys.
3. **`_orig`** — the field’s original index inside its group **before** sorting. Used by `sortEnrichedFields` when `sortIndex` is missing (see §3).

Paths with no `EDITOR_UI_BY_PATH` entry still get `editorUi: { _orig: index }` (plus any PHP `editorUi`).

### 2.2 Keys you typically set in `editorFieldUi.js`

All are optional per path. Common keys (see `EDITOR_UI_BY_PATH` JSDoc and usages in `data/editorFieldUi.js`):

| Key                                                | Role                                                                                                                |
| -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| **`sortIndex`**                                    | Primary sort key for the field within its group (lower = earlier). If omitted, order falls back to `10000 + _orig`. |
| **`row`**                                          | String id shared by fields that should sit on one **composite** row.                                                |
| **`slot`**                                         | Order left-to-right within the same `row` (after global sort ties are broken by slot).                              |
| **`compositeHeading`** / **`compositeStackTitle`** | First cell of a composite row can show a stack title (e.g. “Gutter”, “Border”).                                     |
| **`compositeEqualColumns`**                        | Even column widths for control+control pairs (`EDITOR_UI_COMPOSITE_EQUAL_PAIR`).                                    |
| **`compactStack`**                                 | Tighter vertical stacking where used.                                                                               |
| **`suppressFieldControlHelp`**                     | Hides inline help for that cell in composite rows.                                                                  |
| **`omitFromSchemaGroupDrill`**                     | Hub/drill navigation hints (when category hub omits paths from a drill section).                                    |

These keys affect **rendering and ordering only**, not the shape of values under `settings` in the form state.

### 2.3 Patch pipeline (fixed order)

After `editorUi` is merged, **`enrichField`** applies four functions in sequence. Each receives the current field object and returns either the same reference (no-op) or a **new object** (immutable-style update). Later patches see the output of earlier ones.

| Order | Function                       | File                            | What it does                                                                                                                                                                                                                                                                                                                                                              |
| ----- | ------------------------------ | ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1     | `patchGeneralGalleryTypeField` | `patches/generalGalleryType.js` | Only if `groupedPath === 'general.type'`. Reads `field.schema.proEnhancements` (still on the field from export) and builds **`control.optionGates`**: per gallery-type enum value, `{ kind: 'requiresPro' }` or `{ kind: 'requiresExtension', extensionSlug }`. Merges into `field.control`. Drives disabled options + upsell hints in `FieldControl` / `SchemaFieldRow`. |
| 2     | `patchGalleryAndLayoutFields`  | `patches/galleryLayout.js`      | Only if `groupedPath === 'layout.gridImageSize'`. Reads **`getModulaSettingsEditorConfig().gridImageSizes`** and replaces `control` with `kind: 'select'`, `options` (keys) and `optionLabels` (human labels from PHP).                                                                                                                                                   |
| 3     | `patchSliderImageFields`       | `patches/slider.js`             | For `slider.imageSize`: same pattern using `gridImageSizes` or `sliderImageSizes` depending on **`control.allowsCustomImageSize`**. For `slider.syncingNavSize`: uses `sliderSyncingNavSizes` from config.                                                                                                                                                                |
| 4     | `patchDownloadFields`          | `patches/download.js`           | For `download.downloadImageSizes`: same image-catalog pattern as slider, respecting `allowsCustomImageSize`.                                                                                                                                                                                                                                                              |

**Why patches exist:** WordPress image size names and labels are **site-specific** and come from PHP localization into `window.modulaSettingsEditor` (read via `getModulaSettingsEditorConfig()`). The generated schema cannot hard-code those lists. **`proEnhancements` → `optionGates`** is also derived at enrich time so the select UI stays aligned with the exported schema object without duplicating the gate map in React.

**Adding a new patch:** create `patches/yourFeature.js`, export a `(field) => field` function, and chain it in `enrichField.js` after the existing calls (or in a carefully chosen position if it must run before another patch).

### 2.4 Interaction with sorting and composite rows

- **`sortIndex`** and **`slot`** live on `editorUi`; **`sortEnrichedFields`** (§3) sorts by `sortIndex ?? 10000 + _orig`, then by `slot ?? 0` when the primary keys tie.
- **`row`** is **not** used by the sorter; it is used **after** sort by **`bucketFieldsIntoDisplayRows`** (§4): consecutive sorted fields with the same non-empty `row` id are grouped into one `{ type: 'composite', fields: [...] }` bucket.

So: enrichment prepares `editorUi` + patched `control`; sort + bucket turn the flat enriched list into render rows.

### 2.5 What enrichment does _not_ do

- Does not change **`groupedPath`**, **`groupedKey`**, or the default value semantics from PHP.
- Does not run validation rules (that happens elsewhere in the form stack).
- Does not replace **`insertCollapsibleGroups`** — collapsible parent/child structure still comes from exported `editorUi` and is applied in `formSchema.js` after buckets are built.

---

## 3. Sorting — `sortEnrichedFields`

Implemented in `logic/enrichFormFields/sortAndBucket.js`. Each field compares **`editorUi.sortIndex`** (if set) vs **`10000 + editorUi._orig`** (from enrichment §2.1). If those are equal, **`editorUi.slot`** breaks ties. Fields without an explicit `sortIndex` therefore keep a stable order close to the generated file order, while anything with `sortIndex` in `editorFieldUi.js` moves explicitly.

## 4. Display buckets — `bucketFieldsIntoDisplayRows`

Output is a list of “rows”:

- **`{ type: 'single', fields: [field] }`** — one field per row;
- **`{ type: 'composite', fields: [...] }`** — multiple fields on one row (same `row` in `editorFieldUi` + `slot`).

## 5. Collapsible groups — `insertCollapsibleGroups`

If the PHP export set **`collapsibleChildKeys`** (parent) and **`collapsibleChildOf`** (children) on `editorUi`, the pipeline wraps them into a **`hierarchy`** bucket for `SchemaCollapsibleFieldGroup` (e.g. lightbox toolbar sub-options).

## 6. Render components

- **`SettingsGroupCard`** — one form-schema group; iterates buckets from **`getDisplayBucketsForFields`** (after visibility filtering).
- **`SchemaFieldRow`** / **`SchemaCompositeRow`** — bind the field to TanStack Form at `groupKey.groupedKey`.
- **`FieldControl`** — branches on `control.kind` into `components/field/kinds/*`.

For toggles with **nested drill** in the sidebar, see **§7 Nested sidebar stack** below. Hub drill rows use the same stack via `CategoryHubDrillRowV2` (takeover) or `CategoryHubDrillRow` (metabox) — [11-category-hubs-and-visibility.md](./11-category-hubs-and-visibility.md).

## 7. Nested sidebar stack (toggle + drill-in)

**Purpose:** Keep a simple toggle on the category’s first level while advanced fields live in a second virtual level (Back + title). Same category — no new URL. Works in takeover and metabox wherever `TakeoverSidebarStackProvider` wraps the editor.

### PHP (`settings-v2-document.php`)

- **`editorSidebarNestedPanel`** — On a boolean toggle field. Value: `{ title, groupedPaths: ['pagination.maxImagesCount', …] }`. Exporter sets **`control.kind = 'toggleWithNested'`** and **`control.sidebarNestedPanel`**.
- **`editorSidebarNestedOnly => true`** — Field appears only inside the nested panel (`sidebarNestedOnly` on form schema).

Do not list the host toggle in its own `groupedPaths`.

### React

| Piece                                                 | Role                                                                                                    |
| ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `context/TakeoverSidebarStackContext.js`              | Stack of `{ title, groupedPaths, auxiliaryPanel? }`; `pushFrame`, `popFrame`, `clearStack`              |
| `components/SchemaFieldRowToggleWithNestedGrid.jsx`   | Host row in flat `SettingsGroupCard` sections; chevron `pushFrame`; chevron disabled until toggle is on |
| `components/sidebar/CategoryHubToggleNestedRowV2.jsx` | Hub V2 variant — whole row activates nested panel                                                       |
| `components/SchemaFieldRow.jsx`                       | Delegates when `control.kind === 'toggleWithNested'` (non-hub paths)                                    |
| `components/sidebar/GallerySidebar.jsx`               | Takeover: Back button + nested title in V2 context header                                               |
| `components/sidebar/CategoryPanelContentV2.jsx`       | Takeover: nested field body when `stackDepth > 0`                                                       |
| `components/CategoryPanelContent.jsx`                 | Metabox: Back + title + nested fields when `stackDepth > 0`                                             |

Switching category clears the stack (`useEffect` on `categoryName` in both panel content components).

### Styles

- `styles/takeover/_sidebar-v2.scss` — V2 context header, hub rows, nested panel spacing
- `styles/takeover/_sidebar-settings-dark.scss` — dark WP component overrides in settings column
- `styles/metabox/_field-rows.scss` — metabox nested head + toggle-nested row

## 8. Collapsible groups (lightbox toolbar)

**`Settings_Schema_Exporter::collapsible_editor_ui_for_grouped_path()`** attaches **`collapsibleChildKeys`** (parent) and **`collapsibleChildOf`** (children) on **`editorUi`** at export time.

**`data/formSchema.js`** runs **`insertCollapsibleGroups`** → **`SchemaCollapsibleFieldGroup`**.

To add parent/child map entries, edit the static map in **`includes/v2/settings/class-settings-schema-exporter.php`**, then regenerate schemas.

## Mental model

**Schema (PHP → generated) = structure and binding.**  
**`editorFieldUi` + patches = order, composite rows, dynamic lists.**  
**Components = display and events**, without duplicating business rules that must stay in PHP/sanitizer.

Practical next step: [04-adding-fields-and-features.md](./04-adding-fields-and-features.md).
