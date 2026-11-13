# Bulk edit and gallery reorder

Two takeover workflows for **many items at once**: bulk metadata editing (fullscreen modal) and **gallery Sort** (a canvas-toolbar popover, plus the Reorder dialog: an admin-ui `Dialog` with a DnD thumbnail grid).

## Purpose

Bulk edit edits title/caption/alt/etc. across filtered rows; "Save all and close", "Delete selected" and a row's remove change the preview store at once, and the editor save stores them with the items (ADR 0059). Reorder changes item order and optional sort mode in the preview store; the editor save stores them via upload REST (`save-merged-items`, `set-gallery-sorting`) rather than settings PATCH.

## Key files — bulk edit

| File                                                  | Role                                            |
| ----------------------------------------------------- | ----------------------------------------------- |
| `context/BulkEditContext.js`                          | Modal open state from preview chrome            |
| `components/bulk-edit/BulkEditModal.jsx`              | Fullscreen modal shell + save                   |
| `components/bulk-edit/BulkEditTable.jsx`              | Virtualized table                               |
| `components/bulk-edit/BulkEditRow.jsx`                | Single editable row                             |
| `components/bulk-edit/useBulkEditDraft.js`            | Draft state per item                            |
| `components/bulk-edit/bulkEditSave.js`                | Compare drafts with the store; apply them to it |
| `components/bulk-edit/bulkEditUtils.js`               | Filters, column visibility, AI alt helpers, watermark targets |
| `components/preview/GalleryPreviewCanvasToolbar.jsx`  | Opens bulk edit from toolbar                    |

## Key files — reorder

| File                                                     | Role                                          |
| -------------------------------------------------------- | --------------------------------------------- |
| `components/preview/GallerySortPopover.jsx`              | Toolbar "Sort · <mode>" popover (editor-shell's `CanvasSortPopover`) with the gallery's modes, new-image position and Open drag-and-drop reorder; owns the Reorder dialog's open state |
| `hooks/useGalleryReorderController.js`                   | `useGallerySortMode` (sort modes, apply-sorting REST); `useGalleryReorderController` (rows, editor-shell's `useReorderDraft` for the draft, save) |
| `components/gallery-reorder/GalleryReorderDialog.jsx`    | Reorder dialog: editor-shell's `CanvasReorderDialog` (`@dnd-kit` grid of tiles with place, arrows and the content-block pencil; Cancel and Save order) with the gallery's copy |
| `components/gallery-reorder/buildGalleryReorderRows.js`  | Row view models from bootstrap                |
| `utils/gallerySortingApply.js`                           | Attachment metadata + apply-sorting payload   |

## Data flow — bulk edit

```text
chrome → BulkEditModal
  → draft edits in memory
  → Save all and close / Delete selected → commitBulkEditDraft
     (preview store; new filter names into the settings form; no write)
  → editor Save / Cmd+S → save-merged-items (then settings)
```

## Data flow — reorder

```text
canvas toolbar Sort → GallerySortPopover
  → choose sort mode: reads the attachments' dates and titles, sorts the
     preview store's catalog and sets the working sort mode (no write)
     or new-image position (settings form)
  → Drag and drop reorder, or Open drag-and-drop reorder → GalleryReorderDialog
     (rows from the preview store's catalog)
     → draft order (drag or arrows) → Save order
     → preview store order + sort mode `manual` (no write)
  → editor Save / Cmd+S → save-merged-items, then set-gallery-sorting
```

The dialog is modal and mounted only while open, so Cancel, Close and Escape drop the draft. Opening it closes image edit: a saved order moves the items under an open image panel. Keyboard reordering is the arrows on each tile; the tiles drag with the pointer only.

Albums (Pro) open the same `CanvasReorderDialog` over their members since album 1:1 ticket 08.

## How to extend

### New bulk-editable column

1. Add column definition in `bulkEditUtils.js` / table columns.
2. Map field in `BulkEditRow` and persist in `bulkEditSave.js`.

### Reorder row actions

Pencil on a content-block tile closes the Reorder dialog (dropping its draft) and opens `GalleryItemContentBlockPanel` in the settings column (`openContentBlockEdit`).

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
- [ ] Reorder: DnD order reads Unsaved, sends nothing, and persists after Save and a refresh
- [ ] Reorder: apply sort by date/title works
- [ ] Sort and image edit exclude each other; Escape / rail category closes Sort
