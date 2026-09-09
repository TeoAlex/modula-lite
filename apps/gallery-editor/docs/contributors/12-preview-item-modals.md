# Preview item editing

Per-item editing in takeover preview: **image metadata** and **content blocks** open in the **settings column**; **focus point** stays nested in the Image sidebar (or modal when opened standalone). Saves go through upload REST endpoints and merge back into the Redux preview store.

## Purpose

Gallery items have data beyond grouped settings (title, caption, alt, video URL, focal point, content-block HTML). Tile edits open as settings-column takeovers so the live preview width stays unchanged.

## Image edit sidebar

| File                                                          | Role                                                           |
| ------------------------------------------------------------- | -------------------------------------------------------------- |
| `context/GalleryItemEditSidebarContext.js`                    | `storeIndex` open/close; clears settings drill stack on open   |
| `components/gallery-item-edit-panel/GalleryItemEditPanel.jsx` | TEXT / LINK / FOCUS POINT / FILTERS / VIDEO / EXIF / THIS FILE |
| `hooks/useGalleryItemMetadataAutosave.js`                     | Debounced `galleryPatchImageByIndex` via preview store ref     |
| `form/useImageMetadataForm.js`                                | TanStack Form + WP media hydration                             |
| `hooks/takeover-live-preview/usePreviewItemAdminActions.js`   | `openEditMetadata` → sidebar; tile click + selection ring      |

Shared-ui primitives: `FieldStack`, `TextInput`, `Textarea`, `Select`, `Switch`, `Chip`, `StatePill`, `ActionRow`, `MetaSummary`, `SettingsRow`, `Button`.

## Content block sidebar

| File                                                                    | Role                                                               |
| ----------------------------------------------------------------------- | ------------------------------------------------------------------ |
| `components/gallery-item-edit-panel/GalleryItemContentBlockPanel.jsx`   | Content / Spacing & font / Colors (stacked `SettingsPanelSection`) |
| `hooks/useGalleryItemContentBlockAutosave.js`                           | Debounced `saveMergedGalleryItems`                                 |
| `components/gallery-item-edit-modal/ContentBlockEditSectionContent.jsx` | Shared field bodies for the content-block **panel**                |
| `hooks/takeover-live-preview/usePreviewItemAdminActions.js`             | `openEditContentBlock` → same `itemEditSidebar.open(idx)`          |

`SettingsPanel` branches on row kind: content block → `GalleryItemContentBlockPanel`; image → edit/focus panels.

## Remaining modal / nested UI

| File                                                           | Role                                                       |
| -------------------------------------------------------------- | ---------------------------------------------------------- |
| `components/gallery-item-edit-panel/GalleryItemFocusPanel.jsx` | Focus crop nested in Image sidebar                         |
| `components/FocusPointModal.jsx`                               | Focal crop UI (embedded mode for sidebar)                  |
| `api/galleryUploadApi.js`                                      | `galleryPatchImageByIndex`, `saveMergedGalleryItems`, etc. |

## Data flow (image)

```text
tile click / Edit image
  → GalleryItemEditSidebarContext.open(storeIndex)
  → SettingsPanel swaps hub for GalleryItemEditPanel
  → form change → autosave → galleryPatchImageByIndex
  → previewItemsCommit + bootstrap patch
```

## Data flow (content block)

```text
tile click / Edit content block
  → GalleryItemEditSidebarContext.open(storeIndex)
  → SettingsPanel → GalleryItemContentBlockPanel
  → field change → autosave → saveMergedGalleryItems
```

From Sort & order list: pencil on a content block closes Sort and opens the same sidebar panel.

## How to extend

### New image field

1. Extend item schema / PHP REST if persisted.
2. Add default in `useImageMetadataForm` + field in `GalleryItemEditPanel` (compose `FieldStack` + shared-ui control).
3. Include key in `useGalleryItemMetadataAutosave` patch builder.

### New content-block field

1. Extend `contentBlockEditState` + `contentBlockStateToSaveFields`.
2. Add control in `ContentBlockEditSectionContent` (or a new section in `contentBlockModalSections.js`).
3. Autosave already persists via `saveMergedGalleryItems`.

## Related docs

- [09-live-preview-and-takeover.md](./09-live-preview-and-takeover.md)
- [13-bulk-edit-and-gallery-reorder.md](./13-bulk-edit-and-gallery-reorder.md)
- [15-rest-query-and-cache.md](./15-rest-query-and-cache.md)
- [23-style-guide.md](./23-style-guide.md) — shared-ui contracts

## Manual test checklist

- [ ] Click image tile opens Image sidebar; Back returns to gallery settings
- [ ] Autosave updates preview caption/title
- [ ] Replace / Remove from THIS FILE work
- [ ] Filters chips (Pro) persist
- [ ] Focus point nested panel still works
- [ ] Click content-block tile opens Content block sidebar (not a modal)
- [ ] Content block autosave updates preview tile
- [ ] Sort list pencil on content block closes Sort and opens sidebar
- [ ] Concurrent settings autosave does not clash with item patch
