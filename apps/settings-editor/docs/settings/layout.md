# Layout

*Structure and image sizing*

Control gallery structure, spacing, captions, and responsive behavior.

---

## Gallery type

Pick the overall layout for this gallery. The options below change depending on what you select here.

Chooses the overall layout style — masonry grid, uniform tiles, slider, story, video player, and more.

**Options:**

- **Masonry** — Images flow into columns with natural heights, like Pinterest.
- **Uniform grid** — Every tile is the same shape — images fill each cell (may crop).
- **Fit grid** — Equal tiles like uniform grid; each photo is shown in full inside its cell.
- **Creative gallery** — Mixed tile sizes for a magazine-style layout.
- **Custom grid** — Fixed tile size; you can fine-tune scale in the editor preview.
- **Polaroid** — Photos styled as Polaroid prints with optional tilt.
- **Slider** — Horizontal carousel. Requires the Slider add-on.
- **Video** — Video player with playlist. Requires the Video add-on.
- **BnB** — Airbnb-style “show all photos” layout. Requires Modula Pro.
- **Justified grid** — Rows share the same height; images crop to fit neatly.
- **Parallax masonry** — Masonry with a scrolling parallax effect. Requires Modula Pro.
- **Story** — Fullscreen vertical stories. Requires Modula Pro.

---

## Gallery layout

Columns, spacing, image sizes, and layout-specific options for grid-style galleries.

*Hidden when Gallery type is **Slider** or **Story**.*

### Width

How wide the gallery is on the page. Common values are 100% (full width of the content area) or a fixed width such as 1200px.

### Heights by breakpoint

Packery canvas height for creative-gallery (and polaroid when Uniform size is off): desktop, tablet, and mobile. Values of 0 fall back to 800px. Not used when polaroid Uniform size is on.

Enter three values: **desktop**, then **tablet**, then **mobile**.

### Columns

How many columns of images appear side by side.

**Options:**

- **1 column** — Uses 1 column.
- **2 columns** — Uses 2 columns.
- **3 columns** — Uses 3 columns.
- **4 columns** — Uses 4 columns.
- **5 columns** — Uses 5 columns.
- **6 columns** — Uses 6 columns.
- **7 columns** — Uses 7 columns.
- **8 columns** — Uses 8 columns.
- **9 columns** — Uses 9 columns.
- **10 columns** — Uses 10 columns.
- **11 columns** — Uses 11 columns.
- **12 columns** — Uses 12 columns.

### Uniform size

Use equal portrait slots in a simple grid instead of variable packery tiles (same print size for every image).

**On:** Visitors see or can use this feature.

**Off:** This feature is hidden or inactive.

### Uniform columns

Prints per row on desktop when Uniform size is on. On tablet/mobile, Responsive columns are used when Responsive is enabled. Use 0 for Auto (fits by container width) on desktop.

**Range:** from 0 to 12.

### Tile aspect ratio

Preset shape or custom width:height ratio. Applies to uniform grid and fit grid.

**Options:**

- **Square (1:1)** — Use **Square (1:1)**.
- **Portrait (3:4)** — Use **Portrait (3:4)**.
- **Landscape (4:3)** — Use **Landscape (4:3)**.
- **Custom** — Use **Custom**.

### Custom tile ratio

Two integers from 1 to 20 (ratio width : height).

### Image alignment

Positions the full photo within the letterboxed cell.

**Options:**

- **Center** — Use **Center**.
- **Top** — Use **Top**.
- **Bottom** — Use **Bottom**.
- **Left** — Use **Left**.
- **Right** — Use **Right**.

### Row height

Target height of each row in Justified grid, in pixels.

**Range:** from 150 to 350.

### Last row

How to align the last row when it is not full.

**Options:**

- **Stretch to fill** — Use **Stretch to fill**.
- **Do not stretch** — Use **Do not stretch**.
- **Center** — Use **Center**.
- **Right align** — Use **Right align**.

### Desktop

Space between images on desktop screens, in pixels.

**Range:** from 0 to 100.

### Tablet

Space between images on tablet screens, in pixels.

**Range:** from 0 to 100.

### Mobile

Space between images on phones, in pixels.

**Range:** from 0 to 100.

### Image size

WordPress image size for thumbnails. Pick custom to set width and height below.

### Custom dimensions

Used when gridImageSize is custom (or default in some layouts): exact width/height for srcset/thumbs.

### Crop to image size

Crop when using a registered size vs custom gridImageSize + gridImageDimensions (see classic Gallery Images Size flow).

**On:** Visitors see or can use this feature.

**Off:** This feature is hidden or inactive.

### Enable overlay

Show a dimmed overlay on top of parallax masonry columns.

