# Hover effect builder

Takeover **Motion → More settings → Hover effects** opens the builder; Overlay and Cursor sit in the Motion hub. Presets live in a **Select** on that panel; **Customize** opens the auxiliary column (customize-only — no Presets tab).

## Purpose

Composable hover (card treatment, per-slot entrance motion). Frontend output uses gallery-shared markup and `_hover-v2.scss`.

## Key files (settings editor)

| File                                                                   | Role                                      |
| ---------------------------------------------------------------------- | ----------------------------------------- |
| `components/hover-effect-builder/HoverEffectPresetRow.jsx`             | Preset Select + Customize button          |
| `components/hover-effect-builder/resolveHoverPresetLabel.js`           | Match / “— customized” labels             |
| `components/hover-effect-builder/HoverEffectBuilderAuxiliaryPanel.jsx` | Domain body in aux column                 |
| `components/shell/TakeoverAuxiliaryPanelHost.jsx`                      | Routes `kind: hoverEffectBuilder`         |
| `components/hover-effect-builder/HoverBuilderCustomizePanel.jsx`       | Customize body                            |
| `context/HoverEffectBuilderContext.js`                                 | Selected target, build mode, linked slots |
| `components/hover-effect-builder/hoverBuilderPresets.js`               | Catalog presets + `sourcePresetId` match  |
| `data/animationCatalog.js`                                             | Reads the animation catalog (below)       |
| `styles/takeover/preview/_hover-effect-builder.scss`                   | Builder content chrome                    |

## Animation catalog

`includes/v2/motion/data/animation-catalog.php` is the only definition of the builder's primitives (card treatments, graphic elements, layer animations), its built-in presets (id, label, Pro flag, composition) and the curated Motion menus. PHP reads it through `Modula\V2\Motion\Animation_Catalog`: the `hover.builder` schema enums, the sanitizer, the hover builder policy (`sourcePresetId` fingerprints, Lite locks) and the frontend item classes. The editor reads the generated `generated/modula-animation-catalog.js` (`npm run generate:settings-schemas`). A new preset is one catalog entry. A new primitive is one catalog entry plus its rule in `_hover-v2.scss` and the builder preview stylesheet. `php tests/test-animation-catalog.php` checks the data.

## Shell and controls

The column is editor-shell's [`AuxiliaryPanel`](../../../editor-shell/layout/AuxiliaryPanel.jsx); no hover logic lives in the shell. The builder's controls are `admin-ui` (`Segmented`, `Toggle`, `Range`, `Button`) inside `AdminUiScope`, and its selects are the panel's menu selects (`SelectMenuControl`).

## PHP / navigation

- Hover effect drill does **not** auto-open aux.
- Nested `groupedPaths`: `hover.effectBuilder` (Select), then Overlay, then Cursor.
- Customize sets stack `auxiliaryPanel: { kind: 'hoverEffectBuilder', mode: 'customizeOnly' }` via `setTopFrameAuxiliaryPanel`.

## Data flow

```text
Hover effect drill → preset Select applies hover.builder (+ sourcePresetId)
  → Customize → setTopFrameAuxiliaryPanel(customizeOnly)
  → useTakeoverAuxiliarySync → aux column
  → HoverEffectBuilderAuxiliaryPanel edits hover.builder
  → autosave PATCH
```

## How to extend

**[`../../components/hover-effect-builder/SKILL.md`](../../components/hover-effect-builder/SKILL.md)**

## Related docs

- [04-adding-fields-and-features.md](./04-adding-fields-and-features.md) §G
- [09-live-preview-and-takeover.md](./09-live-preview-and-takeover.md)
- [admin-ui README](../../../admin-ui/README.md)

## Manual test checklist

- None selected → no Customize button; aux closed.
- Non-None preset → Customize opens aux without Presets tab.
- Edit motion → Select / hub summary show “{Preset} — customized”.
- Back from drill closes aux.
