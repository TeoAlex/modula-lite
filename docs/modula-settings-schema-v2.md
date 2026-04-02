# Modula settings schema v2 (grouped & typed)

Scop: structură țintă pentru setările galeriei, grupată și tipată. **Meta canonic pentru JSON v2:** `modula_settings_v2` (underscore), salvat ca JSON. Meta legacy pentru formularul admin vechi rămâne `modula-settings` (flat). La salvare prin fluxul clasic, `modula-settings` este sincronizat în v2 de `Modula\V2\Meta_Sync` (vezi `includes/v2/class-meta-sync.php`).

## Fișiere

- **`includes/v2/settings/data/settings-v2-document.php`** (sursă) / **`apps/settings-editor/generated/modula-settings-schema-v2.json`** (export) — schema țintă: grupuri, chei, tipuri și valori implicite. Conține și câteva exemple de mapare flat → grouped.

## Grupuri (settings)

| Grup | Conține |
|------|--------|
| `general` | type, uploadPosition, width, height [desktop, tablet, mobile], randomFactor, shuffle |
| `layout` | gridType, gridRowHeight, gridJustifyLastRow, gridImageSize, gridImageDimensions, gutter*, imgSize, imgCrop, gridImageCrop |
| `lightbox` | lightbox, showNavigation, openOn, loop, showTitle, showCaption, captionPosition, keyboard, toolbar, thumbs, download, infobar, backgroundColor, etc. (fără prefix lightbox_ în chei) |
| `captions` | hideTitle, titleColor, titleFontSize*, captionColor, captionFontSize*, gallery title, font weights |
| `social` | enableSocial, enableTwitter/Facebook/…, emailSubject/Message, socialIcon* |
| `loadingEffects` | loadedScale, inView, loadedRotate, loadedHSlide, loadedVSlide |
| `hover` | effect, cursor, hoverColor, hoverOpacity |
| `style` | borderSize, borderRadius, borderColor, shadowSize, shadowColor |
| `performance` | lazyLoad, optimization options |
| `responsive` | enableResponsive, tabletColumns, mobileColumns |
| `slider` | setări fără prefix: imageSize, imageDimensions, syncing, autoplay, arrows, arrowsInside, dots, slidesToShow, tabletSlides, etc. (flat: slider_*) |
| `pagination` | maxImagesCount, enablePagination, enableInfiniteScroll, enableLoadMore, pagination* |
| `filters` | filters[], dropdownFilters, filterClick, allFilterLabel, filterStyle, positioning, collapsible |
| `deeplink` | modulaDeeplink, customLinkName |
| `passwordProtect` | enablePassword, password, passwordProtectUsername/Text |
| `slideshow` | enableSlideshow, enableAutoplay, pauseOnHover, slideshowSpeed |
| `video` | autoplayVideos, loopVideos, showVideoIcon, playIconSize, previewVideo, etc. |
| `protection` | protection, urlProtection, blurProtection |
| `download` | enableDownload, downloadImageSizes, downloadAll* |
| `zoom` | enableZoom, zoomOnHover, zoomType, zoomWindow*, zoomLens* |
| `watermark` | enableWatermark, watermarkImage, watermarkPosition, watermarkMargin, etc. |
| `exif` | enableExif, exifCamera, exifLens, exifShutterSpeed, etc. |
| `licensing` | imageLicensing, displayWithDescription, showOnLightbox |
| `comments` | commentStatus, toggleComments, startCollapsed |
| `proofing` | imageProofing, minSelection, maxSelection, login/expire options |
| `instagram` | syncWithInstagram |
| `customizations` | style (CSS), lastVisitedTab |

## Tipuri (din cod + payload)

- **string** – text, enum-uri (ex.: lightbox: "fancybox" | "no-link" | …), culori (hex/rgba).
- **number** – integer; în cod: `absint()`, `data_type: 'number'`, ui-slider.
- **boolean** – toggle-uri; în cod: `rest_sanitize_boolean`, `data_type: 'bool'`. Normalizare: `"0"`/`"1"` sau `true`/`false`.
- **array** – `height` [desktop, tablet, mobile], `filters` [], `playIconSize` [3 ints].
- **object** – `grid_image_dimensions` { width, height }, `slider_image_dimensions`, etc.

## Items (modula-images)

Fiecare element din `modula-images` are: `id` (number), `halign`, `valign`, `link`, `target`, `width`, `height`, `togglelightbox`, `hide_title`, `filters`, câmpuri video_*, exif_*, `image_licensing`. Schema tipată pentru items este în documentul v2 (PHP / JSON generat) → `items`.

## Adaptor (flat ↔ grouped)

**Implementare:** `\Modula\V2\Settings\Adapter` în **`includes/v2/settings/class-adapter.php`**. Maparea flat → `(group, key)` este în **`$flat_to_grouped`**.

**Alias legacy (backward compatibility):** clasa **`Modula_Settings_Adapter`** din `includes/public/helpers/class-modula-settings-adapter.php` delegă la `\Modula\V2\Settings\Adapter`.

- **`to_grouped( $flat )`** — transformă setările flat (`modula-settings`) în structura grupată (schema v2). În grupuri, prefixele redundante sunt eliminate (ex.: în `slider` nu mai există prefix `slider_`, în `lightbox` nu mai există `lightbox_`).
- **`to_flat( $grouped )`** — transformă grouped înapoi în flat (compatibilitate admin / preview legacy).
- Normalizare: `"0"`/`"1"` → boolean, string numeric → number.

**Flux actual la save (CPT clasic):** `modula-settings` (flat) este salvat de WordPress → `Meta_Sync` apelează `Adapter::to_grouped()` → `Sanitizer::sanitize_grouped()` → JSON în **`modula_settings_v2`**. La citire pentru v2 folosești `modula_settings_v2`; pentru cod care încă cere flat, `modula-settings` sau `to_flat()` după grouped.

## Tipuri deduse din cod

- **sanitize_settings** (class-modula-cpt.php): `absint` → number; `rest_sanitize_boolean` → boolean; `sanitize_text_field` → string; `Modula_Helper::sanitize_rgba_colour` → string (color); `height` array → array of int.
- **Modula_CPT_Fields_Helper:** `data_type` = text | number | bool; `type` = toggle → bool, color → string, ui-slider → number, responsiveInput → array of number, image-size / dimensions → object.