**On:** Visitors see or can use this feature.

**Off:** This feature is hidden or inactive.

### Overlay background

CSS color or gradient used by the parallax overlay.

### Overlay caption

Optional center caption shown above the parallax masonry overlay.

### Parallax motion

Controls drift intensity and speed profile for parallax columns.

**Options:**

- **Calm** — Use **Calm**.
- **Balanced** — Use **Balanced**.
- **Dynamic** — Use **Dynamic**.

### Randomness

Adds variety to tile sizes in Creative gallery. Higher values mean more uneven splits; 0 keeps a strict half-and-half look.

**Range:** from 0 to 100.

### Organic variation

Controls polaroid packery tile splits and how strongly prints tilt and scatter (0 = aligned, no tilt).

**Range:** from 0 to 100.

### Max tilt (degrees)

Each print tilts left or right up to this amount (stable per image, not random on every refresh).

**Range:** from 0 to 14.

### Scatter (pixels)

Small horizontal and vertical nudge so tiles feel less grid-like.

**Range:** from 0 to 28.

### Show pushpin

Decorative pin at the top of each print.

**On:** Visitors see or can use this feature.

**Off:** This feature is hidden or inactive.

### Border (px)

White margin around the photo (sides and top).

**Range:** from 4 to 28.

### Bottom strip (px)

Extra white area under the image (classic Polaroid “chin”).

**Range:** from 12 to 80.

### Shuffle on load

Shows images in a random order every time someone loads the page.

**On:** Visitors see or can use this feature.

**Off:** This feature is hidden or inactive.

---

## Slider

Carousel settings when Gallery type is Slider.

*Only when Gallery type is **Slider**.*

### Slide click behavior

Opening an image can launch the lightbox instead of only leaving it in the slider.

### Slider image size

WordPress size used for the slide image file (quality). The slider still spans the gallery width — pick Large or Full for full-width carousels. Thumbnail is only suitable for small previews; Custom sets a display box below.

### Width and height

Used when Slider image size is Custom. “Crop to dimensions” controls hard crop vs preserving aspect ratio.

### Crop to dimensions

When on, images are cropped to the exact width and height. When off, proportions are preserved within that box.

**On:** Visitors see or can use this feature.

**Off:** This feature is hidden or inactive.

### Adaptive height

Slider height grows or shrinks with the current slide.

**On:** Visitors see or can use this feature.

**Off:** This feature is hidden or inactive.

### Thumbnail strip

Show a synced strip of thumbnails with the main slider.

**On:** Visitors see or can use this feature.

**Off:** This feature is hidden or inactive.

### Thumbnail image size

Size of thumbnails in the strip. Choose Custom to set width and height below.

### Width and height

Used when Thumbnail image size is Custom. “Crop to dimensions” applies to the thumbnail strip.

### Crop thumbnails to dimensions

When on, thumbnails are cropped to the exact width and height above.

**On:** Visitors see or can use this feature.

**Off:** This feature is hidden or inactive.

### Visible thumbnails

How many thumbnails show at once (0 uses default).

**Range:** from 0 to 20.

### Thumbnail gutter

Gap between thumbnails in the navigation strip.

**Range:** from 0 to 50.

### Thumbnail border color

Border color around thumbnails in the synced navigation strip.

### Autoplay

Advances slides automatically without a click.

**On:** Visitors see or can use this feature.

**Off:** This feature is hidden or inactive.

### Pause on hover

Pauses autoplay while the pointer is over the carousel.

**On:** Visitors see or can use this feature.

**Off:** This feature is hidden or inactive.

### Autoplay interval (ms)

Delay between autoplay steps in milliseconds.

### Prev/next arrows

Shows previous and next arrows on the carousel.

**On:** Visitors see or can use this feature.

**Off:** This feature is hidden or inactive.

### Arrows inside slide

Places arrows over the slide instead of outside the track.

**On:** Visitors see or can use this feature.

**Off:** This feature is hidden or inactive.

### Dot navigation

Shows dot indicators for the current slide.

**On:** Visitors see or can use this feature.

**Off:** This feature is hidden or inactive.

### Drag to slide

Lets visitors drag the track to move slides on pointer devices.

**On:** Visitors see or can use this feature.

**Off:** This feature is hidden or inactive.

### Center mode

Keeps the active slide centered with peers visible at the sides (Slick-style layout).

**On:** Visitors see or can use this feature.

**Off:** This feature is hidden or inactive.

### Center padding

Space on each side of the centered slide when center mode is on.

### Fade transition

Crossfades between slides instead of sliding horizontally.

**On:** Visitors see or can use this feature.

**Off:** This feature is hidden or inactive.

### Infinite loop

Loops from last slide back to first seamlessly.

