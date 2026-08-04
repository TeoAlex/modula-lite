# Bulk edit and gallery reorder

Two takeover workflows for **many items at once**: bulk metadata editing (fullscreen modal) and **gallery reorder** (auxiliary column with DnD).

## Purpose

Bulk edit edits title/caption/alt/etc. across filtered rows. Reorder changes item order and optional sort mode, persisting via upload REST rather than settings PATCH.

## Key files — bulk edit

| File | Role |
|------|------|
| `context/BulkEditContext.js` | Modal open state from preview chrome |
| `components/bulk-edit/BulkEditModal.jsx` | Fullscreen modal shell + save |
| `components/bulk-edit/BulkEditTable.jsx` | Virtualized table |
| `components/bulk-edit/BulkEditRow.jsx` | Single editable row |
| `components/bulk-edit/useBulkEditDraft.js` | Draft state per item |
| `components/bulk-edit/bulkEditSave.js` | Persist drafts → upload API → bootstrap refresh |
| `components/bulk-edit/bulkEditUtils.js` | Filters, column visibility, AI alt helpers |
| `components/GalleryTakeoverPreviewChrome.jsx` | Opens bulk edit from toolbar |

## Key files — reorder

| File | Role |
|------|------|
| `hooks/useGalleryReorderController.js` | Sort modes, DnD order, apply-sorting REST |
| `components/GalleryReorderPanel.jsx` | Auxiliary panel: setup vs list steps |
| `components/gallery-reorder/GalleryReorderSetupStep.jsx` | Sort-by options |
| `components/gallery-reorder/GalleryReorderListStep.jsx` | `@dnd-kit` sortable list |
| `components/gallery-reorder/buildGalleryReorderRows.js` | Row view models from bootstrap |
| `utils/gallerySortingApply.js` | Attachment metadata + apply-sorting payload |
| `components/TakeoverAuxiliaryPanelHost.jsx` | Routes `kind: 'galleryReorder'` |
| `context/TakeoverAuxiliaryPanelContext.js` | `openFromChrome({ kind: 'galleryReorder' })` |

## Data flow — bulk edit

```text
chrome → BulkEditModal
  → draft edits in memory
  → bulkEditSave → galleryUploadApi (patch/save merged)
  → previewItemsCommit + invalidateBootstrap
```

## Data flow — reorder

```text
chrome → auxiliary panel (openedFrom: 'chrome')
  → setup: choose sort field / direction
  → list: manual DnD order
  → galleryApplySortingAndOrder / galleryReorderImages
  → invalidateBootstrap; panel may stay open across category switch
```

## How to extend

### New bulk-editable column

1. Add column definition in `bulkEditUtils.js` / table columns.
2. Map field in `BulkEditRow` and persist in `bulkEditSave.js`.

### Reorder row actions

Extend `GalleryReorderSortableRow.jsx` — e.g. content block edit links to `ContentBlockEditModal` via shared modal state.

## Related docs

- [04-adding-fields-and-features.md](./04-adding-fields-and-features.md) §G auxiliary panel
- [09-live-preview-and-takeover.md](./09-live-preview-and-takeover.md)
- [12-preview-item-modals.md](./12-preview-item-modals.md)

## Manual test checklist

- [ ] Bulk edit: filter, edit multiple rows, save refreshes preview
- [ ] Bulk edit: cancel discards drafts
- [ ] Reorder: DnD order persists after refresh
- [ ] Reorder: apply sort by date/title works
- [ ] Reorder panel stays open when switching settings category (chrome origin)
