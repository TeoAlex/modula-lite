# Gallery-shared preview bridge

How the settings-editor **live preview** mounts the same React gallery stack as the public frontend (`apps/gallery-shared/`). Read this when preview behaviour diverges from the visitor site, or when adding layout/runtime features that must work in both contexts.

## Public import surface

Apps must not import deep paths under `gallery-shared/`. Use:

| Entry                    | Consumers          | Role                                                                                                                                                                                                                                                                   |
| ------------------------ | ------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `gallery-shared/runtime` | `frontend-gallery` | Visitor bootstrap: `Gallery`, store, data loader, layout registry loader, lightbox session                                                                                                                                                                             |
| `gallery-shared/preview` | `gallery-editor`   | Settings-editor preview: canvas mount, preview store factory, preview catalog commit, layout policy. Remaining leaf `export *` (filter CSS, lightbox category preview, content-block helpers, identity, custom-grid, templates, social icons) stay until a later spec. |
| `gallery-shared/preview` | Albums editor (Pro) | Layout policy on album grouped settings writes, and custom-grid layout math on the albums editor canvas (ADR 0017). Does not mount `Gallery`, `createPreviewStore`, or `CustomGridLayout`. Source is in Pro (ADR 0012). |

See ADR 0007 and ADR 0008. Internal `gallery-shared` code keeps relative imports.

The Freeform editor consumes `FreeformLayout`, `FreeformSurface`, `constrainFreeformPlacement`, `InteractionGridGuide`, occurrence/composition/stacking helpers and the shared drag-cancel selector through `gallery-shared/preview`. Its pointer gestures and item-sidebar stacking controls remain in the editor app; the visitor paints the shared surface. The preview admin-actions value publishes the current preview viewport so sidebar commands respect desktop-only authoring. The shared surface owns automatic tablet/mobile paint without persisting preview state.

## Remaining public leaves (on purpose)

After the preview store factory, preview catalog commit, and layout policy cutover, the barrel still re-exports leaves that later specs should migrate (do not treat these as the settings-editor preview interface):

- Filter bar CSS and model (`buildFilterBarDynamicCss`, `filterBarModel`, `filterImageUsageCounts`)
- Lightbox category preview (`collectGalleryImageRowsForLightboxPreview`, `buildLightboxPreviewSlides`, `lightboxSettingsToFancyboxOpts`, live patch, open-facade session)
- Content-block helpers (contrast, background, layout)
- Canvas mount: `Gallery`, eager layouts, preview contexts
- Gallery-item identity, embedded kinds, video model, custom-grid packer/scale, uniform-grid columns/tile aspect (crop hints), pagination CSS, social icon SVGs, template definitions, `DEFAULT_GALLERY_TYPE`

Width clamp, type-flag helpers, polaroid constants, image-focus support, caption-placement helpers, slice actions, `createGalleryStore`, `buildPreloadedState`, and the items-only catalog write are **not** public on this barrel; ask layout policy or the four preview operations instead.

## Purpose

Takeover preview is not a separate gallery implementation. It reuses `gallery-shared/components/Gallery.jsx`, Redux slices, layouts, lightbox, and `settingsToConfig`. Differences are limited to bootstrap metadata, eager layout loading, and admin-only chrome.

## Key files

