# Runtime config, gating, shells, and palette

## WordPress config (`modulaSettingsEditor`)

PHP localises the object consumed in JS. Preferred access:

- **`getModulaSettingsEditorConfig()`** — `config/modulaSettingsEditorConfig.js`;
- **`useModulaSettingsEditorConfig()`** — `hooks/useModulaSettingsEditorConfig.js`.

Useful fields (examples; the exact list may evolve in PHP):

- **`galleryId`**, **`takeover`**, **`nonce`**
- **`isPro`**, **`activeExtensionSlugs`**, **`extensionEntitlements`** — licence / plan / active extension checks
- **`upgradeUrl`**, **`formUi.groupLabels`**, **`showRestDebug`** (metabox)

Modula Pro can strip Lite upsells via WordPress hooks (see `SKILL.md`).

**Appearance (light/dark)** is **client-only** — not in PHP config. See **[19-appearance-light-dark.md](./19-appearance-light-dark.md)** (`SettingsEditorAppearanceProvider`, `localStorage` key `modula-settings-editor-appearance`, default `light`).

## Pro / extension gating

Full guide: **[07-upsells-and-pro-gating.md](./07-upsells-and-pro-gating.md)**. Deep toggle+upsell layout: [`../../components/upsell/SKILL.md`](../../components/upsell/SKILL.md).

- **`logic/proGateLock.js`** — `resolveProGateLock`, `gateLockHint`, lightbox upsell barriers, etc.
- Selects with locked options: **`components/field/FieldControl.jsx`** (`select` branch) + **`SchemaFieldRow.jsx`** for **`EditorUpsellBlurb`**.

**Gallery type** product rules stay in PHP schema (`proEnhancements`); React receives `control.optionGates` after the `generalGalleryType` patch.

## UI shells

| Mode     | DOM root                        | Role                                                                                         |
| -------- | ------------------------------- | -------------------------------------------------------------------------------------------- |
| Metabox  | `#modula-settings-editor-root`  | `SettingsEditorShell` — WordPress `TabPanel`, `CategoryPanelContent`, save bar               |
| Takeover | `#modula-gallery-takeover-root` | Full-screen layout: **`GallerySidebarRail` + `SettingsPanel`**, optional auxiliary column, live preview |

Both reuse the same form core after data is loaded in **`SettingsEditorApp`**.

## Important global state

- **`TakeoverSidebarStackProvider`** — “Back” stack for nested sidebar panels (see nested docs in `SKILL.md`).
- **`GallerySettingsFormProvider`** — TanStack Form + PATCH mutation + client errors.

## Error boundary

**`components/SettingsEditorErrorBoundary.jsx`** catches render errors in the editor subtree, shows a friendly message + optional technical details, and actions to reload or retry.

## Command palette

- Open from header / **Ctrl/Cmd+K** (capture logic in `SettingsEditorShell.jsx` and takeover equivalent where applicable).
- **`SettingsCommandPalette.jsx`** — portal, semantic modal dialog, keyboard navigation, filtered index; **`modula-cmd-palette--light` / `--dark`** classes (not under `__app` — see [19](./19-appearance-light-dark.md)).

When categories or visibility rules change, keep the palette index aligned with **`buildSettingsCommandPaletteIndex.js`** and **`settingsCommandPaletteFilter.js`**.

## Feature entry components (takeover)

| Feature                      | Entry component                          | Doc                                                                  |
| ---------------------------- | ---------------------------------------- | -------------------------------------------------------------------- |
| Live preview canvas          | `GalleryTakeoverLivePreview.jsx`         | [09-live-preview-and-takeover.md](./09-live-preview-and-takeover.md) |
| Preview toolbar              | `GalleryTakeoverPreviewChrome.jsx`       | [09](./09-live-preview-and-takeover.md)                              |
| Lightbox in-category preview | `LightboxPreviewPanelLazy.jsx`           | [10-lightbox-preview-panel.md](./10-lightbox-preview-panel.md)       |
| Hover builder                | `HoverEffectBuilderCard.jsx` + aux panel | [18-hover-effect-builder.md](./18-hover-effect-builder.md)           |
| Proofing mode                | `ProofingTakeoverShell.jsx`              | [14-proofing-takeover.md](./14-proofing-takeover.md)                 |

## Live preview

Main hook: **`hooks/useGalleryTakeoverLivePreviewController.js`**; preview components under `components/GalleryTakeover*`. Preview item commits: **`utils/previewItemsCommit.js`**. See [09-live-preview-and-takeover.md](./09-live-preview-and-takeover.md).

---

**Back to index:** [README.md](./README.md)
