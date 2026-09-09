# Protection

_Right-click, copy and security_

Watermark, password protection, licensing, and image guardian.

---

## Watermark

Burn text or a logo into gallery image files. Configure the mark (Type → Text or Image), placement, and **Applies to**, then **Watermark images** / **Remove watermark**. There is no On/Off toggle in the takeover editor — turning settings off does not undo burned-in pixels.

Uses global Modula watermark settings unless **Override global watermark** is on.

Hub drill summary: **Not applied** / **Applied** / **N of M applied** from attachment meta (`modula_watermark_applied`), not from a settings flag.

### Type

Part of a premium plan or add-on.

**None** / **Text** / **Image**. Choose Text or Image before applying.

### Override global watermark

Part of a premium plan or add-on.

Overrides global watermark options for this gallery only. When off, Apply uses the site-wide Modula watermark settings.

**On:** This gallery uses its own watermark type, text/image, and placement.

**Off:** Apply uses the global Modula watermark settings.

### Words / Size / Colour

Part of a premium plan or add-on.

Text watermark content. Uses a system font on the server (no bundled typefaces).

### File / Width

Part of a premium plan or add-on.

Media attachment ID for the watermark graphic, and max width in pixels (0 = automatic). Height remains available in the classic metabox.

### Position

Part of a premium plan or add-on.

Nine-point grid: corners, mid-edges, and center.

### Distance from the edge

Part of a premium plan or add-on.

Space from the edge of the image (px).

### Opacity

Part of a premium plan or add-on.

0–100 strength of the burned-in mark.

### Applies to

Part of a premium plan or add-on.

**All N images** or **Selected only** (click tiles in the live preview while Selected only is active).

### Keep originals without watermark

Part of a premium plan or add-on.

Keeps unwatermarked files so you can restore them later.

**On:** Backups are kept for Remove watermark.

### Watermark images

Part of a premium plan or add-on.

Burns the configured mark into the chosen images via Apply (not on save).

### Remove watermark

Part of a premium plan or add-on.

Restores from backups when available.

---

## Image Guardian

Per-gallery deterrents (right-click, drag, blur, optional URL protection). Site-wide protection is configured under **Modula → Settings → Protection → Image Guardian** (Pro).

### Block right-click on images

Part of a premium plan or add-on (`modula-image-guardian`).

Prevents the browser context menu on gallery images (and lightbox when open).

### Message shown instead

Part of a premium plan or add-on.

Small on-screen notice when right-click is blocked. Leave empty for the default: “This content is protected.” Editable and translatable (set your copyright line; translate via your multilingual plugin).

### Block dragging images out

Part of a premium plan or add-on.

Blocks drag-and-drop of gallery images.

### Blur images when leaving the tab

Part of a premium plan or add-on.

Blurs gallery tiles when the browser tab loses focus.

### Hide image URLs

Part of a premium plan or add-on.

Rewrites gallery image URLs through a protected endpoint (gallery-only; not used by site-wide protection).
