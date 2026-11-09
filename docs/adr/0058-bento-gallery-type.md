# Bento is a gallery type whose tile shapes are computed, never stored

The product wants a bento-box gallery: a tight grid of rounded tiles in mixed sizes, one large tile giving each stretch a focal point. Custom grid can already draw that, but the author sizes every tile by hand. Bento is the same look with no manual work.

**Bento** is a new gallery type, `general.type = bento`. Each tile's span comes from the item and its position in the gallery order, through one pure module in `apps/gallery-shared` that the visitor gallery and the editor preview both call:

- An image or video with a landscape ratio is a wide tile (2×1), a portrait one is a tall tile (1×2), anything close to square is a small tile (1×1).
- A large tile (2×2) appears on a fixed rhythm: the first item, then about every sixth. The rhythm counts visible items, so a filtered view or a page starts with a large tile again.
- An item with no ratio of its own (content block, shortcode) is a wide tile. The `width`×`height` stored on the row (the content block create defaults, Custom grid spans) is not read.
- Tiles are placed in gallery order on a grid of equal square cells. A tile that does not fit where it lands takes a smaller shape. The last tiles may change shape, and may span more than two columns, so the grid always closes as a full rectangle. Order is never changed to fill a gap.

The same order, items and column count always give the same layout. Nothing is stored per item, so the editor canvas has no resize handles on Bento: the author changes the layout by reordering, and an author who wants to size tiles by hand uses Custom grid.

The image fills its tile (`object-fit: cover`) and is framed by the item's existing focus point. The grid tracks are the existing column settings (desktop, tablet, mobile), with a minimum of two; the layout is computed again for each. Bento adds no settings: it reuses columns, gutter and border radius, and choosing the type stamps 4 / 3 / 2 columns, a 12px gutter on every breakpoint and a 16px radius over the gallery's current values. Filters, pagination and load more work as on Masonry, with the layout computed over the visible items.

Bento is paid, gated like BnB, Story and Showcase: the layout code lives in Lite's `gallery-shared`, the type is listed in `proEnhancements.base` of the settings document, and Compatible Pro unlocks it (ADR 0034). Pro ships no layout code. A Bento gallery on a site without Compatible Pro renders as Masonry (`grid`), the fallback Freeform uses. Bento exists in the Beta editor only and on galleries only; the classic editor and albums do not offer it.

Considered: preset templates the author picks from, repeated over the gallery. Rejected because the photos would be cropped into slots chosen without them, and the author would have to match photos to slots. Considered: a per-item override ("make this one large"). Rejected for the first version because it is a stored span, which is what Custom grid is for. Considered: layout code in Pro, registered through a new extension point. Rejected because every other paid type ships in Lite behind the same gate and the layout registry (ADR 0002) would have to open to outside entries. Considered: free-text tiles as in the reference designs. Not needed, content blocks are already gallery items. Considered: a "tile size" control in place of columns. Rejected because the column fields already exist per breakpoint; help text explains that a tile takes one or two columns.

Decided 2026-11-09. Spec: `.scratch/bento-gallery/`.
