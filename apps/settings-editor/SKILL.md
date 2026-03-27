---
name: modula-settings-editor-sidebar
description: How the Modula v2 settings editor (takeover / metabox sidebar) maps REST form schema to UI — and how to add or change fields without fighting the architecture.
---

# Modula settings editor — sidebar & form layout

## Why it feels “schema + patches”

The editor does **not** hand-author a React form tree. It loads a **generated** form schema (`docs/modula-settings-form-schema.json`) that mirrors v2 settings groups and flat keys. That keeps PHP/REST and the editor in sync.

Editor-only concerns (order, grouped rows, labels, option text) are layered on top so the JSON stays stable and regeneratable:

1. **`data/editorFieldUi.js` (`EDITOR_UI_BY_PATH`)** — Per-field `groupedPath` keys: `sortIndex`, shared `row` id (composite rows), `slot`, `compositeHeading`, `compositeStackTitle`, `compositeEqualColumns`, `advancedOnly`, `compactStack`, etc. **Does not change saved values.**
2. **`logic/enrichFormFields/`** — `enrichField()` (`enrichField.js`) merges `EDITOR_UI_BY_PATH`, then runs domain patch modules under `patches/*.js` (performance labels, social, pagination, gutters, lightbox, collapsible hierarchy, etc.). **Still does not change REST shape** — only `control`/`editorLabel`/`editorUi` for display.
3. **`data/formSchema.js`** — Loads raw groups, runs `enrichField` + `sortEnrichedFields`, then `bucketFieldsIntoDisplayRows` / `getDisplayBucketsForFields` for rendering.
4. **Components** — `SettingsGroupCard` → composite vs single rows → `SchemaFieldRow` / `SchemaCompositeRow` → `FieldControl`.

So: **schema = source of truth for structure and binding**; **editorFieldUi + enrich patches = presentation layer**. New features that need custom UI often touch (2) minimally and (1) for layout.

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

## Labels and toggles

- **`editorLabel`** — Set in **`logic/enrichFormFields/patches/*.js`** inside the relevant `patch*` function, or rarely in `EDITOR_UI_BY_PATH` if you add a dedicated field there. Used instead of auto-`humanizeKey` where the schema label is verbose (e.g. “Enable …” next to a toggle).
- **Do not** edit `docs/modula-settings-form-schema.json` by hand unless you regenerate it from the pipeline that produces it; prefer editor-only overrides.

## Special control kinds

Some controls are implemented in **`components/field/FieldControl.js`** (`dimensions`, tuple breakpoints, etc.). **General width/height** uses a single field whose control is `dimensions` (one object) — that is different from **two separate schema integers** side by side, which use **composite rows** + `editorLabel` “Desktop” / “Mobile”.

## Collapsible groups (lightbox toolbar, etc.)

**`data/editorFieldHierarchy.js`** defines parent → child keys; **`patchCollapsibleHierarchyMeta`** in `logic/enrichFormFields/patches/collapsibleHierarchy.js` attaches `collapsibleChildKeys` / `collapsibleChildOf`. **`formSchema.js`** then runs **`insertCollapsibleGroups`** to wrap those rows for **`SchemaCollapsibleFieldGroup`**.

## Checklist when adding a sidebar tweak

1. Find the field’s **`groupedPath`** in `docs/modula-settings-form-schema.json` (or generated bundle).
2. Prefer **`EDITOR_UI_BY_PATH`** for layout (order, composite row, heading title).
3. Use **`logic/enrichFormFields/patches/`** (or a new patch module wired from `enrichField.js`) only for labels, option maps, or control-kind tweaks that depend on runtime data.
4. Run **`npm run build:settings-editor`** and verify the group in the UI.

## Files (quick map)

| Area | Path |
|------|------|
| Category tabs (Gallery, Pagination, …) | `constants/editorStructure.js` (optional `visibleWhen` per category; see `logic/categoryVisibility.js`). The `slider` group is under **Gallery & layout**; **Playback** is slideshow-only. |
| Sidebar category icons | `constants/takeoverCategoryIcons.js` |
| Editor layout metadata | `data/editorFieldUi.js` |
| Enrichment pipeline | `logic/enrichFormFields/` (`index.js`, `enrichField.js`, `patches/*.js`) |
| Composite row UI | `components/SchemaCompositeRow.js` |
| Single field row | `components/SchemaFieldRow.js` |
| Control widgets | `components/field/FieldControl.js` |

When in doubt, **grep `EDITOR_UI_BY_PATH` and existing `patch*Fields` patterns** (e.g. `layout.gutter`, `pagination.maxImagesCount`) and copy the same approach.
