# Pro, add-ons, and license requirements

Many Settings Editor features show an **upsell** or are locked (`proGateLock`) without the correct license.

## Access levels

| Level         | Meaning in UI                                 |
| ------------- | --------------------------------------------- |
| **Lite**      | Included in free Modula                       |
| **Pro**       | Requires active Modula Pro plan               |
| **Extension** | Requires separate add-on installed and active |

## Gallery types

| Type                               | Requirement                     |
| ---------------------------------- | ------------------------------- |
| `bnb`, `parallax-masonry`, `story` | Modula Pro                      |
| `slider`                           | Slider add-on (`modula-slider`) |
| `video`                            | Video add-on (`modula-video`)   |

## Features by add-on / Pro

| Feature                                            | Requirement                           |
| -------------------------------------------------- | ------------------------------------- |
| Import From Folder / ZIP                           | Pro                                   |
| Bulk edit metadata                                 | Pro                                   |
| Per-image filters (metadata)                       | Pro                                   |
| Image proofing (Proofing tab + proofing manager)   | Pro + proofing setup                  |
| Slideshow in lightbox                              | Slideshow add-on                      |
| Deeplink                                           | Pro                                   |
| Password protect                                   | Pro                                   |
| Per-gallery watermark                              | Pro                                   |
| Hover zoom                                         | Pro                                   |
| EXIF in lightbox                                   | EXIF add-on                           |
| Comments                                           | Comments add-on                       |
| Download                                           | Download add-on                       |
| Social share                                       | Pro                                   |
| Image licensing (CC)                               | Pro                                   |
| Image Guardian (`protection.*`)                    | Pro                                   |
| Instagram sync                                     | Instagram add-on (`modula-instagram`) |
| Content Galleries import                           | Content Galleries add-on              |
| Video / playlist items                             | Video add-on                          |

## How it appears in the editor

- **Disabled toggle** with upsell message (`EditorUpsellBlurb`).
- **Gallery type** with Pro badge on locked options (`editorGalleryTypeUpsell`).
- **Import menu** — rows with `requiresProOnly` or `extensionSlug`.

Logic: `logic/proGateLock.js`, `logic/enrichFormFields/patches/generalGalleryType.js`.

## Standard customer-facing messages

1. **"I see the setting but it's greyed out"** — license doesn't include the feature; check Modula → License and installed add-ons.
2. **"I have Pro but Slider doesn't appear"** — Slider is a separate add-on; `modula-slider` must be installed (or included in bundle).
3. **"Watermark apply does nothing"** — Apply flushes settings first (auto-sets `enableWatermark`); gallery must already have images. Check watermark image (gallery override or global) is set.
4. **"Proofing won't open"** — `proofing.imageProofing` enabled + user capabilities; "Lock gallery for proofing" / "Open proofing" under Client proofing opens the proofing manager modal (needs images in the gallery).

## Registered extensions

Lite keeps **metadata stubs only** in `platform/extensionImportRegistry.js` (no `load`). Pro extension bundles call `window.modula.extensionImport.register({ …, load, source: 'pro' })` after enqueueing with a hard dependency on `modula-gallery-settings-editor`.

Other Pro UI slots follow the same pattern:

| Namespace         | Lite host                    | Pro bundle                   |
| ----------------- | ---------------------------- | ---------------------------- |
| `imageProofing`   | proofing manager modal slot  | `settings-editor-proofing`   |
| `pagination`      | LivePreview slot             | `settings-editor-pagination` |
| `watermark`       | field action slot            | `settings-editor-watermark`  |
| `video`           | Add New media library hook   | `settings-editor-video`      |
| `proCore`         | folder/ZIP import            | `settings-editor-pro-core`   |
| `galleryDefaults` | defaults slot                | `settings-editor-defaults`   |

## Quick verification (support checklist)

- [ ] Modula Lite vs Pro vs Pro + add-ons installed?
- [ ] Valid license activated on domain?
- [ ] Add-on appears as active in Plugins?
- [ ] Cache / object cache on license options?