**On:** Visitors see or can use this feature.

**Off:** This feature is hidden or inactive.

### Slides to show

How many slides are visible at once on desktop.

**Range:** from 1 to 12.

### Slides to scroll

How many slides move when navigating one step.

**Range:** from 1 to 12.

### Animation speed (ms)

Duration of the transition between slides in milliseconds.

**Range:** from 150 to 350.

### Right-to-left

Reverses slide order and controls for right-to-left languages.

**On:** Visitors see or can use this feature.

**Off:** This feature is hidden or inactive.

### First slide index

### Show title/caption on slide

Shows title or caption over the active slide when available.

**On:** Visitors see or can use this feature.

**Off:** This feature is hidden or inactive.

### Content position

Where the title and caption sit on each slide (inside or outside the image).

**Options:**

- **Top Outside** — Use **Top Outside**.
- **Top Inside** — Use **Top Inside**.
- **Bottom Outside** — Use **Bottom Outside**.
- **Bottom Inside** — Use **Bottom Inside**.

---

## Story

Options for the fullscreen Story layout (similar to social media stories).

*Only when Gallery type is **Story**.*

### Infinite loop

After the last story, playback continues from the first — like Instagram stories.

**On:** After the last image, the story starts again from the beginning.

**Off:** Playback stops after the last image.

---

## Pagination

Split large galleries into pages, or load more images as visitors scroll.

*Hidden for Slider, Story, Parallax masonry, and Video galleries.*

Splits the gallery into pages instead of showing every image at once.

**On:** The gallery is split into pages (or uses load more / infinite scroll if those are enabled).

**Off:** Every image in the gallery appears on one page.

### Desktop

Part of a premium plan or add-on.

Maximum images per page on desktop. Use 0 for no limit (defaults to 12 when Pagination is on).

### Mobile

Part of a premium plan or add-on.

Maximum images per page on mobile. Use 0 to match desktop (defaults to 12 when Pagination is on).

### Infinite scroll

Part of a premium plan or add-on.

Loads the next page automatically when the visitor scrolls down. Not available for creative-gallery, or for polaroid when Uniform size is off (fixed packery height).

**On:** Visitors see or can use this feature.

**Off:** This feature is hidden or inactive.

### Load more

Part of a premium plan or add-on.

Shows a Load more button to reveal the next set of images.

**On:** Visitors see or can use this feature.

**Off:** This feature is hidden or inactive.

### Page links shown

Part of a premium plan or add-on.

How wide the numbered page window is (more links → more page numbers around the current page, with ellipsis for the rest).

**Range:** from 5 to 20.

### Pagination color

Part of a premium plan or add-on.

Color for inactive pagination controls.

### Active page color

Part of a premium plan or add-on.

Highlight color for the current page in numbered pagination.

### Pagination position

Part of a premium plan or add-on.

Where pagination controls appear relative to the gallery.

**Options:**

- **Left** — Use **Left**.
- **Center** — Use **Center**.
- **Right** — Use **Right**.

---

## Captions & titles

Control titles and captions on images and the gallery heading.

### Hide image title

Keeps the title out of the gallery overlay even if it exists in the media library.

**On:** Visitors see or can use this feature.

**Off:** This feature is hidden or inactive.

### Title Color

Color for title text in the overlay.

### Font size (px)

**Range:** from 8 to 72.

### Title size (mobile)

**Range:** from 8 to 48.

### Hide image caption

Keeps the description out of the gallery overlay even if it exists in the media library.

**On:** Visitors see or can use this feature.

**Off:** This feature is hidden or inactive.

### Caption Color

Color for caption text over the image or overlay region.

### Font size (px)

**Range:** from 8 to 72.

### Caption size (mobile)

**Range:** from 8 to 48.

### Hide gallery title

Hides the gallery’s own title above or within the gallery block.

**On:** Visitors see or can use this feature.

**Off:** This feature is hidden or inactive.

### Gallery title markup

**Options:**

- **Paragraph** — Use **Paragraph**.
- **Heading 1** — Use **Heading 1**.
- **Heading 2** — Use **Heading 2**.
- **Heading 3** — Use **Heading 3**.
- **Heading 4** — Use **Heading 4**.
- **Heading 5** — Use **Heading 5**.
- **Heading 6** — Use **Heading 6**.

### Font weight

**Options:**

- **Default** — Follow your global Modula setting.
- **Light (300)** — Use **Light (300)**.
- **Regular (400)** — Use **Regular (400)**.
- **Bold (700)** — Use **Bold (700)**.

### Font weight

**Options:**

- **Default** — Use **Default**.
- **Light (300)** — Use **Light (300)**.
- **Regular (400)** — Use **Regular (400)**.
- **Bold (700)** — Use **Bold (700)**.

