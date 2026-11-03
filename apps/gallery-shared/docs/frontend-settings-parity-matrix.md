# Frontend settings parity matrix (v2 schema → React gallery)

Source of truth for settings-editor → frontend-gallery integration. Status values: **done**, **partial**, **missing**, **admin-only**, **php-item**.

Legend:

- **STC** = mapped in `apps/gallery-shared/utils/settingsToConfig.js`
- **React** = consumed by gallery-shared components at runtime
- **PHP** = applied server-side (item processor, shortcode bootstrap, inline CSS)

## general

| Field          | Legacy            | STC | React                 | Status     |
| -------------- | ----------------- | --- | --------------------- | ---------- |
| type           | layout routing    | yes | Gallery.jsx           | done       |
| width          | gallery width CSS | yes | GalleryDynamicStyle   | done       |
| alignment      | gallery horizontal placement | yes | GalleryDynamicStyle   | done       |
| height [d,t,m] | creative height   | yes | layouts               | done       |
| randomFactor   | packery           | yes | CreativeGalleryLayout | done       |
| shuffle        | item order        | —   | —                     | php-item   |
| uploadPosition | editor only       | —   | —                     | admin-only |

## layout

| Field                                                      | Legacy          | STC | React                 | Status   |
| ---------------------------------------------------------- | --------------- | --- | --------------------- | -------- |
| gridType / gutters / rowHeight / lastRow                   | grid math       | yes | layouts               | done     |
| uniformGridTileAspect\*                                    | uniform cells   | yes | UniformGridLayout     | done     |
| parallaxOverlay\* / parallaxCaption / parallaxMotionPreset | parallax chrome | yes | ParallaxMasonryLayout | done     |
| gridImageSize / imgSize / imgCrop                          | WP sizes        | —   | —                     | php-item |

## lightbox

| Field             | Legacy           | STC                | React                    | Status  |
| ----------------- | ---------------- | ------------------ | ------------------------ | ------- |
| lightbox mode     | link vs fancybox | yes                | useModulaGalleryLightbox | done    |
| Fancybox toggles  | lightbox v6      | yes (lightboxOpts) | Fancybox                 | done    |
| downloadAllButton | Pro download     | partial            | lightbox toolbar         | partial |

## captions

| Field                                         | Legacy             | STC | React                                  | Status  |
| --------------------------------------------- | ------------------ | --- | -------------------------------------- | ------- |
| hideTitle / hideDescription                   | overlay            | yes | GalleryItemMarkup                      | done    |
| title/caption colors, sizes, weights          | dynamic CSS        | yes | GalleryDynamicStyle                    | done    |
| compactCaptionPopover / compactCaptionMinSize | small-tile popover | yes | GalleryItemMarkup + compactCaptionTile | done    |
| mobileTitleFontSize / mobileCaptionFontSize   | responsive CSS     | —   | GalleryDynamicStyle                    | done    |
| mobileCaptionCopy                             | mobile UX          | yes | config                                 | partial |
| hideGalleryTitle                              | legacy templates   | —   | —                                      | missing |

## social

| Field                        | Legacy                | STC | React                               | Status |
| ---------------------------- | --------------------- | --- | ----------------------------------- | ------ |
| enableSocial + networks      | tile + LB share       | yes | prepareItemData / lightbox          | done   |
| Pro tile download (one image)| modula_extra_socials  | —   | prepareItemData + item download     | done   |
| emailSubject / emailMessage  | share templates       | yes | socialShareUrls                     | done   |
| socialDesktopCollapsed       | hide on desktop       | yes | prepareItemData (not for an `inlineSocial` hover: Social strip) | done   |
| socialIconColor/Size/Padding | dynamic CSS           | yes | GalleryDynamicStyle                 | done   |
| tile share URLs              | jQuery click handlers | —   | socialShareUrls + GalleryItemMarkup | done   |

## loadingEffects

| Field                                                    | Legacy         | STC | React                              | Status |
| -------------------------------------------------------- | -------------- | --- | ---------------------------------- | ------ |
| inView                                                   | lazy reveal    | yes | useGalleryInView                   | done   |
| loadedScale / loadedRotate / loadedHSlide / loadedVSlide | CSS animations | yes | GalleryDynamicStyle + root classes | done   |

The loading effects play only while `motion.entrance` resolves to `custom` (`playsLoadingEffects`, `config.playsLoadingEffects`).

## motion

