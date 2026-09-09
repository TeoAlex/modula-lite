# Showcase uses the shared lightbox path

Showcase is a tile layout for click / lightbox, not a special stack. Click mode comes from the same grouped lightbox settings as Masonry, Creative, and the other tile types after settings→config. The gallery editor shows the Lightbox hub for Showcase; the retired Showcase-only “When a photo is clicked” control is not the product path (legacy `clickBehavior` may still exist in saved JSON for fallback mapping only).

Visitor opens go through the lightbox open facade already bound on `Gallery`. Showcase strip slides render `.modula-item-link` via the item-tile view model; they do not use a Showcase-only opener. Slider, Story, and Video stay outside this shared tile lightbox path (`isGalleryTypeWithoutLightbox`).
