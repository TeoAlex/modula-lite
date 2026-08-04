# Preview item modals

Per-item editing in takeover preview: **image metadata**, **focus point**, and **content block** styling. Modals open from preview item actions; saves go through upload REST endpoints and merge back into the Redux preview store.

## Purpose

Gallery items have data beyond grouped settings (title, caption, alt, video URL, focal point, content-block HTML). These modals edit item payloads without leaving takeover.

## Key files

| File                                                          | Role                                                                                                     |
| ------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| `hooks/takeover-live-preview/usePreviewItemModals.js`         | Modal open state; `closeMetaModal` restores focus to the trigger                                         |
| `hooks/useModalEscapeKey.js`                                  | Shared Escape handler for custom overlays                                                                |
| `hooks/useFocusReturn.js`                                     | Save/restore `document.activeElement` for modal triggers                                                 |
| `hooks/takeover-live-preview/usePreviewItemAdminActions.js`   | Save handlers wiring persist + store merge                                                               |
| `components/ImageMetadataModal.jsx`                           | Re-export of `gallery-item-edit-modal/GalleryItemEditModal.jsx` (images + content blocks)                |
| `components/gallery-item-edit-modal/GalleryItemEditModal.jsx` | Unified modal: metadata tabs, video, AI alt (`useModulaAiGenerateTitleMutation`), content-block sections |
| `form/useImageMetadataForm.js`                                | TanStack Form for single item inside metadata modal                                                      |
| `components/FocusPointModal.jsx`                              | Focal crop UI (`react-easy-crop`); custom-grid hints                                                     |
| `hooks/useFocusPointMutations.js`                             | `galleryPatchImageByIndex` + store/bootstrap update                                                      |
| `components/ContentBlockEditModal.jsx`                        | WYSIWYG block editor (colors, fonts, padding)                                                            |
| `utils/previewItemsCommit.js`                                 | Apply server response rows into preview store                                                            |
| `api/galleryUploadApi.js`                                     | `galleryPatchImageByIndex`, `saveMergedGalleryItems`, etc.                                               |

## Data flow

```text
preview item click (admin action)
  → saveMetaModalReturnFocus + setMetaModalStoreIndex / setFocusModalStoreIndex / setContentBlockEdit
  → modal form
  → galleryUploadApi.patch / save
  → previewItemsCommit(store, updatedRow)
  → optional invalidateGalleryBootstrap
```

Modal state lives in **`useGalleryTakeoverLivePreviewController`**, passed into `GalleryTakeoverLivePreview` and modals as props.

## How to extend

### New editable item field in metadata modal

1. Extend item schema / bootstrap shape in PHP REST if persisted server-side.
2. Add field to `ImageMetadataModal` + `useImageMetadataForm` defaults.
3. Ensure patch payload in save handler includes new key; update `previewItemsCommit` mapping if needed.

### New preview action opening a modal

1. Add action in gallery-shared preview admin actions or `usePreviewItemAdminActions`.
2. Wire open state in `usePreviewItemModals`.
3. Mount modal sibling in `GalleryTakeoverLivePreview.jsx`.

## Related docs

- [09-live-preview-and-takeover.md](./09-live-preview-and-takeover.md)
- [13-bulk-edit-and-gallery-reorder.md](./13-bulk-edit-and-gallery-reorder.md) — content block from reorder list
- [15-rest-query-and-cache.md](./15-rest-query-and-cache.md) — upload routes

## Manual test checklist

- [ ] Metadata save updates preview caption/title immediately
- [ ] Focus point save updates crop in masonry/custom grid
- [ ] Content block edit persists colors/fonts
- [ ] Cancel closes modal without corrupting store
- [ ] Concurrent settings autosave does not clash with item patch (persist coordinator)
