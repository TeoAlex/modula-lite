# Architecture and bootstrap

## What this app is

`apps/gallery-editor` is the React UI for **gallery settings v2**: a form bound to grouped REST-shaped values (nested objects), with two presentation modes — **metabox** (sidebar on the gallery post edit screen) and **takeover** (full-screen layout with live preview).

## Browser bootstrap (`index.js`)

1. Read WordPress-localised config via **`getModulaSettingsEditorConfig()`** (`config/modulaSettingsEditorConfig.js`) instead of scattering `window.modulaSettingsEditor` access.
2. If a **nonce** is present, register `@wordpress/api-fetch` middleware for authenticated requests.
3. Import **`styles/core.scss`** statically (shared form field layout, command palette, hub icons, error boundary).
4. On **`DOMContentLoaded`**:
    - resolve the mount node: **`#modula-gallery-takeover-root`** when `cfg.takeover` is true, otherwise **`#modula-settings-editor-root`**;
    - **`await import('./styles/takeover.scss')`** or **`metabox.scss`** according to `cfg.takeover` (shell CSS before first paint);
    - render **`QueryClientProvider`** (TanStack Query) and **`SettingsEditorApp`**.

The same app runs in both layout modes; only the mount node and config flags differ.

## Component tree (after settings load)

```text
SettingsEditorApp
└─ GallerySettingsEditorLoaded
   └─ GallerySettingsFormProvider          (TanStack Form + PATCH + undo)
      └─ GallerySettingsShellRouter        (lazy: metabox / takeover / proofing)
         ├─ SettingsEditorShell            (metabox chunk)
         └─ GalleryTakeoverShell           (takeover chunk)
            ├─ TakeoverSidebarStackProvider (nested drill-in stack)
            ├─ GallerySidebarRail             (nav rail + SettingsPanel column)
            ├─ TakeoverAuxiliaryPanelContext  (reorder / form-field / hover builder)
            ├─ HoverEffectBuilderContext      (hover preview target + slots)
            ├─ BulkEditContext                (bulk edit modal open state)
            ├─ ExtensionImportHostProvider    (import dialog host services)
            └─ GalleryTakeoverLivePreviewLazy (Redux + gallery-shared Gallery)
```

When proofing is active, **`ProofingTakeoverShell`** replaces the normal takeover shell (see [14-proofing-takeover.md](./14-proofing-takeover.md)).

## Layers (top to bottom)

| Layer                     | Role                                                                                                                                                                                                                 |
| ------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **React root + Query**    | `index.js` — shared HTTP client, cache for GET/PATCH settings                                                                                                                                                        |
| **`SettingsEditorApp`**   | Gallery settings load states (gallery ID, pending/error/success), error boundary, optional REST debug block in metabox                                                                                               |
| **After successful load** | `GallerySettingsEditorLoaded` — form, shell (tabs / takeover), preview                                                                                                                                               |
| **Form**                  | TanStack Form via `GallerySettingsFormProvider` — grouped values, dirty state, validation, submit → PATCH `modula/v2/gallery/{id}/settings` (see [08-form-state-save-and-undo.md](./08-form-state-save-and-undo.md)) |
| **Field rendering**       | Schema from `generated/modula-settings-form-schema.js` processed through `data/formSchema.js` (`enrichField`, sort, row buckets) → `SettingsGroupCard`, `SchemaFieldRow`, `FieldControl`                             |

## Useful folders (quick map)

