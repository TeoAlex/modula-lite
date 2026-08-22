# Lightbox preview panel

When the user opens the **Lightbox** settings category in takeover, an **embedded Fancybox preview** opens inside the preview column so lightbox options update in real time.

## Purpose

Avoid leaving the editor to test lightbox behaviour. Settings map to Fancybox options via shared utilities; cosmetic changes patch in place, structural changes trigger a controlled reopen.

## Key files

| File                                                                | Role                                                             |
| ------------------------------------------------------------------- | ---------------------------------------------------------------- |
| `components/lightbox-preview/LightboxPreviewPanel.jsx`              | Auto-open, live patch, structural reopen logic                   |
| `components/lightbox-preview/LightboxPreviewPanelLazy.jsx`          | Lazy boundary — loads runtime only when Lightbox category active |
| `components/lightbox-preview/LightboxPreviewFallback.jsx`           | Placeholder while runtime loads                                  |
| `lib/modulaLightboxPreviewRuntime.js`                               | Editor-scoped open/close/patch helpers                           |
| `gallery-shared/utils/lightboxSettingsToFancyboxOpts.js`            | Settings → Fancybox opts + preview helpers                       |
| `gallery-shared/utils/buildLightboxPreviewSlides.js`                | Slides from bootstrap items                                      |
| `gallery-shared/utils/collectGalleryImageRowsForLightboxPreview.js` | Image rows for slide builder                                     |
| `gallery-shared/lightbox/lightboxPreviewLivePatch.js`               | Structural vs cosmetic change detection                          |

## Data flow

```text
items (bootstrap) + groupedSettings.lightbox.*
  → buildLightboxPreviewSlides + lightboxSettingsToFancyboxOpts
  → openModulaLightboxPreview (scoped to preview host)
  → setting change
      → if structural signature changed: close + debounced reopen
      → else: applyModulaLightboxPreviewPatch
```

## Gating

- **`openOn`** setting + **`previewViewport`** — `isLightboxOpenAllowedOnPreviewViewport` may suppress open on tablet/mobile.
- Panel mounts only when Lightbox category is selected (lazy wrapper).

## How to extend

1. New lightbox setting that affects Fancybox config: ensure it is mapped in `lightboxSettingsToFancyboxOpts.js` (gallery-shared).
2. If change requires new DOM/slide shape: add to **structural signature** in `getLightboxPreviewStructuralSignature` so panel reopens cleanly.
3. Editor-only preview styling: `lightboxPreviewDynamicStyles`, `lightboxPreviewBackgroundColor` helpers in gallery-shared.

## Related docs

- [09-live-preview-and-takeover.md](./09-live-preview-and-takeover.md)
- [07-upsells-and-pro-gating.md](./07-upsells-and-pro-gating.md) — lightbox Lite upsells on hub fields

## Manual test checklist

- [ ] Open Lightbox category → preview opens automatically
- [ ] Toggle toolbar/thumbs/caption options → visible without full page reload
- [ ] Change slide-affecting setting → preview reopens without stuck instance
- [ ] Switch away from Lightbox category → preview closes
- [ ] Tablet/mobile viewport respects `openOn` setting
