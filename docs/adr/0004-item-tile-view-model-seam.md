# Item-tile view model is the ready-item data seam

Layouts and thin hosts get a ready gallery item through one public entry: `getItemTileViewModel` (alias of `getGalleryItemViewModel`). `prepareItemData` stays an implementation detail behind that entry — not a layout-facing API.

Showcase uses the same entry with a strip policy (media + link + hover overlay/figc + socials, natural aspect). It does not force full `GalleryItemMarkup` chrome, but keeps hover-v2 classes and figc/social slots. GalleryItem, SliderItem, and StoryItem remain thin React hosts that call the view model and render Markup (or host-specific chrome).

Pro does not own React tiles. Proofing and related overlays assume stable DOM contracts on tiles that present them: `.modula-item`, a stable item id (Markup sets `data-modula-image-id` from `item.id`), and link class patterns (`modula-item-link` / `tile-inner`, plus `modula-simple-link` when applicable). Showcase keeps `.modula-item` on the strip slide and link `data-image-id` via the view model’s link attrs.

Splitting Markup into smaller presentational modules and moving files into an `item-tile/` folder are out of scope for this decision.
