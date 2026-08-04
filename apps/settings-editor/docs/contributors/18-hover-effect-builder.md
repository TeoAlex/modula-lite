# Hover effect builder

Takeover **Interaction** hub opens a composable hover builder: preview card with slot DnD, middle-column presets/customize panel, persisted under **`hover.builder.*`** in grouped settings.

## Purpose

Replace legacy preset-only hover with a builder (card treatment, per-slot entrance motion, linked overlays). Preview shows hover on selected item; frontend output uses shared gallery-shared markup and `_hover-v2.scss`.

## Key files (settings editor)

| File | Role |
|------|------|
| `components/hover-effect-builder/HoverEffectBuilderCard.jsx` | In-preview card, slot chips, target selection |
| `components/hover-effect-builder/HoverEffectBuilderAuxiliaryPanel.jsx` | Middle column when category aux is `hoverEffectBuilder` |
| `components/hover-effect-builder/HoverBuilderPresetsPanel.jsx` | Preset picker |
| `components/hover-effect-builder/HoverBuilderCustomizePanel.jsx` | Customize tab container |
| `components/hover-effect-builder/HoverBuilderMotionSection.jsx` | Per-slot motion controls |
| `context/HoverEffectBuilderContext.js` | Selected target, build mode, linked slots |
| `components/hover-effect-builder/hoverBuilderPresets.js` | Preset definitions |
| `components/hover-effect-builder/hoverBuilderUtils.js` | Shared helpers |
| `styles/takeover/preview/_hover-effect-builder.scss` | Builder preview chrome |

## PHP / navigation

- Category **`interaction`** (or Hover hub) may set `auxiliaryPanel: { kind: 'hoverEffectBuilder' }` in `settings-v2-editor-navigation.php`.
- Builder fields live under `hover` group in `settings-v2-document.php` (`hover.builder.*`).

## Data flow

```text
form.values.hover.*
  → HoverEffectBuilderContext (selected item in preview)
  → auxiliary panel edits builder JSON
  → settings PATCH (autosave)
  → preview card + gallery-shared hover classes on item
```

Frontend rendering and CSS are **not** settings-editor-only — see gallery-shared and `apps/frontend-gallery/_hover-v2.scss`.

## How to extend

**Do not implement deep hover behaviour here.** Follow the dedicated skill:

**[`../../components/hover-effect-builder/SKILL.md`](../../components/hover-effect-builder/SKILL.md)**

That skill covers:

- preset JSON shape and application
- slot drag/link rules
- schema → sanitizer → public output
- frontend SCSS conventions

Settings-editor changes are usually: new builder control in auxiliary panel, new field in v2 document, or preview card UX.

## Related docs

- [04-adding-fields-and-features.md](./04-adding-fields-and-features.md) §G
- [09-live-preview-and-takeover.md](./09-live-preview-and-takeover.md)
- [08-form-state-save-and-undo.md](./08-form-state-save-and-undo.md)

## Manual test checklist

- [ ] Open Interaction hub → aux panel + preview card appear
- [ ] Select preview item → edit slots → hover preview updates
- [ ] Apply preset → form values + preview sync
- [ ] Save → reload editor → builder state restored
- [ ] General gallery preview (non-builder) does not show builder-only effects