| Folder                                | Contents                                                                                        |
| ------------------------------------- | ----------------------------------------------------------------------------------------------- |
| `components/`                         | UI: field rows, shell, takeover, modals, command palette                                        |
| `components/sidebar/`                 | Takeover rail (`GallerySidebarRail`, `TakeoverSidebarNavV2`, `settings-panel/*`)                |
| `components/gallery-item-edit-panel/` | Image / content-block / focus settings-column panels                                            |
| `legacy/`                             | Quarantined unused code after refactors — review then delete ([README](../../legacy/README.md)) |
| `components/field/`                   | Controls by kind (`FieldControl`, `kinds/*`)                                                    |
| `data/`                               | `formSchema.js`, `editorFieldUi.js` — bridge between generated schema and editor layout         |
| `logic/`                              | Category/field visibility, validation, hash, `enrichFormFields/` + patches                      |
| `form/`                               | Form context, `useGallerySettingsForm` hook                                                     |
| `query/`                              | React Query: v2 settings, bootstrap, mutations                                                  |
| `api/`                                | Thin `apiFetch` wrappers                                                                        |
| `generated/`                          | PHP build output — **do not edit by hand**                                                      |
| `hooks/`, `context/`, `utils/`        | Shared behaviour                                                                                |
| `platform/`                           | Extension import registry + host context                                                        |
| `components/lightbox-preview/`        | In-category Fancybox preview ([10-lightbox-preview-panel.md](./10-lightbox-preview-panel.md))   |
| `components/proofing-takeover/`       | Proofing shell when gallery is locked ([14-proofing-takeover.md](./14-proofing-takeover.md))    |
| `components/hover-effect-builder/`    | Hover builder aux + preview card ([18-hover-effect-builder.md](./18-hover-effect-builder.md))   |

## Context providers (quick reference)

| Provider                           | File                                         | Purpose                                                                                                    |
| ---------------------------------- | -------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `GallerySettingsFormProvider`      | `form/GallerySettingsFormContext.js`         | Form API, PATCH mutation, undo/redo, client errors                                                         |
| `TakeoverSidebarStackProvider`     | `context/TakeoverSidebarStackContext.js`     | Nested sidebar frames (toggle drill-in, hub drill)                                                         |
| `TakeoverAuxiliaryPanelContext`    | `context/TakeoverAuxiliaryPanelContext.js`   | Middle column: reorder, form-field picker, hover builder                                                   |
| `HoverEffectBuilderContext`        | `context/HoverEffectBuilderContext.js`       | Selected preview item + builder mode for hover                                                             |
| `BulkEditContext`                  | `context/BulkEditContext.js`                 | Bulk edit modal open/close from preview chrome                                                             |
| `ExtensionImportHostProvider`      | `platform/ExtensionImportHostContext.js`     | Import workflows: galleryId, persist, bootstrap invalidation                                               |
| `ProofingModeContext`              | `context/ProofingModeContext.js`             | Switch between settings takeover and proofing takeover                                                     |
| `TakeoverSaveStatusProvider`       | `editor-shell/save-status/TakeoverSaveStatusContext.jsx` | Serializes persist tasks; owner-keyed saving/saved/error UI shared with the Albums editor             |
| `SettingsEditorAppearanceProvider` | `editor-shell/appearance/SettingsEditorAppearanceContext.js` | Editor appearance preference + resolved `data-appearance` on `__app` ([19](./19-appearance-light-dark.md)) |

## Load flow (summary)

1. **`useGallerySettingsV2Query(galleryId)`** — GET grouped settings.
2. On success, data becomes the form provider’s initial values + baseline for “dirty”.
3. The shell reads categories from **`constants/editorStructure.js`** (re-export of PHP-driven generated editor structure) and renders tabs / takeover according to **`visibleWhen`** (e.g. categories only for certain gallery types).

## Code-split chunks (lazy boundaries)

Webpack async chunks load on demand; PHP enqueue stays a single `index.js` entry.

