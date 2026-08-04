# Config and Redux pipeline

Grouped v2 settings → flat `config` → Redux store. **Same pipeline** as settings-editor preview; keep in sync when adding settings.

## Redux store (`gallery-shared/store/`)

| Slice                    | Role                                                                                  |
| ------------------------ | ------------------------------------------------------------------------------------- |
| `gallery`                | `settings` (grouped), `config` (flat), `metadata`, `fetchFunction` for server catalog |
| `items`                  | Gallery rows (images, video, content blocks)                                          |
| `pagination`             | Client or server mode, current page, per-page                                         |
| `filtering`              | Active filters, enabled flag                                                          |
| `galleryApi` (RTK Query) | Server-side item pages when `catalogApi.itemsUrl` set                                 |

`createGalleryStore(preloadedState)` in `store/index.js`.

## Bootstrap normalizer

`gallery-shared/utils/preloadState.js` — **`buildPreloadedState(data, element)`**:

1. Read `data.settings` (grouped v2)
2. `settingsToConfig(settings, { inView })` → `state.gallery.config`
3. Optional `mergeLegacyJsConfig` when `data.legacyJsConfig` present
4. Items array → `items` slice (editor preview may inject page-break pseudo-items)
5. `pagination` / `filtering` from bootstrap or derived via `paginationFromSettings.js`
6. `buildCatalogFetchFunction(catalogApi.itemsUrl)` → bound server fetcher

Gallery id: from `data.galleryId`, element `id`, or generated fallback (`normalizeGalleryDomId`).

## settingsToConfig

`gallery-shared/utils/settingsToConfig.js` — primary mapping from grouped schema to layout/lightbox/caption keys.

Consumers read **`state.gallery.config`**, not raw grouped settings, in layouts and hooks.

Sub-mappers:

- `lightboxSettingsToFancyboxOpts.js`
- `sliderSettingsToCarousel.js` / `storySettingsToCarousel.js`
- `mergeLegacyJsConfig.js` — Pro extensions not yet in grouped schema

**After PHP schema changes:** update `settingsToConfig.js` and [`frontend-settings-parity-matrix.md`](../../../gallery-shared/docs/frontend-settings-parity-matrix.md).

## Item preparation

Server-side PHP item processor applies image sizes, hover classes, link modes, Pro filters.

Client-side: `prepareItemData.js`, `galleryItemViewModel.js` shape rows for `GalleryItem` / lightbox slides.

## Server pagination / filtering

When `pagination.mode` or filtering is server-driven:

- PHP sets `catalogApi.itemsUrl` → `modula/v2/gallery/{id}/items`
- `galleryApi` RTK Query endpoints in `store/api/galleryApi.js`
- `clientLogic.js` coordinates refetch on filter/page change

## Legacy flat config fallback

Galleries without `modula_settings_v2` meta may ship pre-flat `config` in JSON. `preloadState` and `mergeLegacyJsConfig` bridge into the same store shape.

## How to extend

### New setting affects gallery UI

1. PHP v2 document field (if persisted).
2. `settingsToConfig.js` — map grouped path → flat key.
3. Read `config.yourKey` in layout/hook/component.
4. Update parity matrix row to **done**.
5. Regenerate settings-editor schemas; test preview + frontend.

### New client-only Redux field

Prefer extending an existing slice. If adding slice reducer, register in `store/index.js` and preload defaults in `buildPreloadedState`.

## Related

- [03-layouts-and-components.md](./03-layouts-and-components.md)
- [05-pro-runtime-and-parity.md](./05-pro-runtime-and-parity.md)
- [settings-editor 02](../../../settings-editor/docs/contributors/02-schema-and-generated-artifacts.md) — schema source
