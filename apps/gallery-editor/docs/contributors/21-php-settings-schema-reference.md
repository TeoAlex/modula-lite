# PHP settings schema v2 (grouped & typed)

Reference for the **grouped** gallery settings model. Canonical post meta: **`modula_settings_v2`** (JSON). Legacy flat meta **`modula-settings`** remains for classic admin paths; `Modula\V2\Meta_Sync` syncs flat → grouped on classic save.

## Source files

| Role                                    | Path                                                           |
| --------------------------------------- | -------------------------------------------------------------- |
| PHP source of truth                     | `includes/v2/settings/data/settings-v2-document.php`           |
| Exported JSON (gitignored; do not edit) | `apps/gallery-editor/generated/modula-settings-schema-v2.json` |
| Flat ↔ grouped mapping                 | `includes/v2/settings/class-adapter.php` (`$flat_to_grouped`)  |
| Legacy flat registry                    | `includes/v2/settings/class-field-registry.php`                |
| Sanitization                            | `includes/v2/settings/class-sanitizer.php`                     |
| Meta sync                               | `includes/v2/class-meta-sync.php`                              |

Regenerate after PHP document changes:

```bash
php scripts/generate-modula-settings-schemas.php
```

## Settings groups (high level)

| Group             | Examples                                                                         |
| ----------------- | -------------------------------------------------------------------------------- |
| `general`         | type, uploadPosition, width, height, shuffle                                     |
| `layout`          | gridType, gutter\*, imgSize, imgCrop                                             |
| `lightbox`        | lightbox mode, toolbar, thumbs, download (no `lightbox_` prefix in grouped keys) |
| `captions`        | hideTitle, title/caption colors and font sizes                                   |
| `social`          | Per-network toggles + style; `enableSocial` synced from ≥1 network               |
| `loadingEffects`  | loadedScale, inView, slide/rotate effects                                        |
| `hover`           | effect, cursor, hoverColor, hoverOpacity, `hover_builder` object                 |
| `style`           | border, shadow, customCss                                                        |
| `performance`     | lazyLoad, optimization                                                           |
| `responsive`      | enableResponsive, tablet/mobile columns                                          |
| `slider`          | slider\_\* keys without prefix in group                                          |
| `pagination`      | maxImagesCount, load-more, infinite scroll                                       |
| `filters`         | filters[], dropdownFilters, filterStyle                                          |
| `deeplink`        | modulaDeeplink, customLinkName                                                   |
| `passwordProtect` | enablePassword, password, messages                                               |
| `slideshow`       | enableSlideshow, autoplay, speed                                                 |
| `video`           | autoplayVideos, playIconSize, previewVideo                                       |
| `protection`      | protection, urlProtection, blurProtection                                        |
| `download`        | enableDownload (hub), sizes / buttons / zip (drill)                              |
| `zoom`            | enableZoom (hub), zoomType / window / lens / tint (drill)                        |
| `watermark`       | config + Apply/Remove; `enableWatermark` hidden (auto on Apply)                  |
| `exif`            | enableExif, per-field toggles                                                    |
| `licensing`       | select + credit preview + where it shows (no aux panel)                          |
| `comments`        | commentStatus, toggleComments                                                    |
| `proofing`        | imageProofing, min/max selection                                                 |
| `instagram`       | syncWithInstagram                                                                |

## Types

- **string** — text, enums, colors (hex/rgba)
- **integer** — sliders, counts (`absint` on save)
- **boolean** — toggles (`rest_sanitize_boolean`; `"0"`/`"1"` normalized)
- **array** — e.g. responsive `height`, `filters[]`, `playIconSize`
- **object** — e.g. `gridImageDimensions`, nested builder config

## Items (`modula-images` / v2 images)

Per-row fields live under the `items` section in the v2 document (id, halign, valign, link, video*\*, exif*\*, etc.). Image **storage** architecture (envelope, chunks): [images-v2-storage.md](../../../gallery-shared/docs/images-v2-storage.md).

## Adapter (`Modula\V2\Settings\Adapter`)

- **`to_grouped( $flat )`** — flat `modula-settings` → grouped schema (strips redundant group prefixes, e.g. `slider_` inside `slider` group).
- **`to_flat( $grouped )`** — grouped → flat for legacy consumers.
- Legacy alias: `Modula_Settings_Adapter` delegates to the v2 class.

**Save flow (classic CPT):** `modula-settings` saved → `Meta_Sync` → `Adapter::to_grouped()` → `Sanitizer::sanitize_grouped()` → JSON in `modula_settings_v2`.

**React editor:** reads/writes grouped via `PATCH modula/v2/gallery/{id}/settings` (dual-write to flat when configured). See [15-rest-query-and-cache.md](./15-rest-query-and-cache.md).

## Related

- Add a new setting: [22-php-register-new-setting.md](./22-php-register-new-setting.md)
- Editor form pipeline: [02-schema-and-generated-artifacts.md](./02-schema-and-generated-artifacts.md), [04-adding-fields-and-features.md](./04-adding-fields-and-features.md)
