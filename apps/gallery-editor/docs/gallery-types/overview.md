# Gallery types (`general.type`)

The **`general.type`** setting determines the main layout and which editor sections are available.

## Type inventory

| Value              | UI name          | Description                                   | Availability             |
| ------------------ | ---------------- | --------------------------------------------- | ------------------------ |
| `grid`             | Masonry          | Variable-height columns (packery/masonry)     | Lite                     |
| `uniform-grid`     | Uniform grid     | Grid with uniform aspect-ratio cells          | Lite                     |
| `creative-gallery` | Creative gallery | Variable-size tiles with randomization factor | Lite                     |
| `custom-grid`      | Custom grid      | Customizable grid with fixed tile size        | Lite                     |
| `polaroid`         | Polaroid         | Polaroid style with optional tilt/scatter     | Lite                     |
| `justified-grid`   | Justified grid   | Justified rows (fixed row height)             | Lite                     |
| `slider`           | Slider           | Horizontal carousel                           | **Slider** add-on or Pro |
| `video`            | Video            | Video player with playlist                    | **Video** add-on         |
| `bnb`              | BnB              | Airbnb-style layout (show all photos)         | **Pro**                  |
| `parallax-masonry` | Parallax masonry | Columns with parallax effect                  | **Pro**                  |
| `story`            | Story            | Fullscreen story format (Instagram-like)      | **Pro**                  |
| `bento`            | Bento            | Bento box of computed mixed-size square tiles | **Pro** (Beta editor)    |

## Type-specific settings

### Masonry / Uniform grid / Parallax masonry

- `layout.gridType` — column count (1–12)
- `layout.gutter`, `tabletGutter`, `mobileGutter`
- `layout.gridImageSize`, `gridImageDimensions`, `gridImageCrop`
- Parallax: `layout.parallaxOverlay*`, `layout.parallaxMotionPreset`

### Uniform grid

- `layout.uniformGridTileAspect`, `uniformGridTileAspectCustom`

### Creative gallery / Custom grid

- `layout.imgSize`, `layout.imgCrop`
- `general.randomFactor` (creative)
- Custom grid: zoom panel in preview for layout scaling

### Justified grid

- `layout.gridRowHeight`, `layout.gridJustifyLastRow`

### Polaroid

Separate `polaroid.*` group — see [settings/11-polaroid.md](../settings/11-polaroid.md).

### Slider

Replaces "Gallery layout" with **Slider** drill — see [settings/12-slider.md](../settings/12-slider.md).

- No Filters tab, classic Pagination, or grid-style Lightbox (slide click configured separately).

### Story

**Story** drill — minimal (`story.infinite`).

- No Lightbox tab, Filters, or standard Pagination in UI.

### Video

Dedicated **Video** tab + `video.*` settings.

- No standard Lightbox/Filters/Pagination.

### BnB

Special layout with "Show all photos" button; no Filters in editor.

### Bento

Square cells; each tile's span is computed from the photo's shape and its place in the order (landscape wide, portrait tall, a large tile on the 1st, 7th, 13th… visible item, content blocks and shortcodes wide). The grid always closes as a full rectangle, growing the last tiles before shortening any, so a short gallery or filtered view keeps its large tile. Nothing is stored per item: no resize handles, reorder to change the layout. See [ADR 0058](../../../../docs/adr/0058-bento-gallery-type.md).

- `layout.gridType`, `responsive.tabletColumns`, `mobileColumns` — grid tracks, minimum 2
- `layout.gutter`, `tabletGutter`, `mobileGutter`, `style.borderRadius`
- `layout.gridImageSize`, `gridImageDimensions`, `gridImageCrop`
- Choosing the type stamps 4 / 3 / 2 columns, 12px gutters and a 16px radius
- Hidden: `general.shuffle` (Randomize images), below-image captions, `layout.gridRowHeight`
- Without Compatible Pro it renders as Masonry

## Editor category visibility

| Category       | Hidden when                                                                               |
| -------------- | ----------------------------------------------------------------------------------------- |
| **Lightbox**   | `slider`, `story`, `video`                                                                |
| **Filters**    | `slider`, `story`, `showcase`, `template`, `freeform`, `parallax-masonry`, `video`, `bnb` |
| **Pagination** | `slider`, `story`, `showcase`, `template`, `freeform`, `parallax-masonry`, `video`, `bnb` |
| **Video**      | any type ≠ `video`                                                                        |

## Changing type

On change, `GalleryTypeChangeConfirmModal` warns the user — some settings remain in JSON but have no effect until returning to a compatible type.

**Lightbox click mode** is preserved when switching to Story / Slider / Video (those layouts hide the Lightbox tab and disable tile lightbox at runtime only). Returning to Masonry / Creative / etc. restores the previous “Open in lightbox” / Direct / External choice.

**Support tip:** note the current type before debugging; many "setting does nothing" tickets are caused by `visibleWhen` / incompatible type.
