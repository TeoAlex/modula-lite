# Lightbox, filters, and pagination

Visitor interactions layered on top of layouts.

## Lightbox (Fancybox v6)

| File                                      | Role                                                |
| ----------------------------------------- | --------------------------------------------------- |
| `lightbox/useModulaGalleryLightbox.js`    | Hook: bind click handlers on gallery host           |
| `lightbox/modulaGalleryLightbox.js`       | Host binding and selected-slide resolution          |
| `lightbox/bindModulaLightboxActivation.js` | Click, tap and key activation with the double-tap gate (`doubleClick`); the gallery's binding and Pro album members use it |
| `lightbox/lightboxSessionLifecycle.js`   | First pending action, cancellation, retry and teardown |
| `lightbox/openModulaLightbox.js`         | Lazy Fancybox session and active instance            |
| `lightbox/prepareModulaLightboxV6.js`     | Slide preparation from DOM rows                     |
| `lightbox/buildLightboxV6Opts.js`         | Merge config + per-gallery opts                     |
| `utils/lightboxSettingsToFancyboxOpts.js` | Grouped `lightbox.*` → Fancybox options             |
| `lightbox/openModulaShare.js`             | Social share inside lightbox                        |
| `utils/lightboxSidebarThumbs.js`          | Thumbnail strip                                     |
| `lightbox/_modula-fancybox-v6.scss`       | Fancybox skin (imported from frontend `index.scss`) |

Lightbox runs when `config.lightbox` mode is fancybox or hybrid lightbox-prefer-url (not Go to URL / attachment page). Disabled when `metadata.displayContext === 'settings-editor-preview'`.

Prefer the **lightbox open facade** (`lightbox/lightboxOpenFacade.js`) as the public bind / open-at-root surface. Showcase uses the same shared lightbox settings and facade as other tile layouts — not a Showcase-only click-behavior control.

Mounting and teardown do not fetch the session. First pointer, keyboard, touch,
or deeplink activation loads the session and vendor styles, retaining the first
selected item while concurrent requests share that action. Failed imports can
retry from the gallery's error notice. Close, unbind, or gallery destruction
invalidates pending work; loaded assets remain reusable. Bootstrap imports
these operations through `gallery-shared/runtime` (ADRs 0003 and 0007).

Settings-editor category preview uses a separate runtime: `gallery-editor/lib/modulaLightboxPreviewRuntime.js` ([10](../../../gallery-editor/docs/contributors/10-lightbox-preview-panel.md)).

## Filter bar

`components/FilterBar.jsx` — reads `state.filtering`, dispatches filter changes.

- Client mode: filters items in Redux
- Server mode: triggers RTK Query refetch with `filters` query param

Styling via `GalleryDynamicStyle` + filter settings in grouped schema.

## Pagination

`components/PaginationControls.jsx` + `utils/paginationFromSettings.js`.

Modes (from settings): standard pages, infinite scroll, load-more.

Server pagination: `galleryApi` fetch with `page` / `per_page`; bootstrap includes total counts when available.

Editor preview paginates the **preview catalog** at render time: `previewCatalogPages.js` → `usePreviewCatalogChunks` → `EditorPreviewPageBreakDivider` between page groups. The store holds gallery items only (no fake page-break rows). Visitor galleries use normal `PaginationControls` / server fetch.

## Social share (tile + lightbox)

`utils/socialShareUrls.js` — network URL templates.

`prepareItemData.js` attaches share links per item when `social.enableSocial` and networks configured.

## How to extend

### New lightbox toolbar control

1. Extend `lightboxSettingsToFancyboxOpts.js` / grouped schema in PHP.
2. Wire Fancybox custom button in `buildLightboxV6Opts.js` or `modulaGalleryLightbox.js`.
3. Test non-fancybox modes still bypass hook (`useModulaGalleryLightbox` early exit).

### New filter UI behaviour

1. Update `filteringSlice` if client state shape changes.
2. For server filters, align query params with `modula/v2/gallery/{id}/items` REST handler in PHP.
3. Style tokens in `GalleryDynamicStyle`.

### New pagination mode

1. Add mode to grouped settings + `paginationFromSettings.js`.
2. Handle in `PaginationControls.jsx` and `clientLogic.js` / `galleryApi`.

## Related

- [02-config-and-redux-pipeline.md](./02-config-and-redux-pipeline.md)
- [05-pro-runtime-and-parity.md](./05-pro-runtime-and-parity.md)
