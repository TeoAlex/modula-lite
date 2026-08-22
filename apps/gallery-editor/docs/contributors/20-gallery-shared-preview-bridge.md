# Gallery-shared preview bridge

How the settings-editor **live preview** mounts the same React gallery stack as the public frontend (`apps/gallery-shared/`). Read this when preview behaviour diverges from the visitor site, or when adding layout/runtime features that must work in both contexts.

## Purpose

Takeover preview is not a separate gallery implementation. It reuses `gallery-shared/components/Gallery.jsx`, Redux slices, layouts, lightbox, and `settingsToConfig`. Differences are limited to bootstrap metadata, eager layout loading, and admin-only chrome.

## Key files

| File                                                             | Role                                                    |
| ---------------------------------------------------------------- | ------------------------------------------------------- |
| `utils/takeoverLivePreviewBootstrap.js`                          | Builds gallery JSON from bootstrap query + form values  |
| `gallery-shared/utils/preloadState.js`                           | `buildPreloadedState()` — grouped settings → Redux      |
| `gallery-shared/utils/settingsToConfig.js`                       | Grouped → flat `config` (same as frontend)              |
| `gallery-shared/utils/mergeLegacyJsConfig.js`                    | Pro legacy `jsConfig` bridge when bootstrap includes it |
| `utils/previewEagerGalleryLayouts.js`                            | Eager layout map to avoid Suspense flash in preview     |
| `gallery-shared/context/GalleryPreviewEagerLayoutsContext.js`    | Provider for eager layouts                              |
| `gallery-shared/context/GalleryPreviewCustomGridScaleContext.js` | Custom-grid zoom in preview chrome                      |
| `gallery-shared/context/GalleryPreviewAdminActionsContext.js`    | Item toolbar → metadata/focus/content-block modals      |
| `gallery-shared/utils/resolvePreviewViewport.js`                 | Desktop/tablet/mobile width simulation                  |
| `gallery-shared/utils/editorPreviewPageBreaks.js`                | Fake page breaks for pagination QA in editor            |
| `utils/previewItemsCommit.js`                                    | Merge REST item rows into preview store                 |
| `gallery-shared/utils/applyCoreItemsToPreviewStore.js`           | Low-level store item merge                              |

## Data flow

```text
useGalleryBootstrapQuery (items, legacyJsConfig)
  + form.values (grouped settings)
  → takeoverLivePreviewBootstrap
  → buildPreloadedState({ settings, items, metadata: { displayContext: 'settings-editor-preview' } })
  → createGalleryStore
  → <Gallery /> inside GalleryPreviewEagerLayoutsContext
```

`metadata.displayContext === 'settings-editor-preview'` tells `Gallery.jsx` to **hide visitor chrome** (filter bar, pagination, lightbox, Image Guardian, inView) while still rendering layouts and dynamic styles.

## Eager layouts

Preview registers all layout types up front via `previewEagerGalleryLayouts.js` so switching gallery type in the sidebar does not flash an empty Suspense fallback. Types include: creative, justified, custom, masonry (`grid`), slider, story, uniform, video, bnb, parallax-masonry, polaroid.

Frontend bundle uses lazy `getLayoutLoader()` only; preview may pass `EagerLayout` from context.

## Layout CSS (preview)

Takeover preview does **not** duplicate layout SCSS in `preview-critical`. PHP enqueues the same frontend gallery stylesheet the visitor bootstrap chunk compiles from `apps/frontend-gallery/index.scss`:

- Handle: `modula-gallery-preview-front`
- File: `assets/css/front/modula-gallery-bootstrap.modula-gallery.css` (fallback: thin `modula-gallery.css` if bootstrap CSS is missing from build)
- Enqueued in [`includes/v2/admin/class-settings-editor-metabox.php`](../../../../includes/v2/admin/class-settings-editor-metabox.php)

After the loader/bootstrap webpack split, `modula-gallery.css` is only the pending shell (`loader.scss`). Preview needs the bootstrap CSS chunk or layout types (uniform grid, story, bnb, parallax masonry, content blocks) render unstyled.

The preview shell uses `modula-gallery-initialized` so bootstrap rules that hide `.modula-gallery` until init do not blank the editor.

## Preview-only vs visitor runtime

| Feature                                | Visitor (`frontend-gallery`) | Settings-editor preview                      |
| -------------------------------------- | ---------------------------- | -------------------------------------------- |
| Filter bar / pagination                | On when settings enable      | Off (`hideVisitorChrome`)                    |
| Fancybox lightbox                      | `useModulaGalleryLightbox`   | Disabled in preview                          |
| Image Guardian / deeplink / zoom attrs | `useGalleryProRuntime`       | Partial (zoom attrs may apply; guardian off) |
| Admin item toolbar                     | —                            | `GalleryPreviewItemAdminToolbar`             |
| Viewport width                         | Real container               | `resolvePreviewViewport` + chrome dropdown   |
| Page-break dividers                    | —                            | `EditorPreviewPageBreakDivider`              |

Category lightbox preview ([10-lightbox-preview-panel.md](./10-lightbox-preview-panel.md)) is separate: Fancybox in the sidebar category, not the main preview column.

## Video and embedded items

- `layouts/VideoLayout.jsx` + `video/*` — playlist player, YouTube/Vimeo APIs
- `components/EmbeddedGalleryItem.jsx` — non-image rows (content blocks, imports)
- Settings-editor upload/import: `TakeoverImageUploader`, extension import modals → `previewItemsCommit`

## Parity with frontend

When changing how settings affect the gallery UI:

1. Update `settingsToConfig.js` (and parity matrix: [`frontend-settings-parity-matrix.md`](../../../gallery-shared/docs/frontend-settings-parity-matrix.md)).
2. Verify **metabox/takeover preview** and **frontend** with the same gallery post.
3. If the change is layout-specific, check the layout file under `gallery-shared/layouts/`.

Frontend docs: [`.cursor/docs/frontend-gallery/README.md`](../../../frontend-gallery/docs/contributors/README.md).

## How to extend

### New layout type (schema + preview + frontend)

1. Add layout component under `gallery-shared/layouts/`.
2. Register in `gallery-shared/layouts/index.js` (`LAYOUT_LOADERS`).
3. Add eager import in `previewEagerGalleryLayouts.js`.
4. Map settings in `settingsToConfig.js` + PHP v2 document.
5. Regenerate settings schemas; smoke preview type switch + frontend shortcode.

### New preview admin action on items

1. Extend `GalleryPreviewAdminActionsContext` / `usePreviewItemAdminActions.js`.
2. Wire modal state in `usePreviewItemModals.js` ([12](./12-preview-item-modals.md)).
3. Persist via `galleryUploadApi` + `previewItemsCommit`.

## Related docs

- [09-live-preview-and-takeover.md](./09-live-preview-and-takeover.md) — takeover shell and controller
- [12-preview-item-modals.md](./12-preview-item-modals.md) — item edit modals
- [18-hover-effect-builder.md](./18-hover-effect-builder.md) — hover CSS classes on items