| Boundary                  | Loader / wrapper                                                             | When loaded                                   |
| ------------------------- | ---------------------------------------------------------------------------- | --------------------------------------------- |
| Metabox shell             | `GallerySettingsShellRouter` → `SettingsEditorShell`                         | `takeover: false`                             |
| Takeover shell            | `GallerySettingsShellRouter` → `GalleryTakeoverShell`                        | `takeover: true`, gallery not proofing-locked |
| Proofing shell            | `ProofingTakeoverShell`                                                      | Takeover + locked + image proofing entitled   |
| Live preview              | `GalleryTakeoverLivePreviewLazy`                                             | Takeover canvas mount                         |
| Gallery layouts           | `gallery-shared/layouts` → `getLayoutLoader` + `React.lazy` in `Gallery.jsx` | Per active `config.type`                      |
| Lightbox category preview | `LightboxPreviewPanelLazy`                                                   | Lightbox settings category                    |
| Extension imports         | `extensionImportRegistry` + `TakeoverExtensionImportModals`                  | Add New → extension flow                      |
| Folder / ZIP import       | `TakeoverPreviewImportModals` lazy imports                                   | Add New → folder or zip                       |
| Auxiliary panels          | `TakeoverAuxiliaryPanelHost` per descriptor kind                             | Reorder, hover builder, form-field aux        |
| Bulk edit                 | `BulkEditModalLazy`                                                          | Preview chrome → bulk edit                    |
| Preview item modals       | `GalleryTakeoverLivePreview` lazy imports                                    | Metadata, focus point, content block          |
| Command palette           | `SettingsCommandPaletteLazy`                                                 | Cmd/Ctrl+K or header button                   |

Shared fallback UI: **`SettingsEditorShellFallback`** from `editor-shell` (shell chunks).

## CSS code-split

| Layer            | File / mechanism                                          | When loaded                                                                                                                                                                             |
| ---------------- | --------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Core             | `styles/core.scss` (static in `index.js`)                 | Every request — **appearance CSS vars** (`shared/appearance-vars`), hub icons, command palette, error boundary, **shared form rows**, **WP accent CSS vars** (`shared/app-accent-vars`) |
| Metabox shell    | dynamic `import('./styles/metabox.scss')`                 | `takeover: false`, before React mount                                                                                                                                                   |
| Takeover shell   | dynamic `import('./styles/takeover.scss')`                | `takeover: true`, before React mount — includes **`preview-critical`** only                                                                                                             |
| Preview critical | `takeover/_preview-critical.scss` (via takeover shell)    | Takeover — toolbar, dropzones, hidden file input (`upload-surface`), **aux panel shell** (hover / form-field; reorder list chrome shared)                                               |
| Feature UI       | `import '../styles/takeover/preview/_*.scss'` in lazy JSX | With matching JS chunk (bulk edit, modals, reorder, imports, hover builder, etc.)                                                                                                       |

PHP still enqueues only **`index.css`** (core). Shell and feature CSS inject at runtime via webpack (same as async JS chunks).

### CSS guardrail: always-mounted UI

If a component is **mounted on first paint** (not behind `React.lazy`), its styles must **not** live only in a lazy feature partial. Examples:

- **`TakeoverImageUploader`** — hidden `<input type="file">`; styles in **`preview/_upload-surface.scss`** (eager via `preview-critical`), not in the ZIP modal chunk.
- **Add New / accent buttons** — `--modula-takeover-accent*` on **`.modula-settings-editor__app`** in **`shared/_app-accent-vars.scss`** (eager via `core.scss`); do not define only in `metabox/_layout.scss`.
- **Aux middle column (hover builder, select catalog)** — base **`.modula-gallery-takeover__reorder-panel`** shell in **`preview-critical`**, not only in the reorder lazy chunk. **Sort & order** lives in the settings column (`_gallery-reorder-sidebar.scss`).
- **Toggle hub rows (Pagination)** — base grid in **`metabox/_field-rows.scss`**, included in **`core.scss`**, not only in metabox shell.

When adding preview chrome or sidebar controls, ask: _is this CSS in core, shell, or preview-critical?_ Modals and auxiliary panels → lazy import in the matching JSX file.

Deprecated aggregators `_preview.scss` / `_preview-features.scss` were moved to [`legacy/styles/takeover/`](../../legacy/README.md). Feature SCSS still loads via lazy JSX imports under `styles/takeover/preview/`.

Next for schema understanding: [02-schema-and-generated-artifacts.md](./02-schema-and-generated-artifacts.md).
