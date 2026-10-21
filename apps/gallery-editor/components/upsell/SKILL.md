---
name: modula-settings-editor-upsell
description: Adds or adjusts Pro, extension, and subscription upsells in the Modula v2 React settings editor (metabox/takeover). Use when gating fields, groups, or select options; wiring entitlements; or adding blurbs. Documents the takeover **toggle + upsell** two-row grid (`SchemaFieldRow` + `styles/takeover/_settings-panel.scss`). Pair with modula-settings-editor skill for general editor architecture.
---

# Modula — upsell & gating in the v2 settings editor

## When this skill applies

Use for **global gallery settings UI** built from the generated form schema (`apps/gallery-editor/`), when you need:

- **Lite vs Pro** — hide/disable controls or show “Pro required”.
- **Extension / plan** — user has Pro but an add-on is not on the plan (`available`) or is off (`enabled`).
- **Copy** — short hints on options, group cards, or a contextual blurb (e.g. gallery type).

**Out of scope here:** legacy `includes/admin/settings/class-modula-settings.php` admin page (`badge` / `locked` subtabs); classic CPT metabox fields — unless you are **mirroring** the same product rules into v2.

**Companion:** [modula-settings-editor skill](../../SKILL.md) — schema generation, `editorNavigation`, patches, build commands, and **nested sidebar stack** (`toggleWithNested` / `editorSidebarNestedPanel`, single-card nested field list in `CategoryPanelContent`). That pattern is **not** Lite upsell layout; do not conflate with toggle + **`editorLightboxLiteUpsell`** two-row grid below.

---

## Mental model (three layers)

1. **`requiresPro`** — Modula Pro not active (`MODULA_PRO_VERSION` → `modulaSettingsEditor.isPro === false`). Reason: `needs_pro` → copy like “Pro required”.
2. **`requiresExtension`** — Pro active; gate tied to an **extension slug** (e.g. `modula-slider`). Read **`extensionEntitlements[slug]`**:
   - missing or `available === false` → `needs_plan_upgrade` (“Upgrade subscription”).
   - `available === true` && `enabled === false` → `needs_enable` (“Enable extension”).
3. **Lite-only groups** — use **`editorShowInLite`**, **`editorOmitControlInLite`**, and **`editorLightboxLiteUpsell`** on a **hub** field in **`settings-v2-document.php`** (same pattern for Proofing, Filters, Download, etc.). There is **no** `liteLockedGroupIds` / whole-section lock in the React editor anymore; avoid dimming an entire group with `--locked` or upsell contrast suffers.

Resolution logic lives in **`apps/gallery-editor/logic/proGateLock.js`** (`resolveProGateLock`, `gateLockHint`, `hasExtensionPlanUpgradeBarrier`). **Do not fork** this logic in ad-hoc components.

---

## Lite: visibility & disabled inputs (schema-driven, no path hacks)

**`apps/gallery-editor/logic/fieldVisibility.js`** (`isFieldVisible`):

- If the field’s v2 definition includes **`editorShowInLite`** (key present in schema):
  - **`true`** → show in Lite.
  - **`false`** → hide in Lite.
- If **`editorShowInLite` is omitted** → **show in Lite** (default for normal settings).

**`SchemaFieldRow.js`**:

- **`editorDisabledInLite: true`** (when `!isPro`) → control stays visible but **disabled**; the row does **not** get `--locked` from this flag alone. Use for read-only stubs still shown in Lite.
- **`editorOmitControlInLite: true`** (when `!isPro`) → **do not render** `FieldControl`; only **`EditorUpsellBlurb`** (and a `form.Field` shell for form state). Use for **upsell-only** Lite rows (e.g. `filters.filters` — no textarea / list).
- **`--locked`** (dim + `pointer-events: none` on the **row**) comes only when **`SchemaFieldRow`** receives **`disabled={true}`** (e.g. composite/hierarchy children). **`SettingsGroupCard`** does not set this for Lite. **`editorDisabledInLite` / `editorOmitControlInLite`** do not add `--locked` by themselves.

