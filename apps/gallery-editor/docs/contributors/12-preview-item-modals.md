# Preview item editing

Per-item editing in takeover preview: **image metadata** and **content blocks** open in the **settings column**; **focus point** stays nested in the Image sidebar (or modal when opened standalone). Edits change the Redux preview store at once and are stored by the editor save (ADR 0059), which sends the whole catalog through `save-merged-items`; that write also stores each attachment's title, alt and caption in the Media Library.

## Purpose

Gallery items have data beyond grouped settings (title, caption, alt, video URL, focal point, content-block HTML). Tile edits open as settings-column takeovers so the live preview width stays unchanged.

## Image edit sidebar

| File                                                            | Role                                                                     |
| --------------------------------------------------------------- | ------------------------------------------------------------------------ |
| `context/GalleryItemEditSidebarContext.js`                      | `storeIndex` open/close; clears settings drill stack on open             |
| `components/gallery-item-edit-panel/GalleryItemEditPanel.jsx`   | Form, item edits and the cards below; flushes before Back and Remove     |
| `components/gallery-item-edit-panel/ImageEditFileCard.jsx`      | Thumbnail, Replace / Remove, Image focus, position lock, page move       |
| `components/gallery-item-edit-panel/ImageEditTextCard.jsx`      | AI suggestions, Alt text, Title, Caption (classic editor)                |
| `components/gallery-item-edit-panel/ImageEditLinkCard.jsx`      | On click (Gallery setting / Custom link), new tab, hide toggles          |
| `components/gallery-item-edit-panel/ImageEditMoreSettings.jsx`  | "More settings" accordion: Video, EXIF, Watermark (collapsed by default) |
| `components/gallery-item-edit-panel/useItemEditPager.js`        | "Image X of N" and previous/next (`getGalleryItemEditPager`)             |
| `hooks/useGalleryItemMetadataEdits.js`                          | Each author edit goes into the preview store (via the store ref); stored by the editor save |
| `utils/galleryItemMetadataEdit.js`                              | Form values → catalog: changed fields only; title, alt, caption on every tile of the attachment; video playback/poster fields |
| `form/useImageMetadataForm.js`                                  | TanStack Form + WP media hydration (`utils/imageMetadataMediaHydration.js` guards typed text) |
| `hooks/takeover-live-preview/usePreviewItemAdminActions.js`     | `selectItem` (tile click), `openEditMetadata` (toolbar Edit), `openItem` (double-click: the toolbar's Edit) → sidebar |
| `gallery-shared/utils/tilePresses.js`                           | Double-click opens only when neither press dragged or resized the tile   |
| `context/itemSelectionState.js`                                 | Selection and panel rules (select, open, back, Escape), unit-tested      |

The panels are on admin-ui (`ItemEditCard`, `ItemEditField`, admin-ui `SettingsRow`, `Toggle`, `Segmented`, `Accordion`). The header is editor-shell's `ItemEditPanelHeader`: "Back to settings", the item's place and previous/next arrows.

- **Previous / next** follow gallery order over images and content blocks and wrap around. Opening another item remounts the panel (keyed by store index); its unmount flush applies edits the store does not have yet (the caption editor's live text), as selecting another tile does while the panel is open. Paging moves the tile selection too.
- **Back to settings** (and the first Escape) leaves the panel and keeps the tile selected.
- **Remove** acts at once: the panel flushes pending edits, then `removeItem` records an `items` history step and shows the canvas toast with Undo (no confirm).
- **More settings** open state lives in `SettingsPanelSectionsContext` under `item-edit/…` keys, so it survives previous/next.

## Content block sidebar

| File                                                                    | Role                                                               |
| ----------------------------------------------------------------------- | ------------------------------------------------------------------ |
| `components/gallery-item-edit-panel/GalleryItemContentBlockPanel.jsx`   | Item header and Remove, then Content / Spacing & font / Colors cards |
| `hooks/useGalleryItemContentBlockEdits.js`                              | Each edit goes into the preview store; stored by the editor save   |
| `components/gallery-item-edit-modal/ContentBlockEditSectionContent.jsx` | Shared field bodies for the content-block **panel**                |
| `hooks/takeover-live-preview/usePreviewItemAdminActions.js`             | `openEditContentBlock` → same `itemEditSidebar.open(idx)`          |

`SettingsPanel` branches on row kind: content block → `GalleryItemContentBlockPanel`; image → edit/focus panels.

## Remaining modal / nested UI

| File                                                           | Role                                                       |
| -------------------------------------------------------------- | ---------------------------------------------------------- |
| `components/gallery-item-edit-panel/GalleryItemFocusPanel.jsx` | Focus crop nested in Image sidebar                         |
| `components/FocusPointModal.jsx`                               | Focal crop UI (embedded mode for sidebar); Apply and Reset change the preview store only (`useFocusPointMutations`), stored by the editor save |
| `api/galleryUploadApi.js`                                      | `saveMergedGalleryItems`, etc. (`galleryPatchImageByIndex` is no longer called by the editor) |

## Data flow (image)

```text
tile click → GalleryItemEditSidebarContext.select(storeIndex)
  → outline + toolbar on the tile (SelectedTileToolbar / Freeform's beside it)
toolbar "Edit image"
  → GalleryItemEditSidebarContext.open(storeIndex)
  → SettingsPanel swaps hub for GalleryItemEditPanel
  → author's form change → preview store (an unsaved change of the items part)
  → Save / Cmd+S → saveMergedGalleryItems (rows + attachment title/alt/caption)
```

Only the author's edits reach the store: opening the panel and the WP media hydration reset the form (not dirty) and change nothing. The panel's AI fill sets the fields like typing. A video URL edit also sets `videoUrl` / `videoSrc` and the poster fields the bootstrap would derive, so nothing is refetched.

## Data flow (content block)

```text
tile click → select(storeIndex); toolbar "Edit content block"
  → GalleryItemEditSidebarContext.open(storeIndex)
  → SettingsPanel → GalleryItemContentBlockPanel
  → field change → preview store (an unsaved change of the items part)
  → Save / Cmd+S → saveMergedGalleryItems
```

From the Reorder dialog: pencil on a content block closes the dialog and opens the same sidebar panel.

## How to extend

### New image field

1. Extend item schema / PHP REST if persisted.
2. Add default in `useImageMetadataForm` + field in `GalleryItemEditPanel` (compose an `admin-ui` row + control).
3. Add the key to the matching group in `utils/galleryItemMetadataEdit.js`. The editor save stores it with the row; PHP must whitelist it (`modula_gallery_image_attributes`) for `modula-images`.

### New content-block field

1. Extend `contentBlockEditState` + `contentBlockStateToSaveFields`.
2. Add control in `ContentBlockEditSectionContent` (or a new section in `contentBlockModalSections.js`).
3. The editor save already stores it via `saveMergedGalleryItems` (the items part sends the whole catalog).

## Related docs

- [09-live-preview-and-takeover.md](./09-live-preview-and-takeover.md)
- [13-bulk-edit-and-gallery-reorder.md](./13-bulk-edit-and-gallery-reorder.md)
- [15-rest-query-and-cache.md](./15-rest-query-and-cache.md)
- [23-style-guide.md](./23-style-guide.md) — component contracts

## Manual test checklist

- [ ] Click image tile opens Image sidebar; Back returns to gallery settings
- [ ] A title/caption/alt edit updates the preview at once, reads Unsaved and sends nothing; Save stores it and the Media Library text
- [ ] Replace / Remove from THIS FILE work
- [ ] Filters chips (Pro) persist
- [ ] Focus point nested panel still works; Apply and Reset crop read Unsaved and send nothing until Save
- [ ] Remove takes the tile off at once, reads Unsaved and sends nothing; Undo puts it back
- [ ] Click content-block tile opens Content block sidebar (not a modal)
- [ ] A content block edit updates the preview tile at once, reads Unsaved and sends nothing until Save
- [ ] Sort list pencil on content block closes Sort and opens sidebar
- [ ] A caption cleared and saved with a settings change does not come back after reload
