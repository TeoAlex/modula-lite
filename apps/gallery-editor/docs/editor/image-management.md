# Image and item management

Sidebar settings control the gallery globally. **Each image** has its own metadata, editable from the editor.

## Image edit sidebar

`GalleryItemEditPanel` — opened by clicking a tile in the live preview or **Edit image** in the item toolbar. Replaces the former metadata modal for images.

### Sections

| Section         | What it configures                                                              |
| --------------- | ------------------------------------------------------------------------------- |
| **Text**        | Alt, title, caption (+ AI Generate when configured)                             |
| **Link**        | Clicking this tile (inherit gallery / custom address), address, open in new tab |
| **Focus point** | Horizontal / vertical align, hide from lightbox, hide title                     |
| **Filters**     | Filter tags (Pro)                                                               |
| **Video**       | Video URL / thumbnail / autoplay / loop (Video extension)                       |
| **EXIF**        | Camera metadata overrides (EXIF extension + gallery enable)                     |
| **This file**   | Watermark status pill, Replace file, Remove from gallery                        |

### Focus crop

`FocusPointModal` — crop/anchor when the image is cropped (`object-fit: cover`). Nested in the Image sidebar (or modal when opened standalone).

## "Add new" menu (Takeover)

| Action                | Description                                            | Requirements             |
| --------------------- | ------------------------------------------------------ | ------------------------ |
| **Upload files**      | Add media dialog, Upload files tab                     | Lite                     |
| **Media library**     | Add media dialog, Media library tab (REST, filters)    | Lite                     |
| **Content block**     | Insert HTML/text block in grid                         | Lite                     |
| **Video**             | Insert video item                                      | Video add-on             |
| **Video Playlist**    | Video playlist                                         | Video add-on             |
| **Content Galleries** | Generate tiles from posts, pages, or custom post types | Content Galleries add-on |
| **Connect Instagram** | Instagram sync                                         | Instagram add-on         |
| **From Folder**       | Import from server folder                              | Pro                      |
| **From ZIP**          | Import ZIP archive                                     | Pro                      |

New upload position: `general.uploadPosition` (`start` / `end`) — hidden from sidebar, controlled from preview chrome.

The primary Add opens the **Add media dialog** (`components/add-media/`) on its Media library tab; `openAddMedia(tab)` from `context/addMediaDialogStore.js` is the one entry point (the empty canvas uses it too). The library tab lists images with `GET /wp/v2/media` (40 per page, "Load more"), filtered by search, month and media folder (`wpchill_folder`, added by `wpchill-folders`). The Video link tab, and the folder filter, show a PRO pill and the upsell when the Video extension or media folders are not available.

## Gallery reorder

`GalleryReorderPanel` — settings-column takeover via `GalleryReorderSidebarContext` (canvas toolbar **Sort**). Does not open the auxiliary middle column.

- Drag-and-drop for item order.
- Reflects order saved in gallery meta, not preview-only.

## Content block

`GalleryItemContentBlockPanel` — settings-column takeover (same open path as Image edit). Fields: headline, subtitle, body, padding, typeface, colors / background image.

The old full-screen `ContentBlockEditModal` / `GalleryItemEditModal` cluster was moved to [`legacy/`](../../legacy/README.md) for review before deletion.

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
2. **External link doesn't open** — check `lightbox.lightbox` at gallery level vs per-image override in Link.
3. **Video won't play** — confirm Video add-on is active; on iOS autoplay is limited without muted playback.
4. **Wrong order on site** — check reorder + `general.shuffle` (shuffles on every page load).