Strip **`editorShowInLite`**, **`editorDisabledInLite`**, and **`editorOmitControlInLite`** in **`Settings_Schema_Document::strip_editor_presentation_keys_from_settings()`** so they never leak into lean REST payloads.

---

## Pattern: Pro-only subgroup with Lite upsell (e.g. Filters, Lightbox hub, Proofing)

1. On fields **hidden** in Lite set **`editorShowInLite` => false** in **`settings-v2-document.php`**.
2. On the **one** hub field (visible in Lite) set **`editorShowInLite` => true**, add **`editorLightboxLiteUpsell`**. If Lite should see **only the blurb** (no input), set **`editorOmitControlInLite` => true**. If the control stays visible but read-only, use **`editorDisabledInLite` => true** instead.
3. **`EditorUpsellBlurb.js`** renders under the control when `editorLightboxLiteUpsell` is present; upsell actions stay outside the disabled control and remain clickable.
4. Regenerate:** `php scripts/generate-modula-settings-schemas.php`** then **`npm run build:gallery-editor`**.

---

## Toggle fields + Lite upsell (takeover sidebar layout)

Use this when a **`control.kind === 'toggle'`** field carries **`editorLightboxLiteUpsell`** (e.g. `loadingEffects.inView`).

### Where to attach the blurb in the v2 document

- **`EditorUpsellBlurb`** renders **directly under** the `FieldControl` of the field that owns `editorLightboxLiteUpsell` in the schema.
- To place the upsell **after all other Lite-visible controls** in the same group, put the upsell object on the **last** visible Lite field and order fields with **`apps/gallery-editor/data/editorFieldUi.js`** (`sortIndex` per `groupedPath`).

### Why `SchemaFieldRow` uses a two-row grid (do not regress)

In the **takeover** shell, a toggle row is a **2-column** grid: label (left) and control (right). If the **same** control column contains **both** the switch and a **tall** upsell:

- `align-items: center` vertically centers the **label** with the **full height** of (switch + upsell) → the label appears **on top of** the upsell card.
- Narrow `minmax(0, 1fr)` on the label column forces **awkward multi-line** labels.

**Implemented pattern** (`apps/gallery-editor/components/SchemaFieldRow.js`):

1. For toggles, **`toggleRowControlBlock`** renders two layout regions (inside TanStack `form.Field`):
   - **`modula-settings-editor__field-control-col--toggle-inline`** — **only** the switch (row 1, column 2).
   - **`modula-settings-editor__field-toggle-foot`** — **`EditorUpsellBlurb`** + field errors, **full width** (row 2, `grid-column: 1 / -1`).
2. Wrapper **`modula-settings-editor__field-toggle-grid-bridge`** with **`display: contents`** so both regions participate in the **parent** `.modula-settings-editor__field-row--toggle` grid (TanStack `Field` wraps the render in a fragment).
3. **`showFoot`** — render the foot only if **`!isPro && schema.editorLightboxLiteUpsell`** **or** there is a **validation error** (avoids an empty second row on Pro).

**Styles:** `apps/gallery-editor/styles/takeover/_settings-panel.scss` (nested under `.modula-settings-panel`) — `.modula-settings-editor__field-row--stacked.modula-settings-editor__field-row--toggle` is a two-column grid (**`minmax(0, 1fr) auto`**: label, switch) that gains **`grid-template-rows: auto auto`** when the row has help or a `field-toggle-foot`, which then spans both columns on row 2; labels wrap (`overflow-wrap: anywhere`) so copy is readable.

### Agent checklist (toggle + upsell)

- [ ] Attach **`editorLightboxLiteUpsell`** on the intended schema field; regenerate form schema + rebuild settings editor.
- [ ] If foot overlap or label clipping appears, **confirm** `SchemaFieldRow` still uses the toggle split + `display: contents` bridge; **do not** fix by only tweaking `align-items` on a single control column that still contains switch + upsell.
- [ ] Confirm **`takeover/_settings-panel.scss`** grid rules still target **`.field-control-col--toggle-inline`** and **`.field-toggle-foot`** (not a single `.field-control-col` for both).

---

