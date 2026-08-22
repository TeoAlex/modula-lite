# Pro runtime and settings parity

Pro extension behaviour on the React frontend: legacy bridge, DOM hooks, and the parity matrix.

## Legacy jsConfig bridge

Pro extensions historically exposed flat keys via `Modula_Shortcode::get_jsconfig()` and `modula_gallery_settings` filters.

PHP bootstrap may include **`legacyJsConfig`** alongside grouped v2 `settings`.

`gallery-shared/utils/mergeLegacyJsConfig.js`:

- `groupedUiSettingsToConfig` — baseline from grouped settings
- `mergeLegacyJsConfigIntoConfig` — overlay Pro keys not yet in schema

When adding a Pro setting to grouped v2, migrate mapping from legacy bridge into `settingsToConfig.js` and mark parity matrix **done**.

## Pro runtime hook

`hooks/useGalleryProRuntime.js` — applies DOM/data attributes on gallery root:

| Setting group | Effect                                                              |
| ------------- | ------------------------------------------------------------------- |
| `protection`  | Image Guardian classes, right-click/drag block + toast notice, blur |
| `deeplink`    | `data-modula-deeplink`, custom link name                            |
| `zoom`        | Zoom plugin data attributes                                         |

Options: `{ imageGuardian: false }` in settings-editor preview.

Toast helper: `gallery-shared/utils/modulaProtectionNotice.js` (`showModulaProtectionNotice`). Empty `protection.rightClickMessage` falls back to “This content is protected.” Lightbox uses the same notice when `modulaImagesProtected` is on.

**Site-wide Image Guardian (Pro):** option `modula_image_guardian` under Modula → Settings → Protection → Image Guardian. Soft deterrents + optional tab blur; no URL rewrite. Exceptions are specific post/page IDs. Editors/admins bypass.

Download and licensing UI may use additional components (`GalleryLicensingBox.jsx`) or legacy js until fully migrated.

**Comments (Pro):** v2 React galleries receive `metadata.galleryComments` from Pro (`modula_modern_shortcode_data`), mapped into `config.lightboxOpts` via `lightboxSettingsToFancyboxOpts` + `buildLightboxV6Opts` (comments sidebar template, toolbar toggle). The React UI ships with the Pro `gallery-comments` bundle and mounts on `modula_fancybox_custom_Carousel_selectSlide`. Legacy jQuery galleries still use `modula_fancybox_options` from Pro `Fancybox_Config`. Settings-editor lightbox preview does not mount interactive comments.

**Image proofing (Pro):** When `image_proofing` is enabled and the **modern v2 shortcode** is active (`modula_use_modern_shortcode`), Pro injects `metadata.galleryProofing` via `modula_modern_shortcode_data` and enqueues `public/gallery-proofing/` (not the legacy `public/image-proofing/` bundle). The React host dispatches `modula:gallery:mounted` from `apps/frontend-gallery/bootstrap.jsx`; the Pro bundle mounts selection handles + the floating Selection Helper (parity with legacy). Client REST: `GET/POST modula-image-proofing/v1/selections` with optional `X-MIP-Identifier` (`?mip_name=`). Legacy PHP shortcode (`modula_use_modern_shortcode = false`) keeps the original DOM-based mini-app unchanged.

| Stack                  | Proofing frontend bundle                  | Gallery bridge                                             |
| ---------------------- | ----------------------------------------- | ---------------------------------------------------------- |
| Legacy shortcode       | `modula-pro/.../public/image-proofing/`   | DOM on `DOMContentLoaded`                                  |
| Modern React shortcode | `modula-pro/.../public/gallery-proofing/` | `modula:gallery:mounted` + `data-modula-image-id` on items |

Server-side invite gate (`Gallery_Protection`) applies to both stacks. Owner bypass uses `GET …/config/{id}` → `owner: true`.

## Parity matrix

Authoritative checklist: [`frontend-settings-parity-matrix.md`](../../../gallery-shared/docs/frontend-settings-parity-matrix.md).

Columns:

- **STC** — mapped in `settingsToConfig.js`
- **React** — consumed at runtime
- **PHP** — item processor / bootstrap only
- **Status** — done | partial | missing | admin-only | php-item

When closing a **partial** or **missing** row:

1. Implement STC mapping
2. Wire React consumer
3. Update matrix status
4. Verify settings-editor preview ([20](../../../gallery-editor/docs/contributors/20-gallery-shared-preview-bridge.md)) and frontend shortcode

## PHP item processor

Some settings never hit React config (image sizes, crop, shuffle). Matrix marks these **php-item**. Change PHP v2 item pipeline, not `settingsToConfig`.

## Hover effects (Pro builder)

Preset JSON in grouped `hover.builder.*` → PHP emits item classes → frontend `_hover-v2.scss`.

See [modula-hover-effects skill](../../../gallery-editor/components/hover-effect-builder/SKILL.md) and [settings-editor 18](../../../gallery-editor/docs/contributors/18-hover-effect-builder.md).

## How to extend

### Pro extension adds frontend behaviour

1. Prefer grouped v2 field in PHP document + `settingsToConfig`.
2. If urgent, temporary `legacyJsConfig` key + `mergeLegacyJsConfig` entry.
3. Implement in `useGalleryProRuntime` or dedicated hook/component.
4. Add matrix row; note Lite vs Pro gating in [settings-editor 07](../../../gallery-editor/docs/contributors/07-upsells-and-pro-gating.md).

## Related

- [02-config-and-redux-pipeline.md](./02-config-and-redux-pipeline.md)
- [06-llm-feature-playbook.md](./06-llm-feature-playbook.md)
