# Live preview and takeover

Takeover mode renders a **live gallery preview** beside the settings sidebar using `gallery-shared` components and a **Redux preview store** fed by bootstrap data and form settings.

## Purpose

Users edit grouped settings on the left; the right column shows the gallery as visitors would see it, with admin overlays (reorder, bulk edit, item actions, uploads).

## Key files

| File                                                          | Role                                                                                           |
| ------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| `components/shell/GalleryTakeoverShell.jsx`               | Layout: `GallerySidebarRail` + `SettingsPanel`, auxiliary column, preview column               |
| `components/GalleryTakeoverLivePreview.jsx`                   | Mounts `Gallery`, chrome, modals, Redux `Provider`                                             |
| `components/GalleryTakeoverPreviewChrome.jsx`                 | Toolbar: Add New, reorder, bulk edit, zoom, upload status; hosts `ExtensionImportHostProvider` |
| `hooks/useGalleryTakeoverLivePreviewController.js`            | Orchestrates store, persist, modals, upload zones, admin actions                               |
| `hooks/takeover-live-preview/useTakeoverPreviewStore.js`      | Redux store for preview items + config                                                         |
| `hooks/takeover-live-preview/usePreviewPersistCoordinator.js` | Debounced item persist (incl. custom-grid layout), bootstrap invalidation, hydration guard     |
| `hooks/takeover-live-preview/usePreviewUploadDropZones.js`    | Drag-drop upload into preview                                                                  |
| `utils/previewItemsLayoutFingerprint.js`                      | Layout fingerprint for persist race detection                                                  |
| `hooks/takeover-live-preview/usePreviewItemModals.js`         | Metadata / focus / content-block modal state                                                   |
| `hooks/takeover-live-preview/usePreviewItemAdminActions.js`   | Save handlers for item-level edits; removal with a history step and an Undo toast              |
| `components/preview/selection-grid/GallerySelectionGrid.jsx`  | Selection mode: checkbox thumbnails in place of the preview                                    |
| `utils/previewItemsCommit.js`                                 | Patch/remove items in preview store after REST success                                         |
| `hooks/useInvalidateGalleryBootstrap.js`                      | Standard bootstrap cache invalidation                                                          |
| `query/useGalleryBootstrapQuery.js`                           | `GET modula/v2/gallery/{id}/bootstrap?context=settings_editor`                                 |

## Data flow

```text
bootstrap (items) + groupedSettings (form.values)
  → useTakeoverPreviewStore (Redux)
  → gallery-shared Gallery (layout from general.type + settings)
  → user action (upload, metadata, reorder)
  → galleryUploadApi / patch-image-by-index
  → previewItemsCommit + invalidateBootstrap
```

Settings changes (form) re-render preview via `groupedSettings` prop — no separate preview settings fetch.

Preview uses the same `gallery-shared` stack as the public frontend. See [20-gallery-shared-preview-bridge.md](./20-gallery-shared-preview-bridge.md) for `displayContext`, eager layouts, and parity with [`apps/frontend-gallery`](../../../frontend-gallery/docs/contributors/README.md).

## How to extend

### New preview toolbar action

1. Add control to `GalleryTakeoverPreviewChrome.jsx` (or child).
2. If it opens a modal/panel: use existing context (`BulkEditContext`, auxiliary panel, or local state in controller).
3. If it mutates items: call `galleryUploadApi` helpers + `runPersistTaskWithDeferredRefresh` + `previewItemsCommit`.

### New preview-only overlay

1. Mount from `GalleryTakeoverLivePreview.jsx` inside Redux provider.
2. Read settings from `groupedSettings` prop or form context; read items from preview store selector.

### Custom grid zoom

`PreviewCustomGridZoomControls.jsx` + `GalleryPreviewCustomGridScaleContext` — custom-grid drag/resize persists via the same debounced `schedulePersistPreviewItems` path as other preview item changes (`PREVIEW_PERSIST_MIN_INTERVAL_MS`, default 1200ms). Bootstrap rehydration skips `items` while persist is dirty or in flight so RGL layout is not overwritten mid-edit.

## Related docs

- [08-form-state-save-and-undo.md](./08-form-state-save-and-undo.md) — settings autosave (separate from item persist)
- [12-preview-item-modals.md](./12-preview-item-modals.md)
- [13-bulk-edit-and-gallery-reorder.md](./13-bulk-edit-and-gallery-reorder.md)
- [16-folder-and-zip-import.md](./16-folder-and-zip-import.md)

## Manual test checklist

- [ ] Preview updates when changing layout/type settings
- [ ] Custom grid: drag layout auto-saves (footer Saving/Saved); rapid drags do not jump back
- [ ] Viewport switch (desktop/tablet/mobile) affects responsive preview
- [ ] Empty gallery shows "No images yet"; Add images runs the toolbar's primary Add
- [ ] Tile hover shows the visitor's hover effect for the current, unsaved settings (Darken on hover with its Dim color, zoom, the preset's slots, the cursor); the editor adds no shade, and zoom leaves the selection outline and trash unscaled
- [ ] Tile trash (hover or Tab focus) removes the image; the toast's Undo puts it back in place; header Undo/Redo and History list "Remove image"
- [ ] Select multiple shows the thumbnail grid; Space toggles, Shift+click selects a range; Select all, Clear and Bulk edit (N) in the toolbar