## Source of truth & runtime data

| Concern | Where |
|--------|--------|
| Field types, enums, **Lite visibility** (`editorShowInLite`), **Lite omit control** (`editorOmitControlInLite`), **Lite-disabled control** (`editorDisabledInLite`), upsell objects | `includes/v2/settings/data/settings-v2-document.php` |
| **Tab navigation** (categories, `visibleWhen`) | `includes/v2/settings/data/settings-v2-editor-navigation.php` |
| **Gallery type contextual blurb** (two messages: Lite vs plan upgrade) | `editorGalleryTypeUpsell` on `general.type` in v2 document |
| Entitlements for editor (`slug → { available, enabled }`) | `includes/v2/admin/class-settings-editor-metabox.php` → `extensionEntitlements`; filter `modula_settings_editor_extension_entitlements` |
| Pro flag, upgrade URL, active extension slugs | Same localize object: `isPro`, `upgradeUrl`, `activeExtensionSlugs` |
| Group card labels (runtime override) | `formUi.groupLabels` from `Settings_Editor_Presenter` |
| Reserved group-level upsell payload | `groupUpsells` (`modula_settings_editor_upsells`) — rarely used; section notices are not rendered in React |

---

## Per-field / per-feature agent checklist

Use **one agent run per target** (e.g. one `groupedPath` or one new enum field). Follow in order.

### A. Decide the upsell type

- [ ] **Only Pro license?** → gate with `requiresPro` pattern (see §B if adding enum options) or **`editorShowInLite` / `editorOmitControlInLite` / `editorDisabledInLite`** on schema fields.
- [ ] **Pro + named extension?** → `requiresExtension` + `extensionSlug` must match **`get_extensions()`** slugs (see Pro/Lite `Extensions` / `Modula_Extensions_Base`).
- [ ] **Informational blurb only?** → prefer **`editorLightboxLiteUpsell`** or **`editorGalleryTypeUpsell`** on the hub field; extend **`EditorUpsellBlurb.js`** only if you introduce a **new** schema object shape.

### B. Select / enum options with different tiers

If the field is a **string enum** in the v2 document:

1. [ ] Add or adjust **`proEnhancements`** on that field **only if** product wants the same pattern as gallery type (`base` = Pro-only values, `extensionBased` = `{ extensionSlug: [ 'enumValue', ... ] }`).
2. [ ] Ensure **`logic/enrichFormFields/patches/generalGalleryType.js`** is extended or a **new patch** registered in `enrichField.js` that maps `schema.proEnhancements` → **`control.optionGates`** for your **`groupedPath`** (today only `general.type` is patched — **copy the pattern** for another path).
3. [ ] `FieldControl.js` **select** branch already uses `resolveProGateLock` / `gateLockHint` when `optionGates` exist.

If you add a new patch file: keep it **one concern per file**, import from `enrichField.js`.

### C. Stripping & codegen

- [ ] Editor-only keys must **not** leak into lean REST JSON: extend **`Settings_Schema_Document::strip_editor_presentation_keys_from_settings()`** when adding new field-level presentation keys (e.g. `editorOmitControlInLite`, `editorDisabledInLite`).
- [ ] If new **user-visible strings** live under a new path in the exported form object, add patterns to **`Settings_Schema_Exporter::form_schema_path_is_translatable()`** so `__( … )` wraps them in `modula-settings-form-schema.js`.
- [ ] Run:** `php scripts/generate-modula-settings-schemas.php`** then **`npm run build:gallery-editor`** (or full CI build).

### D. Contextual blurb under a control

Reference: **`EditorUpsellBlurb.js`** (mounted from **`SchemaFieldRow.js`** for every field; no output unless the field schema has a known upsell object).

**`editorLightboxLiteUpsell`** is reused for non–lightbox hubs (e.g. Filters); optional keys include `title`, `pricingUrl`, `compareUrl`, `freeVsPremiumLabel`, `getPremiumLabel`, `needsProMessage`.