### Content position

Choose whether title and caption text sit inside the image (hover builder) or below the tile.

**Options:**

- **Inside image** — Use **Inside image**.
- **Below image** — Use **Below image**.

### Popover captions on small tiles

When thumbnails are too small, show title and caption in a popover (hover on desktop, long-press on mobile) instead of crowding the image.

**On:** Visitors see or can use this feature.

**Off:** This feature is hidden or inactive.

### Text alignment

Horizontal alignment for title and caption when they are shown below the image.

**Options:**

- **Left** — Use **Left**.
- **Center** — Use **Center**.
- **Right** — Use **Right**.

### Spacing below image (px)

Gap in pixels between the image and the text block below it.

**Range:** from 0 to 48.

### Text block padding (px)

Padding around the title and caption text when they are shown below the image.

**Range:** from 0 to 48.

### Copy caption on double-tap (mobile)

When the lightbox shows the image caption, visitors on phones and tablets can copy it with a double-tap.

**On:** Visitors see or can use this feature.

**Off:** This feature is hidden or inactive.

---

## Captions & titles

Control titles and captions on images and the gallery heading.

---

## Hover

Effects when visitors point at or tap an image.

### Hover layout and motion

Opens the visual Hover builder: pick overlay, motion, and where title, caption, and social icons appear on the image.

Use the **Hover** preview panel in the editor to place text and icons and preview animations on a sample image.

### Cursor icon

Cursor style when the pointer is over a gallery image.

**Options:**

- **Pointer** — Use **Pointer**.
- **Magnifying glass** — Use **Magnifying glass**.
- **Loading** — Use **Loading**.
- **Cell** — Use **Cell**.
- **Crosshair** — Use **Crosshair**.
- **Diagonal resize (NESW)** — Use **Diagonal resize (NESW)**.
- **Diagonal resize (NWSE)** — Use **Diagonal resize (NWSE)**.
- **Custom** — Use **Custom**.

### Upload cursor

Cursor shown when hovering images in the admin uploader or editor preview.

### Apply overlay

When enabled, darkens the image on hover using the overlay color and opacity below. Stacks with Zoom, Grayscale, or Lift.

**On:** Visitors see or can use this feature.

**Off:** This feature is hidden or inactive.

### Overlay color

Tint or overlay color used when Apply overlay is enabled.

### Overlay opacity

**Range:** from 0 to 100.

---

## Loading effects

Short animations while images load into the gallery.

### Scale after load (%)

A scale (“pop in”) animation when an image finishes loading.

**Range:** from 0 to 200.

### Animate when in view

Loads each thumbnail only as it scrolls near the viewport, which speeds up the initial page.

**On:** Visitors see or can use this feature.

**Off:** This feature is hidden or inactive.

### Rotate (degrees)

Part of a premium plan or add-on.

A small rotation animation when an image finishes loading.

**Range:** from -100 to 100.

### Horizontal slide (px)

Part of a premium plan or add-on.

Short horizontal motion when an image finishes loading.

**Range:** from -100 to 100.

### Vertical slide (px)

Part of a premium plan or add-on.

Short vertical motion when an image finishes loading.

**Range:** from -100 to 100.

---

## Responsive

How many columns (or slides) show on tablets and phones.

Uses different column or slide counts on tablets and phones. For Polaroid with Uniform size on, tablet/mobile columns come from this panel; desktop uses Uniform columns.

**On:** Tablet and mobile column counts below are applied.

**Off:** The desktop layout is used at all screen sizes.

### Columns (mobile)

Number of columns (or slides) on phones.

**Range:** from 1 to 6.

### Columns (tablet)

Number of columns (or slides) on tablet-sized screens.

**Range:** from 1 to 6.

### Slides to show (tablet)

How many slides show at once on tablets.

**Range:** from 1 to 6.

### Slides to scroll (tablet)

How many slides move per navigation step on tablets.

**Range:** from 1 to 6.

### Slides to show (mobile)

How many slides are visible at once on phones.

**Range:** from 1 to 6.

### Slides to scroll (mobile)

How many slides move per navigation step on phones.

**Range:** from 1 to 6.

---

## Style

Borders, shadows, rounded corners, and optional custom CSS.

### Border width

Thickness of the border around each tile.

**Range:** from 0 to 10.

### Corner radius

Corner rounding for gallery tiles.

**Range:** from 0 to 100.

### Border color

Color of the frame around each tile.

### Shadow size

How far the shadow spreads; larger values feel more lifted.

**Range:** from 0 to 20.

### Shadow color

Color of the drop shadow under tiles.

### Custom CSS

Optional CSS scoped to this gallery wrapper (advanced).

---
