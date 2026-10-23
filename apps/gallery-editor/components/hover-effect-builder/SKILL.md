---
name: modula-hover-effects
description: Add or adjust Hover Effect Builder behavior in Modula v2 settings editor, including presets, layer motion, slot dragging/linking, frontend output classes, and schema persistence (React + PHP + CSS).
---

# Modula — Hover effects (v2 builder)

## When this skill applies

Use this skill when working on hover behavior in:

- `apps/gallery-editor/components/hover-effect-builder/*`
- `apps/gallery-editor/styles/takeover/preview/_hover-effect-builder.scss`
- `apps/frontend-gallery/_hover-v2.scss`
- `apps/gallery-shared/components/*` for markup/class wiring
- `includes/v2/settings/*` and `includes/public/shortcode/*` for persistence/output

Typical tasks:

- add or tune layer entrance animations
- add/edit hover presets
- adjust drag/link behavior for title/caption/social slots
- wire new builder settings end-to-end (schema -> sanitize -> output -> CSS)

## Non-negotiables

- Do not hand-edit generated schema artifacts in `apps/gallery-editor/generated/*`.
- Do not add fallback/legacy migration code unless explicitly requested.
- Keep behavior split: Hover Builder previewer + frontend can show hover effects, general admin gallery preview should not.
- Prefer React state/class/markup control over brittle selector-only hacks.

## Canonical flow for a new hover builder setting

1. Add field in `includes/v2/settings/data/settings-v2-document.php` (`hover_builder` object, defaults, limits/enums).
2. Update defaults in:
   - `includes/v2/settings/class-adapter.php`
   - `includes/admin/cpt/class-modula-cpt-fields-helper.php`
3. Sanitize in `includes/v2/settings/class-sanitizer.php`.
4. If setting affects frontend rendering, map it in `includes/public/shortcode/class-modula-item-data-processor.php` (class/style vars).
5. Use setting in preview card (`HoverEffectBuilderCard.jsx`) and preview styles.
6. Use setting in frontend styles (`_hover-v2.scss`) and/or shared components.
7. Regenerate/build editor assets.

## Key files by concern

- **Builder UI + behavior**
  - `apps/gallery-editor/components/hover-effect-builder/HoverEffectBuilderAuxiliaryPanel.jsx`
  - `apps/gallery-editor/components/hover-effect-builder/HoverEffectBuilderCard.jsx`
  - `apps/gallery-editor/components/hover-effect-builder/HoverImageSlotChip.jsx`
  - `apps/gallery-editor/components/hover-effect-builder/hoverBuilderPresets.js`
  - `apps/gallery-editor/context/HoverEffectBuilderContext.js`

- **Primitives and presets (animation catalog)**
  - `includes/v2/motion/data/animation-catalog.php` (the only definition; PHP and the editor read it)
  - `includes/v2/motion/class-animation-catalog.php`
  - `apps/gallery-editor/data/animationCatalog.js`

- **Preview container/layout**
  - `apps/gallery-editor/components/GalleryTakeoverLivePreview.jsx`
  - `apps/gallery-editor/styles/takeover/preview/_live-preview-region.scss`
  - `apps/gallery-editor/styles/takeover/preview/_hover-effect-builder.scss`

- **Frontend output + rendering**
  - `apps/frontend-gallery/_hover-v2.scss`
  - `apps/gallery-shared/components/GalleryItemMarkup.jsx`
  - `apps/gallery-shared/components/GalleryItem.jsx`
  - `apps/gallery-shared/components/SliderItem.jsx`
  - `apps/gallery-shared/utils/galleryItemViewModel.js`
  - `assets/src/js/utils/buildModulaItemHoverClassNames.js`

- **Schema/persistence**
  - `includes/v2/settings/data/settings-v2-document.php`
  - `includes/v2/settings/class-sanitizer.php`
  - `includes/v2/settings/class-adapter.php`
  - `includes/admin/cpt/class-modula-cpt-fields-helper.php`
  - `includes/public/shortcode/class-modula-item-data-processor.php`

## Hover builder checklist

- New option appears in UI and survives save/reload.
- Preview card reflects the option immediately.
- Frontend matches preview behavior.
- General admin preview does not show hover-builder-only overlays/effects.
- Presets include new setting (if relevant).
- No removed options left in enums/CSS/presets.

## Verification commands

Run from repo root:

```bash
npm run build:gallery-editor
npm run build:frontend-gallery
```

If PHP schema changed:

```bash
php scripts/generate-modula-settings-schemas.php
```
