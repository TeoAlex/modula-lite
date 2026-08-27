# LLM feature playbook

Single entry for agents changing **visitor gallery** behaviour. Use with [modula-frontend-gallery skill](../../SKILL.md) and [`frontend-settings-parity-matrix.md`](../../../gallery-shared/docs/frontend-settings-parity-matrix.md).

## Before you code

1. Read [01-architecture-and-bootstrap.md](./01-architecture-and-bootstrap.md) if unfamiliar with bootstrap.
2. Identify layer: **PHP bootstrap**, **settingsToConfig**, **layout**, **lightbox/filter/pagination**, **Pro runtime**, or **SCSS**.
3. If the setting is persisted in v2 schema, coordinate with settings-editor ([04](../../../gallery-editor/docs/contributors/04-adding-fields-and-features.md)) and regenerate schemas.
4. Shared code lives in **`apps/gallery-shared/`**, not only `frontend-gallery/`.

## Decision tree

```text
Does it change grouped v2 settings consumed on frontend?
├─ YES → settings-v2-document.php + settingsToConfig.js + parity matrix
│         ├─ Layout math? → gallery-shared/layouts/*
│         ├─ Lightbox? → lightbox/* + lightboxSettingsToFancyboxOpts.js
│         ├─ Captions/social/CSS? → GalleryDynamicStyle.jsx
│         ├─ Pro-only / legacy? → mergeLegacyJsConfig.js + 05
│         └─ Editor preview too? → settings-editor [20](../../../gallery-editor/docs/contributors/20-gallery-shared-preview-bridge.md) + eagerLayouts.js
└─ NO → item-level or infrastructure
          ├─ Item shape / image sizes? → PHP item processor (php-item)
          ├─ Server page of items? → galleryApi + REST items endpoint
          ├─ Bootstrap JSON field? → PHP shortcode + preloadState.js
          └─ Bundle entry only? → frontend-gallery/index.jsx + webpack
```

## Recipes

### Map new grouped setting to frontend UI

1. Confirm field exists in `settings-v2-document.php`.
2. Add mapping in `gallery-shared/utils/settingsToConfig.js`.
3. Consume `config` in component/layout/hook.
4. Update parity matrix → **done**.
5. `npm run build:frontend-gallery`; smoke preview + frontend.

### Add new gallery layout type

Follow [03-layouts-and-components.md](./03-layouts-and-components.md) § new layout + PHP `general.type` enum + eager preview loader.

### Fix preview ≠ frontend mismatch

1. Compare `buildPreloadedState` inputs (bootstrap vs DOM).
2. Diff `settingsToConfig` output in preview store vs frontend store.
3. Check `metadata.displayContext` — preview disables lightbox/filters/pagination intentionally.
4. See [settings-editor 20](../../../gallery-editor/docs/contributors/20-gallery-shared-preview-bridge.md).

### Add Fancybox / lightbox option

1. Grouped field under `lightbox` in PHP schema.
2. `lightboxSettingsToFancyboxOpts.js` + `buildLightboxV6Opts.js`.
3. Test fancybox and non-fancybox link modes.

### Server-side pagination or filter change

1. PHP `modula/v2/gallery/{id}/items` handler.
2. `preloadState.js` / `paginationFromSettings.js` bootstrap shape.
3. `store/api/galleryApi.js` + `PaginationControls` / `FilterBar`.

### Pro behaviour without grouped field yet

1. `legacyJsConfig` in PHP bootstrap.
2. `mergeLegacyJsConfigIntoConfig`.
3. `useGalleryProRuntime` or extension-specific hook.
4. Plan migration to v2 schema; document in parity matrix as **partial**.

## Grep hints

| Looking for      | Pattern                                                       |
| ---------------- | ------------------------------------------------------------- |
| Config key usage | `rg 'config\\.yourKey' apps/gallery-shared`                   |
| Settings mapping | `settingsToConfig.js`, parity matrix                          |
| Layout by type   | `LAYOUT_LOADERS` in `layouts/index.js`                        |
| Lightbox         | `useModulaGalleryLightbox`, `lightboxSettingsToFancyboxOpts`  |
| Bootstrap        | `buildPreloadedState`, `loadGalleryData`                      |
| Preview parity   | `displayContext`, `eagerLayouts.js`, `previewCatalogPages.js` |
| Pro DOM hooks    | `useGalleryProRuntime`                                        |

## PR checklist

- [ ] `settingsToConfig` updated if grouped setting changed
- [ ] Parity matrix row updated
- [ ] Settings-editor preview smoke-tested when STC changed
- [ ] Frontend shortcode smoke-tested (DOM bootstrap)
- [ ] Lazy layout still works on frontend; eager map updated for preview if new type
- [ ] SCSS built (`npm run build:frontend-gallery`)
- [ ] Lite vs Pro behaviour verified if gated
- [ ] No duplicate mapping only in PHP or only in React without the other path

## Full doc index

| #   | Doc                                                                  |
| --- | -------------------------------------------------------------------- |
| 01  | [Architecture and bootstrap](./01-architecture-and-bootstrap.md)     |
| 02  | [Config and Redux pipeline](./02-config-and-redux-pipeline.md)       |
| 03  | [Layouts and components](./03-layouts-and-components.md)             |
| 04  | [Lightbox, filters, pagination](./04-lightbox-filters-pagination.md) |
| 05  | [Pro runtime and parity](./05-pro-runtime-and-parity.md)             |
| 06  | This playbook                                                        |

Settings-editor mirror: [17-llm-feature-playbook.md](../../../gallery-editor/docs/contributors/17-llm-feature-playbook.md), [20-gallery-shared-preview-bridge.md](../../../gallery-editor/docs/contributors/20-gallery-shared-preview-bridge.md).

Cursor skills: [hover](../../../gallery-editor/components/hover-effect-builder/SKILL.md), [upsell](../../../gallery-editor/components/upsell/SKILL.md).