1. [ ] Add the object on the field in **`settings-v2-document.php`**, strip any new keys in **`Settings_Schema_Document`** if needed, add translatable path patterns in the exporter.
2. [ ] Handle new shapes in **`EditorUpsellBlurb.js`** only if not covered by existing branches.
3. [ ] Regenerate + rebuild.

### E. Verify behavior (matrix)

| User state | Expected |
|------------|----------|
| Lite | `needs_pro` hints on gated selects; hub fields show upsell blurbs; `isPro === false`. |
| Lite, hub group (e.g. Filters, Proofing) | Upsell-only row may use `editorOmitControlInLite` (no input, clickable CTAs); no whole-section `--locked` from `SettingsGroupCard`. |
| Pro, full entitlements | No upgrade hint unless field still gated incorrectly. |
| Pro, extension `available: false` | `needs_plan_upgrade` on gated options; plan blurb if you wired `hasExtensionPlanUpgradeBarrier`. |
| Pro, extension `available: true`, `enabled: false` | `needs_enable` only (not plan blurb for gallery type upsell). |

---

## Do **not**

- Hand-edit **`apps/gallery-editor/generated/*.js`** or **`modula-settings-schema-v2.json`**.
- Duplicate Pro/extension resolution outside **`proGateLock.js`**.
- Add upsell **only** in React when the policy belongs in **`settings-v2-document.php`** (keeps Lite/Pro parity and codegen i18n).
- Dim **entire** Lite groups with a global `--locked` pass — use per-field **`editorLightboxLiteUpsell`** on a hub instead so CTAs stay readable.
- Change **`MODULA_PRO_STORE_UPGRADE_URL`** / pricing URLs without product approval.

---

## Quick file map (upsell-related)

| File | Role |
|------|------|
| `includes/v2/settings/data/settings-v2-document.php` | Field defs, `editorShowInLite`, `editorOmitControlInLite`, `editorDisabledInLite`, `proEnhancements`, `editorGalleryTypeUpsell`, `editorLightboxLiteUpsell` |
| `includes/v2/settings/class-settings-schema-document.php` | Strip editor keys from lean export |
| `includes/v2/settings/class-settings-schema-exporter.php` | i18n paths, form + structure JS |
| `includes/v2/admin/class-settings-editor-metabox.php` | `modulaSettingsEditor` localize |
| `includes/v2/settings/class-settings-editor-presenter.php` | Group labels, optional `groupUpsells` |
| `apps/gallery-editor/logic/fieldVisibility.js` | `editorShowInLite` Lite visibility |
| `apps/gallery-editor/logic/proGateLock.js` | Lock resolution |
| `apps/gallery-editor/components/SchemaFieldRow.js` | `editorOmitControlInLite`, `editorDisabledInLite`, mounts `EditorUpsellBlurb`; **toggle + upsell:** `toggleRowControlBlock`, `field-toggle-grid-bridge` (`display: contents`); row `--locked` only when group is lite-locked |
| `apps/gallery-editor/styles/takeover/_settings-panel.scss` | **Toggle rows (settings panel):** two-row grid when help/foot is present, full-width `field-toggle-foot` for upsell/errors; label wrapping |
| `apps/gallery-editor/data/editorFieldUi.js` | **`sortIndex`** — order fields within a group (e.g. put Lite controls before upsell anchor) |
| `apps/gallery-editor/logic/enrichFormFields/patches/generalGalleryType.js` | **Example** `proEnhancements` → `optionGates` |
| `apps/gallery-editor/components/field/FieldControl.js` | Select hints |
| `apps/gallery-editor/components/EditorUpsellBlurb.js` | Generic upsell UI |

---

## Handoff template for a sub-agent

Paste and fill in for **one** field or group:

```text
Target: groupedPath = <group>.<key> (or group id for presenter-only)
Upsell type: [ Hub + editorLightboxLiteUpsell | requiresPro enum | requiresExtension slug X | new blurb shape ]
Extension slug (if any): <slug from get_extensions>
Acceptance: [ matrix rows or user-visible strings ]
Out of scope: [ … ]
```

After implementation: run PHP schema script + webpack build; smoke-test in admin with **Modula Lite only**, then **Pro + extension on/off** if applicable.
