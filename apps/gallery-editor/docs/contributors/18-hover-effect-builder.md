# Hover effect builder

The Motion tab's **Hover** menu (`motion.hover`, Motion ticket 03) lists the catalog's hover presets, with the recommendation for the gallery type first; **Customize** under it opens the builder in the auxiliary column (customize-only — no Presets tab), starting from the preset the choice plays. Darken on hover, Overlay and Cursor sit in the same hub.

## Purpose

Composable hover (card treatment, per-slot entrance motion). Frontend output uses gallery-shared markup and `_hover-v2.scss`.

## Key files (settings editor)

| File                                                                   | Role                                      |
| ---------------------------------------------------------------------- | ----------------------------------------- |
| `components/field/kinds/motionChoiceKind.jsx`                          | Motion Hover menu + Customize button      |
| `logic/motionChoice.js`                                                | Menu options, choice ↔ builder rules      |
| `hooks/useMotionHoverChoiceSync.js`                                    | Builder edits move the hover choice       |
| `components/hover-effect-builder/useHoverBuilderPanel.js`              | Opens / closes the builder column         |
| `components/hover-effect-builder/HoverEffectPresetRow.jsx`             | Old preset Select (no longer placed)      |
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

- The Motion hub places `motion.hover` (kind `motionChoice`); it is also the home of `hover.builder` (`logic/settingsStructureHomes.js`). The menu does **not** auto-open aux.
- Customize opens the takeover's auxiliary column (`useHoverBuilderPanel`); the metabox editor sets the stack's `auxiliaryPanel: { kind: 'hoverEffectBuilder' }` via `setTopFrameAuxiliaryPanel`.

## Data flow

`motion.hover` is the stored choice; `hover.builder` the composition. Until the preview and the frontend play the choice themselves (Motion ticket 05), a choice that plays a preset writes it into the builder.

```text
Hover menu → motion.hover; its coupling applies the preset to hover.builder (+ sourcePresetId)
  → Customize → the builder column (seeded with the preset the choice plays)
  → HoverEffectBuilderAuxiliaryPanel edits hover.builder
  → useMotionHoverChoiceSync: motion.hover becomes Custom (or the preset the builder now plays)
  → autosave PATCH (PHP applies the same rule to builder-only saves)
```

## How to extend

**[`../../components/hover-effect-builder/SKILL.md`](../../components/hover-effect-builder/SKILL.md)**

## Related docs

- [04-adding-fields-and-features.md](./04-adding-fields-and-features.md) §G
- [09-live-preview-and-takeover.md](./09-live-preview-and-takeover.md)
- [admin-ui README](../../../admin-ui/README.md)

## Manual test checklist

- Hover plays None → no Customize button; aux closed.
- Any other preset, or Custom → Customize opens aux without Presets tab, starting from that preset.
- Edit motion in the builder → the Hover menu shows Custom.
- A new Hover choice, or leaving the Motion tab, closes aux.
