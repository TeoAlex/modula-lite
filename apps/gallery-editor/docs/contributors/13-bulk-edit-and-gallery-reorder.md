# Bulk edit and gallery reorder

Two takeover workflows for **many items at once**: bulk metadata editing (fullscreen modal) and **gallery Sort & order** (settings-column takeover with DnD).

## Purpose

Bulk edit edits title/caption/alt/etc. across filtered rows. Reorder changes item order and optional sort mode, persisting via upload REST rather than settings PATCH.

## Key files — bulk edit

| File                                                  | Role                                            |
| ----------------------------------------------------- | ----------------------------------------------- |
| `context/BulkEditContext.js`                          | Modal open state from preview chrome            |
| `components/bulk-edit/BulkEditModal.jsx`              | Fullscreen modal shell + save                   |
| `components/bulk-edit/BulkEditTable.jsx`              | Virtualized table                               |
| `components/bulk-edit/BulkEditRow.jsx`                | Single editable row                             |
| `components/bulk-edit/useBulkEditDraft.js`            | Draft state per item                            |
| `components/bulk-edit/bulkEditSave.js`                | Persist drafts → upload API → bootstrap refresh |
| `components/bulk-edit/bulkEditUtils.js`               | Filters, column visibility, AI alt helpers, watermark targets |
| `components/preview/GalleryPreviewCanvasToolbar.jsx`  | Opens bulk edit from toolbar                    |

## Key files — reorder

| File                                                     | Role                                          |
| -------------------------------------------------------- | --------------------------------------------- |
| `context/GalleryReorderSidebarContext.js`                | Settings-column open/close (like image edit)  |
| `hooks/useGalleryReorderController.js`                   | Sort modes, DnD order, apply-sorting REST     |
| `components/gallery-reorder/GalleryReorderPanel.jsx`     | Setup vs list steps                           |
| `components/gallery-reorder/GalleryReorderSetupStep.jsx` | Sort-by options + new-image position          |
| `components/gallery-reorder/GalleryReorderListStep.jsx`  | `@dnd-kit` sortable list                      |
| `components/gallery-reorder/buildGalleryReorderRows.js`  | Row view models from bootstrap                |
| `utils/gallerySortingApply.js`                           | Attachment metadata + apply-sorting payload   |
| `components/sidebar/settings-panel/SettingsPanel.jsx`    | Early-returns `GalleryReorderPanel` when open |
| `components/preview/GalleryPreviewCanvasToolbar.jsx`     | Sort → `reorderSidebar.open()`                |

## Data flow — bulk edit

```text
chrome → BulkEditModal
  → draft edits in memory
  → bulkEditSave → galleryUploadApi (patch/save merged)
  → previewItemsCommit + invalidateBootstrap
```

## Data flow — reorder

```text
canvas toolbar Sort → GalleryReorderSidebar.open()
  → SettingsPanel swaps hub for GalleryReorderPanel
  → setup: choose sort field / new-image position
  → list: manual DnD order
  → galleryApplySortingAndOrder / galleryReorderImages
  → invalidateBootstrap
```

Preview width is unchanged (no auxiliary column). Opening Sort closes image edit (and vice versa); rail category click closes Sort.

## How to extend

### New bulk-editable column

1. Add column definition in `bulkEditUtils.js` / table columns.
2. Map field in `BulkEditRow` and persist in `bulkEditSave.js`.

### Reorder row actions

Pencil on a content-block row closes Sort and opens `GalleryItemContentBlockPanel` in the settings column (`openContentBlockEdit`).

## Related docs

- [04-adding-fields-and-features.md](./04-adding-fields-and-features.md) §G auxiliary panel (hover / form-field only)
- [09-live-preview-and-takeover.md](./09-live-preview-and-takeover.md)
- [12-preview-item-modals.md](./12-preview-item-modals.md)

## Manual test checklist

- [ ] Bulk edit: filter, edit multiple rows, save refreshes preview
- [ ] Bulk edit: cancel discards drafts
- [ ] Bulk edit: preview selection (Select multiple) scopes the table to those images
- [ ] Bulk edit: no preview selection lists every image
- [ ] Bulk edit (Pro + Watermark extension): Apply / Remove watermark act on the ticked rows, or on every row in the dialog when none is ticked
- [ ] Sort: settings column swaps; preview width unchanged
- [ ] Reorder: DnD order persists after refresh
- [ ] Reorder: apply sort by date/title works
- [ ] Sort and image edit exclude each other; Escape / rail category closes Sort
