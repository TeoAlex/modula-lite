# Image and item management

Sidebar settings control the gallery globally. **Each image** has its own metadata, editable from the editor.

## Image metadata modal

`ImageMetadataModal` / `GalleryItemEditModal` — opened from the item toolbar in preview or from the image list.

### Sections (vertical navigation)

| Section            | What it configures                                                                     |
| ------------------ | -------------------------------------------------------------------------------------- |
| **Content**        | Title, caption/description, alt text                                                   |
| **Link & display** | Click destination (lightbox, external URL, direct file), focus point, tile positioning |
| **Filters**        | Filter tags assigned to the image (Pro) — must match the list in `filters.filters`     |
| **Video**          | Video URL, source (YouTube/Vimeo/self-hosted) — Video add-on                           |
| **EXIF**           | Override displayed metadata — EXIF add-on                                              |

### Focus point

`FocusPointModal` — defines the anchor point when the image is cropped (`object-fit: cover`).

## "Add new" menu (Takeover)

| Action                | Description                        | Requirements             |
| --------------------- | ---------------------------------- | ------------------------ |
| **Upload**            | Upload new files from computer     | Lite                     |
| **From Library**      | Pick from WP Media Library         | Lite                     |
| **Content block**     | Insert HTML/text block in grid     | Lite                     |
| **Video**             | Insert video item                  | Video add-on             |
| **Video Playlist**    | Video playlist                     | Video add-on             |
| **Content Galleries** | Import from another Modula gallery | Content Galleries add-on |
| **Connect Instagram** | Instagram sync                     | Instagram add-on         |
| **From Folder**       | Import from server folder          | Pro                      |
| **From ZIP**          | Import ZIP archive                 | Pro                      |

New upload position: `general.uploadPosition` (`start` / `end`) — hidden from sidebar, controlled from preview chrome.

## Gallery reorder

`GalleryReorderPanel` — auxiliary panel `galleryReorder`.

- Drag-and-drop for item order.
- Reflects order saved in gallery meta, not preview-only.

## Content block

`ContentBlockEditModal` — edit embedded content block in grid (title, rich text content, layout).

## Delete image

`DeleteGalleryImageConfirmModal` — confirmation before removing from gallery (does not necessarily delete the attachment from Media Library).

## Bulk edit (Pro)

`BulkEditModal` — select multiple images and apply the same changes (title, caption, filters, etc.).

## Admin toolbar on preview

`GalleryPreviewItemAdminToolbar` — quick actions on hover in preview:

- edit metadata;
- delete;
- (contextual) proofing handles when active.

## Support tips

1. **Filter doesn't work on an image** — check metadata → Filters that the tag is listed and exists in `filters.filters`.
2. **External link doesn't open** — check `lightbox.lightbox` at gallery level vs per-image override in Link & display.
3. **Video won't play** — confirm Video add-on is active; on iOS autoplay is limited without muted playback.
4. **Wrong order on site** — check reorder + `general.shuffle` (shuffles on every page load).