| Field    | Legacy | STC | React                                                        | Status                  |
| -------- | ------ | --- | ------------------------------------------------------------ | ----------------------- |
| entrance | —      | —   | useGalleryEntrance (catalog tracks, `motion/playEntrance.js`) | done                    |
| speed    | —      | —   | useGalleryEntrance (entrance durations and delays); hover preset timings (`resolveGalleryHoverBuilder`) | done                    |
| phones   | —      | —   | `useGalleryMotionAllowed` ("Treat as a phone under", re-read on resize): no entrance, `.modula-motion-held` (hover moves and loading effects still), no pointer moves, no This layout motion | done |
| hover    | PHP item classes (`Motion_Settings::played_hover_builder`) | —   | preview tiles: `resolveGalleryHoverBuilder`; Tilt / Pan: `useHoverPointer` | done |
| widen    | —      | —   | Justified only (`playsLayoutMotion`): `JustifiedGridLayout` (`--modula-widen` widths, images cover) + `motion/widenOnHover.js` | done |
| movePrints | —    | —   | Polaroid only (`playsLayoutMotion`): `.modula-polaroid-gallery--movable` + `motion/movePrints.js` (mouse / pen) | done |

## hover

| Field                              | Legacy           | STC | React               | Status                     |
| ---------------------------------- | ---------------- | --- | ------------------- | -------------------------- |
| builder                            | hover v2 classes | —   | —                   | php-item + \_hover-v2.scss |
| cursor / hoverColor / hoverOpacity | CSS vars         | yes | GalleryDynamicStyle | done                       |

## style

| Field             | Legacy             | STC | React               | Status |
| ----------------- | ------------------ | --- | ------------------- | ------ |
| border* / shadow* | tile frame         | yes | tileFrameStyle.js   | done   |
| customCss         | inline gallery CSS | —   | GalleryDynamicStyle | done   |

## performance

| Field                | Legacy            | STC | React                 | Status     |
| -------------------- | ----------------- | --- | --------------------- | ---------- |
| lazyLoad             | native + data-src | yes | GalleryItemMarkup img | done       |
| enableOptimization\* | admin/backend     | —   | —                     | admin-only |

## responsive

| Field                                            | Legacy      | STC | React                | Status |
| ------------------------------------------------ | ----------- | --- | -------------------- | ------ |
| enableResponsive / tabletColumns / mobileColumns | breakpoints | yes | useResponsiveColumns | done   |

## polaroid / slider / story / showcase

| Field              | Legacy             | STC | React                 | Status |
| ------------------ | ------------------ | --- | --------------------- | ------ |
| polaroid.\*        | polaroid layout    | yes | PolaroidGalleryLayout | done   |
| slider.\* carousel | Fancyapps carousel | yes | SliderLayout          | done   |
| story.\*           | story carousel     | yes | StoryLayout           | done   |
| showcase.\*        | portfolio strip    | yes | ShowcaseLayout        | done   |
| video.showPlaylistScrollbar | playlist chrome | yes | VideoLayout + drag scroll | done |
| video.maxHeight | Video wrap max-height | yes | GalleryDynamicStyle CSS var + SCSS | done |

## pagination

| Field                                              | Legacy      | STC | React                                    | Status |
| -------------------------------------------------- | ----------- | --- | ---------------------------------------- | ------ |
| enablePagination / infinite / loadMore             | paging mode | yes | paginationFromSettings                   | done   |
| maxImagesCount\*                                   | per page    | yes | pagination slice                         | done   |
| paginationColor / activePaginationColor / position | chrome CSS  | yes | GalleryDynamicStyle + PaginationControls | done   |
| themeInheritControls                               | —           | yes | root class + chrome CSS gate            | done   |

## filters

| Field                                           | Legacy           | STC            | React                           | Status  |
| ----------------------------------------------- | ---------------- | -------------- | ------------------------------- | ------- |
| filters list                                    | FilterBar labels | bootstrap      | FilterBar                       | done    |
| filterStyle / colors / dropdown / defaultActive | Pro filter UX    | yes            | FilterBar + GalleryDynamicStyle | done    |
| filterClick                                     | legacy JS        | legacyJsConfig | FilterBar                       | partial |

## Pro extensions

| Group      | STC                                     | React                           | Status                                                  |
| ---------- | --------------------------------------- | ------------------------------- | ------------------------------------------------------- |
| deeplink   | yes + legacyJsConfig                    | useGalleryProRuntime            | done                                                    |
| download   | yes                                     | lightbox + tile socials + download-all | partial (no-socials hover placement still classic-only) |
| zoom       | yes                                     | useGalleryProRuntime            | partial                                                 |
| protection | yes                                     | useGalleryProRuntime            | done                                                    |
| exif       | yes                                     | lightbox captionExtraHtml (Pro) | done (HTML in Pro; Lite merges opaque captionExtraHtml) |
| comments   | yes (lightboxOpts + bootstrap metadata) | lightbox v6 + Pro bundle        | done (UI in Pro; editor preview admin-only)             |
| slideshow  | lightboxOpts                            | Fancybox                        | done                                                    |

## Pipeline notes

- V2 shortcode sends grouped `settings` + optional `legacyJsConfig` (Pro shim via `modula_gallery_settings`).
- Frontend derives flat `config` via `settingsToConfig(settings, { legacyJsConfig, galleryId })`.
- Fallback: empty grouped settings → legacy `data.config`.