| File                                                             | Role                                                     |
| ---------------------------------------------------------------- | -------------------------------------------------------- |
| `gallery-shared/utils/previewStoreFactory.js`                    | `createPreviewStore` / `updatePreviewStore`              |
| `gallery-shared/utils/commitPreviewCatalog.js`                   | Preview catalog commit (items + pagination totals)       |
| `gallery-shared/utils/getLayoutPolicy.js`                        | Layout policy query                                      |
| `utils/takeoverLivePreviewBootstrap.js`                          | Editor normalize + host hydrate/merge on the factory     |
| `gallery-shared/utils/preloadState.js`                           | `buildPreloadedState()` — grouped settings → Redux       |
| `gallery-shared/utils/settingsToConfig.js`                       | Grouped → flat `config` (same as frontend)               |
| `gallery-shared/utils/mergeLegacyJsConfig.js`                    | Pro legacy `jsConfig` bridge when bootstrap includes it  |
| `gallery-shared/layouts/eagerLayouts.js`                         | Sync layout map for preview (pairs with lazy registry)   |
| `gallery-shared/context/GalleryPreviewEagerLayoutsContext.js`    | Provider for eager layouts                               |
| `gallery-shared/context/GalleryPreviewCustomGridScaleContext.js` | Custom-grid zoom in preview chrome                       |
| `gallery-shared/context/GalleryPreviewAdminActionsContext.js`    | Item toolbar → metadata/focus/content-block modals       |
| `gallery-shared/context/GalleryPreviewHoverTileContext.js`       | Live hover classes + tile vars for the preview tiles     |
| `gallery-shared/utils/resolvePreviewViewport.js`                 | Desktop/tablet/mobile width simulation                   |
| `gallery-shared/utils/previewCatalogPages.js`                    | Page groups for preview pagination (render-time only)    |
| `gallery-shared/hooks/usePreviewCatalogChunks.js`                | Layout hook: catalog → page chunks                       |
| `gallery-shared/components/EditorPreviewPageBreakDivider.jsx`    | Visual “next page” divider between chunks (preview only) |
| `utils/previewItemsCommit.js`                                    | Merge REST item rows into preview store                  |
| `gallery-shared/utils/applyCoreItemsToPreviewStore.js`           | Low-level item write behind catalog commit               |

## Data flow

```text
useGalleryBootstrapQuery (items, legacyJsConfig)
  + form.values (grouped settings, normalized in the gallery editor)
  → createPreviewStore / updatePreviewStore / commitPreviewCatalog
  → <Gallery /> inside GalleryPreviewEagerLayoutsContext (value from eagerLayouts.js)
```

`metadata.displayContext === 'settings-editor-preview'` tells `Gallery.jsx` to **hide visitor chrome** (filter bar, pagination, lightbox, Image Guardian, inView) while still rendering layouts and dynamic styles.

The Redux **preview catalog** holds gallery items only. Pagination boundaries are **not** fake rows in the store — layouts call `usePreviewCatalogChunks()` and paint `EditorPreviewPageBreakDivider` between page groups when preview pagination is enabled.

## Eager layouts

Preview registers all layout types up front via `gallery-shared/layouts/eagerLayouts.js` (see ADR 0002; preview bridge: ADR 0006) so switching gallery type in the sidebar does not flash an empty Suspense fallback. Keys come from `gallery-shared/layouts/layoutTypes.js` (`GALLERY_LAYOUT_TYPES`) — same list as lazy `layouts/index.js`.

Frontend bundle uses lazy `getLayoutLoader()` only; preview extends `EAGER_LAYOUTS` with its `FreeformEditorLayout` and passes that map through `GalleryPreviewEagerLayoutsContext` from `GalleryTakeoverLivePreview.jsx`.

## Layout CSS (preview)

Takeover preview does **not** duplicate layout SCSS in `preview-critical`. PHP enqueues the same frontend gallery stylesheet the visitor bootstrap chunk compiles from `apps/frontend-gallery/index.scss`:

- Handle: `modula-gallery-preview-front`
- File: `assets/css/front/modula-gallery-bootstrap.modula-gallery.css` (fallback: thin `modula-gallery.css` if bootstrap CSS is missing from build)
- Enqueued in [`includes/v2/admin/class-settings-editor-metabox.php`](../../../../includes/v2/admin/class-settings-editor-metabox.php)

After the loader/bootstrap webpack split, `modula-gallery.css` is only the pending shell (`loader.scss`). Preview needs the bootstrap CSS chunk or layout types (uniform grid, story, bnb, parallax masonry, content blocks) render unstyled.

The preview shell uses `modula-gallery-initialized` so bootstrap rules that hide `.modula-gallery` until init do not blank the editor.

