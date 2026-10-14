# Layouts and components

`Gallery.jsx` routes to layout components by `config.type`. All layouts live in `gallery-shared/`.

## Gallery shell (`components/Gallery.jsx`)

Responsibilities:

- Select layout via `getLayoutLoader(layoutType)` (lazy `import()`)
- `grid` + `grid_type === 'automatic'` → **`justified-grid`** layout alias
- `GalleryDynamicStyle` — captions, social, filters, pagination, loading FX, custom CSS
- `GalleryTitle` — gallery heading when enabled
- `FilterBar` / `PaginationControls` when enabled (hidden in settings-editor preview)
- Hooks: `useModulaGalleryLightbox`, `useGalleryInView`, `useGalleryImageLoaded`, `useGalleryProRuntime`, `useGalleryRootClasses`

Preview may pass **eager** layout components via `GalleryPreviewEagerLayoutsContext` (no Suspense).

## Layout registry (`layouts/index.js` + `eagerLayouts.js`)

Lazy loaders live in `layouts/index.js`; sync eager components for preview live in `layouts/eagerLayouts.js`. Both validate keys against `layoutTypes.js` (`GALLERY_LAYOUT_TYPES`). See ADR 0002.

| `config.type`      | Component                                                                                          |
| ------------------ | -------------------------------------------------------------------------------------------------- |
| `creative-gallery` | `CreativeGalleryLayout`                                                                            |
| `justified-grid`   | `JustifiedGridLayout`                                                                              |
| `custom-grid`      | `CustomGridLayout`                                                                                 |
| `freeform`         | `FreeformLayout` (whole-catalog cell composition with automatic device paint)                                          |
| `grid`             | `MasonryLayout`                                                                                    |
| `slider`           | `SliderLayout`                                                                                     |
| `story`            | `StoryLayout`                                                                                      |
| `uniform-grid`     | `UniformGridLayout`                                                                                |
| `fit-grid`         | `FitGridLayout`                                                                                    |
| `video`            | `VideoLayout`                                                                                      |
| `bnb`              | `BnbLayout`                                                                                        |
| `parallax-masonry` | `ParallaxMasonryLayout`                                                                            |
| `polaroid`         | `PolaroidGalleryLayout`                                                                            |
| `showcase`         | `ShowcaseLayout` (portfolio strip; item-tile VM + bespoke strip; shared lightbox via Gallery bind) |
| `template`         | `TemplateLayout`                                                                                   |
| unknown            | `BaseLayout` (fallback)                                                                            |

Layout math helpers: `packeryLayout.js`, `justifiedLayout.js`, `customGridLayout.js`, `polaroidTransform.js`, parallax subfolder, `layouts/showcase/`.

## Item rendering

Ready-item **data** comes from the [item-tile view model](../../../../CONTEXT.md) (`getItemTileViewModel`). `prepareItemData` is not a layout API. Markup stays presentational.

| File                                 | Role                                                                                        |
| ------------------------------------ | ------------------------------------------------------------------------------------------- |
| `galleryItemViewModel.js`            | Public ready-item data entry (item-tile VM)                                                 |
| `GalleryItem.jsx`                    | Thin host: VM + Markup, hover/link/lightbox                                                 |
| `GalleryItemMarkup.jsx`              | Image, captions, social icons                                                               |
| `EmbeddedGalleryItem.jsx`            | Content blocks / embedded HTML                                                              |
| `SliderItem.jsx` / `StoryItem.jsx`   | Thin hosts: carousel-specific Markup                                                        |
| `layouts/showcase/ShowcaseSlide.jsx` | Strip host: same VM + hover overlay/figc/socials; opens via lightbox open facade on Gallery |
| `tileFrameStyle.js`                  | Border/radius/shadow from settings                                                          |

Hover effect classes come from PHP item processor + hover builder schema ([hover skill](../../../gallery-editor/components/hover-effect-builder/SKILL.md)).

## Video gallery

`layouts/VideoLayout.jsx` + `video/`:

- `VideoGalleryMainPlayer.jsx` — active player
- `VideoGalleryPlaylistItem.jsx` — sidebar list
- `loadYouTubeIframeApi.js` / `loadVimeoPlayerApi.js`
- `videoGalleryModel.js` — source normalization

## Dynamic styles

`GalleryDynamicStyle.jsx` injects `<style>` from `config` + `settings` (caption fonts/colors, filter chips, pagination chrome, loading animation). Keep CSS variables aligned with PHP inline CSS for non-React legacy galleries where applicable.

## Loading effects

`useGalleryInView` + `useGalleryImageLoaded` toggle classes for scale/rotate/slide entrances when `config.inView` / loading effect settings enabled.

## How to extend

### New layout type

1. Create `gallery-shared/layouts/YourLayout.jsx`.
2. Register lazy loader in `layouts/index.js` and sync component in `layouts/eagerLayouts.js` (add type to `layoutTypes.js` if new).
3. Add `settingsToConfig` mapping for `general.type` enum (PHP schema).
4. Add SCSS under `apps/frontend-gallery/` or shared partial if needed.
5. Add row to manual QA matrix in README.

### Layout-specific setting

1. Map in `settingsToConfig.js`.
2. `useSelector(state => state.gallery.config)` in layout.
3. Update parity matrix.

## Related

- [04-lightbox-filters-pagination.md](./04-lightbox-filters-pagination.md)
- [02-config-and-redux-pipeline.md](./02-config-and-redux-pipeline.md)

Freeform stores occurrence rectangles in `freeform.placements` (id, x, y, w, h, z), independently of Custom Grid row cells. The field registry mirrors it as `freeform_placements` for the existing flat/grouped metadata synchronization. `freeformGeometry.js` converts the 24-column square-cell composition using gallery spacing; catalog order remains DOM and lightbox order. `FreeformSurface` paints the same tiles in preview and visitor contexts. The Beta editor supplies `FreeformEditorLayout` through its eager map for transient pointer gestures and a single settings-history commit on release. Item sidebars provide forward/backward and front/back actions through the same settings-history boundary; ties paint in catalog order. The optional `catalogIndex` passed by Freeform keeps duplicate occurrence selection independent. Stacking never reorders the catalog array.

`freeformPaint` is the shared automatic device conversion. Tablet retains cell geometry at the measured width; mobile stacks full-width tiles in catalog order, with height from the saved cell-span ratio (`h / w`) and the current gallery gap. This ratio stays independent of a viewport's pixel gutters; no desktop pixel width or device override is stored. Device selection uses the existing container breakpoints and the editor's forced preview viewport. Responsive paint is automatic even when the legacy responsive toggle is off. The gap follows the painted device (`freeformDeviceGutter`): `gutter` on desktop, `tabletGutter` between tablet cells, `mobileGutter` between stacked mobile tiles, each falling back to `gutter` when unset. Unlike the column layouts, the device gaps apply even when the responsive toggle is off. Surface height follows painted bottoms, including fractional mobile heights; empty visitor catalogs have height zero. Tablet/mobile preview offers no drag/resize and disables stacking without changing saved desktop data or settings history. Catalog reconciliation and Pro-loss fallback remain subsequent slices.

Custom Grid's eager `CustomGridEditorLayout` owns RGL and `InteractionGridGuide`; the lazy visitor entry remains `CustomGridLayout` with its existing packer. Guides consume the layout's resolved rectangle and metrics and have no placement authority. Freeform also supplies its snapped fine-grid rectangle to the same transient helper. Neither guides, stacking controls nor Freeform pointer gestures belong to the visitor bundle.
