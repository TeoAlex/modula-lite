# Upsells and Pro gating

Product rules for **Lite vs Pro**, **extension entitlements**, and **upsell blurbs** in the schema-driven sidebar. Resolution logic is centralized — do not fork it in ad-hoc components.

## Mental model (three layers)

1. **`requiresPro`** — `modulaSettingsEditor.isPro === false` → reason `needs_pro`.
2. **`requiresExtension`** — Pro active; gate tied to extension slug. Read **`extensionEntitlements[slug]`**:
    - missing or `available === false` → `needs_plan_upgrade`
    - `available === true` && `enabled === false` → `needs_enable`
3. **Lite-only hub fields** — **`editorShowInLite`**, **`editorOmitControlInLite`**, **`editorDisabledInLite`**, **`editorLightboxLiteUpsell`** on schema fields in PHP.

## Key files

| File                                                   | Role                                                                                            |
| ------------------------------------------------------ | ----------------------------------------------------------------------------------------------- |
| `includes/v2/settings/data/settings-v2-document.php`   | `proEnhancements`, `editorGalleryTypeUpsell`, `editorLightboxLiteUpsell`, Lite visibility flags |
| `includes/v2/admin/class-settings-editor-metabox.php`  | Localizes `isPro`, `extensionEntitlements`, `upgradeUrl`                                        |
| `logic/proGateLock.js`                                 | `resolveProGateLock`, `gateLockHint`, `hasExtensionPlanUpgradeBarrier`                          |
| `logic/fieldVisibility.js`                             | `isFieldVisible` — respects `editorShowInLite`, form-rules, Pro gates                           |
| `logic/enrichFormFields/patches/generalGalleryType.js` | `proEnhancements` → `control.optionGates` for `general.type`                                    |
| `components/field/FieldControl.jsx`                    | Select branch: disabled options + label suffix                                                  |
| `components/SchemaFieldRow.jsx`                        | `editorOmitControlInLite`, toggle+upsell two-row grid, mounts `EditorUpsellBlurb`               |
| `components/sidebar/HubV2FieldControl.jsx`             | Takeover hub embedded/trailing controls; respects same gate/upsell rules                        |
| `components/EditorUpsellBlurb.jsx`                     | Contextual blurb under controls                                                                 |

## Data flow

```text
PHP schema (proEnhancements, editor*Upsell, editorShowInLite)
  → generated form schema
  → enrichField patch (optionGates for enums)
  → FieldControl / SchemaFieldRow
  → resolveProGateLock(editor from getModulaSettingsEditorConfig())
```

## How to extend

### Enum options with Pro/extension gates

1. Add **`proEnhancements`** on the field in `settings-v2-document.php` (`base` = Pro-only values; `extensionBased` = slug → enum values).
2. Add or extend a patch in `logic/enrichFormFields/patches/` (copy `generalGalleryType.js` pattern) and register in `logic/enrichFormFields/enrichField.js`.
3. Regenerate schemas + rebuild. `FieldControl` select branch already consumes `optionGates`.

### Lite hub with upsell-only row

1. Hidden fields: **`editorShowInLite => false`**.
2. Hub field: **`editorShowInLite => true`**, **`editorLightboxLiteUpsell`**, optionally **`editorOmitControlInLite => true`**.
3. Order with **`data/editorFieldUi.js`** `sortIndex` so upsell appears after visible Lite controls.

### Toggle + Lite upsell (takeover layout)

Toggles with **`editorLightboxLiteUpsell`** use a **two-row grid** in `SchemaFieldRow`: switch on row 1; blurb + errors full width on row 2. In takeover hub V2, featured embedded fields still mount **`EditorUpsellBlurb`** via `HubV2FieldControl` / `SchemaFieldRow` paths. See [`../../components/upsell/SKILL.md`](../../components/upsell/SKILL.md) for the full checklist and SCSS targets (`editor-shell/styles/_sidebar.scss`, `takeover/_settings-panel.scss`).

## Do not

- Hand-edit `generated/*`.
- Duplicate lock resolution outside `proGateLock.js`.
- Dim entire Lite groups with global `--locked` — use per-field hub upsells instead.

## Related docs

- [04-adding-fields-and-features.md](./04-adding-fields-and-features.md) §D
- [05-runtime-config-gating-and-shells.md](./05-runtime-config-gating-and-shells.md)
- Deep skill: [modula-settings-editor-upsell](../../components/upsell/SKILL.md)

## Manual test checklist

- [ ] Lite: gated select options show hints; hub blurbs and CTAs clickable
- [ ] Pro + extension off plan: `needs_plan_upgrade`
- [ ] Pro + extension on plan but disabled: `needs_enable` only
- [ ] Toggle + upsell: label does not overlap blurb in takeover dark sidebar