## Preview-only vs visitor runtime

| Feature                                | Visitor (`frontend-gallery`) | Settings-editor preview                                                           |
| -------------------------------------- | ---------------------------- | --------------------------------------------------------------------------------- |
| Filter bar / pagination                | On when settings enable      | Off (`hideVisitorChrome`)                                                         |
| Fancybox lightbox                      | `useModulaGalleryLightbox`   | Disabled in preview                                                               |
| Image Guardian / deeplink / zoom attrs | `useGalleryProRuntime`       | Partial (zoom attrs may apply; guardian off)                                      |
| Admin item toolbar                     | —                            | `GalleryPreviewItemAdminToolbar`                                                  |
| Tile hover effect                      | PHP `item_classes` + vars    | Live from the form: `buildPreviewHoverTile` → `GalleryPreviewHoverTileContext`    |
| Tile hover cursor                      | Tile link cursor             | `--modula-preview-tile-cursor` on the select hit (`buildPreviewTileCursorCss`)    |
| Viewport width                         | Real container               | `resolvePreviewViewport` + chrome dropdown                                        |
| Page-break dividers                    | —                            | Render-time chunks via `previewCatalogPages.js` + `EditorPreviewPageBreakDivider` |

Category lightbox preview ([10-lightbox-preview-panel.md](./10-lightbox-preview-panel.md)) is separate: Fancybox in the sidebar category, not the main preview column.

## Video and embedded items

- `layouts/VideoLayout.jsx` + `video/*` — playlist player, YouTube/Vimeo APIs
- `components/EmbeddedGalleryItem.jsx` — non-image rows (content blocks, imports)
- Settings-editor upload/import: Add media dialog (`uploadBrowserImageFilesToMediaLibrary`, then `utils/galleryItemRowsCommit.js` puts the item-rows route's items in the store), extension import modals → `previewItemsCommit`

## Parity with frontend

When changing how settings affect the gallery UI:

1. Update `settingsToConfig.js` (and parity matrix: [`frontend-settings-parity-matrix.md`](../../../gallery-shared/docs/frontend-settings-parity-matrix.md)).
2. Verify **takeover preview** and **frontend** with the same gallery post.
3. If the change is layout-specific, check the layout file under `gallery-shared/layouts/`.

Frontend docs: [`.cursor/docs/frontend-gallery/README.md`](../../../frontend-gallery/docs/contributors/README.md).

## How to extend

### New layout type (schema + preview + frontend)

1. Add layout component under `gallery-shared/layouts/`.
2. Register lazy loader in `gallery-shared/layouts/index.js` and sync component in `gallery-shared/layouts/eagerLayouts.js` (both validated against `layoutTypes.js`).
3. Map settings in `settingsToConfig.js` + PHP v2 document.
4. Regenerate settings schemas; smoke preview type switch + frontend shortcode.

### New preview admin action on items

1. Extend `GalleryPreviewAdminActionsContext` / `usePreviewItemAdminActions.js`.
2. Wire modal state in `usePreviewItemModals.js` ([12](./12-preview-item-modals.md)).
3. Persist via `galleryUploadApi` + `previewItemsCommit`.

## Related docs

- [09-live-preview-and-takeover.md](./09-live-preview-and-takeover.md) — takeover shell and controller
- [12-preview-item-modals.md](./12-preview-item-modals.md) — item edit modals
- [18-hover-effect-builder.md](./18-hover-effect-builder.md) — hover CSS classes on items
- [ADR 0002 — layout registry lazy vs eager](../../../../docs/adr/0002-layout-registry-lazy-vs-eager-split.md)
- [ADR 0006 — settings-editor preview bridge](../../../../docs/adr/0006-settings-editor-preview-bridge.md)
- [ADR 0007 — public gallery-shared interface](../../../../docs/adr/0007-gallery-shared-public-interface.md)
- [ADR 0008 — preview public operations](../../../../docs/adr/0008-preview-public-operations.md)
