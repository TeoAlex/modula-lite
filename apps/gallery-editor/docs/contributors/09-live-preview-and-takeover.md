# Live preview and takeover

Takeover mode renders a **live gallery preview** beside the settings sidebar using `gallery-shared` components and a **Redux preview store** fed by bootstrap data and form settings.

## Purpose

Users edit grouped settings on the left; the right column shows the gallery as visitors would see it, with admin overlays (reorder, bulk edit, item actions, uploads).

## Key files

| File                                                          | Role                                                                                           |
| ------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| `components/shell/GalleryTakeoverShell.jsx`               | Layout: `GallerySidebarRail` + `SettingsPanel`, auxiliary column, preview column               |
| `components/GalleryTakeoverLivePreview.jsx`                   | Mounts `Gallery`, chrome, modals, Redux `Provider`                                             |
| `components/preview/GalleryPreviewCanvasToolbar.jsx`          | Canvas toolbar: Add split; Pro adds Sort, Bulk edit, Select multiple; hosts `ExtensionImportHostProvider` and the folder / ZIP / extension import modals |
| `hooks/useGalleryTakeoverLivePreviewController.js`            | Orchestrates store, items save part, modals, admin actions                                     |
| `hooks/takeover-live-preview/useTakeoverPreviewStore.js`      | Redux store for preview items + config; hydrates the catalog on open and on a bootstrap refetch, never over unsaved items |
| `hooks/takeover-live-preview/useGalleryItemsSavePart.js`      | The `items` part of the editor save session: catalog + sort mode, stored on Save; queue guard for item writes an older Pro still queues |
| `utils/galleryItemsSaveBaseline.js`                           | What the items part compares and sends (the `save-merged-items` payload and the sort mode)     |
| `utils/previewSortingMode.js`                                 | The working sort mode in the preview store's gallery metadata                                  |
| `utils/previewItemsLayoutFingerprint.js`                      | Catalog fingerprint: skips a hydration when a fetched catalog matches the store                |
| `hooks/takeover-live-preview/usePreviewItemModals.js`         | Metadata / focus / content-block modal state                                                   |
| `hooks/takeover-live-preview/usePreviewItemAdminActions.js`   | Save handlers for item-level edits; removal with a history step and an Undo toast              |
| `components/preview/selection-grid/GallerySelectionGrid.jsx`  | Selection mode: editor-shell's `SelectionGrid` fed with the images, in place of the preview    |
| `utils/previewItemsCommit.js`                                 | Patch/remove items in preview store after REST success                                         |
| `hooks/useInvalidateGalleryBootstrap.js`                      | Standard bootstrap cache invalidation                                                          |
| `query/useGalleryBootstrapQuery.js`                           | `GET modula/v2/gallery/{id}/bootstrap?context=settings_editor`                                 |

## Data flow

```text
bootstrap (items) + groupedSettings (form.values)
  → useTakeoverPreviewStore (Redux: the working catalog)
  → gallery-shared Gallery (layout from general.type + settings)
  → layout, lock, page move, repack, reorder, sort mode, content block edit
  → preview store only (an unsaved change of the `items` part)
  → Save / Cmd+S → save-merged-items (catalog), then set-gallery-sorting (sort mode)
```

The items part's baseline is the stored catalog and sort mode; "unsaved" means the `save-merged-items` payload or the sort mode differs from it, so undoing back to the save point reads saved. A save does not touch the store or the bootstrap cache: it never re-hydrates the canvas or cancels a gesture. A Custom grid drag or resize writes the store only on release, so a save mid-gesture stores the state before it.

Removal (tile toolbar, Image panel, Bulk edit row), bulk edit and bulk removal, image focus (Apply, Reset, letterbox to all), the Fit-grid and gallery-type focus clears, Add → content block and the template seed change the preview store only (explicit-save ticket 04). A Fit-grid focus clear on open is derived (`commitDerivedItems`): the layout ignores the focus. The canvas's empty state, hover sample and lightbox preview read the store's catalog, not the bootstrap.

Adding images (Media library, Upload files) and replacing an image change the preview store only too (explicit-save ticket 11). An upload sends the file to the Media Library at once. The server still builds the new rows: `GET modula/v2/gallery/{id}/item-rows` returns, per attachment, the row `add-images` would store (`modula_image_properties`, Custom grid default spans for the form's working type and columns) and the item the bootstrap would show, and stores nothing. `utils/galleryItemRowsCommit.js` inserts the items at the insert position (skipping images already there) or merges a row into the replaced tile, and commits one history step; a failed route call shows the error toast and changes nothing.

Some item writes still run on their own through the takeover queue: the folder/ZIP/Instagram/content-galleries imports, the Pro video flows and watermark (explicit-save ticket 12). Item metadata from the Image panel is a store change like a bulk edit (`useGalleryItemMetadataEdits`). The items part registers a queue guard: before such a write it stores unsaved items (so the server's rows match the canvas for index-based writes), and after it adopts the store as the stored catalog and patches the bootstrap cache. Title and status writes skip the guard. An edit made while such a write is in flight is adopted as saved with it.

Settings changes (form) re-render preview via `groupedSettings` prop — no separate preview settings fetch.

Preview uses the same `gallery-shared` stack as the public frontend. See [20-gallery-shared-preview-bridge.md](./20-gallery-shared-preview-bridge.md) for `displayContext`, eager layouts, and parity with [`apps/frontend-gallery`](../../../frontend-gallery/docs/contributors/README.md).

## How to extend

### New preview toolbar action

1. Add control to `GalleryPreviewCanvasToolbar.jsx` (or child).
2. If it opens a modal/panel: use existing context (`BulkEditContext`, auxiliary panel, or local state in controller).
3. If it mutates items: change the preview store (`previewItemsCommit` / `commitPreviewCatalog`); the items part stores it on Save. A change derived from the stored catalog rather than made by the author goes through `PreviewItemsPartContext`'s `commitDerivedItems`.

### New preview-only overlay

1. Mount from `GalleryTakeoverLivePreview.jsx` inside Redux provider.
2. Read settings from `groupedSettings` prop or form context; read items from preview store selector.

### Custom grid zoom

`GalleryPreviewCustomGridScaleContext` (`gallery-shared`; the toolbar zoom control is gone, so the scale stays at its default of 1) — custom-grid drag/resize changes the preview store on release, like other preview item changes; the editor save stores it. Bootstrap rehydration skips `items` while the items part has unsaved changes, so RGL layout is not overwritten mid-edit.

## Related docs

- [08-form-state-save-and-undo.md](./08-form-state-save-and-undo.md) — the editor save session, its parts and the recovery copy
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
