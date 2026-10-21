# Modula v2 admin UI — architecture audit (LLM-oriented)

This document summarizes how the **React settings editor**, **shared admin UI**, **shared styles**, and **gallery preview code** hang together in `modula-lite`. It is meant for **LLM and human contributors** adding features without breaking **existing WordPress sites** (legacy meta, classic metabox path, front-end shortcode fallbacks).

**Audit scope (requested paths):**

| Path                                                     | Role                                                                                                                                                                             |
| -------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `apps/gallery-editor/`                                   | Main v2 gallery editor (metabox or full-screen takeover): TanStack Form + Query, schema-driven fields, live preview.                                                             |
| `apps/admin-ui/`                                         | The one design system (ADR 0050): primitives and WP admin page chrome (`AdminPage`, `PageHeader`, `PageTabs`) for the admin screens and both editors.                          |
| `apps/editor-shell/`                                     | Takeover shell shared by the gallery and Albums editors; its `styles/_spacing.scss` / `_radii.scss` are the editors' SCSS tokens.                                               |
| **`apps/gallery-shared/`** (related, not in folder name) | Large shared library used by **live preview** and **front-end gallery** (layouts, items, `data-loader`, helpers). Prefer keeping editor preview logic aligned with this package. |

---

## Runtime context: WordPress + React + REST

- **WordPress**: CPT edit screen, `wp_localize_script`, nonces, `@wordpress/api-fetch`, `@wordpress/element`, `@wordpress/components`, `@wordpress/i18n`.
- **Data**: REST (`modula/v2/...`, `wp/v2/media/...`, etc.). Server remains source of truth; client does optimistic cache updates where implemented.
- **Two admin shells**: classic **metabox** mount (`#modula-settings-editor-root`) vs **takeover** (`#modula-gallery-takeover-root`), chosen in `apps/gallery-editor/index.js` from `getModulaSettingsEditorConfig().takeover`.
- **Disabling takeover without ripping the plugin**: `modula_gallery_takeover_ui` filter (`includes/v2/admin/class-gallery-takeover-admin.php`) — important for “do not break existing sites” Rollouts.

**Front-end / existing galleries:** Shortcode and adapter layers use **v2 JSON meta with legacy fallback** (`includes/v2/shortcode/class-shortcode.php`, `Meta_Sync`). New editor work must not assume v2-only storage on the public site until data migration is guaranteed.

---

## Canonical patterns (what to follow for new code)

### 1) Configuration: no scattered `window` reads

- Read bootstrap via **`getModulaSettingsEditorConfig()`** / **`useModulaSettingsEditorConfig()`** from `apps/gallery-editor/config/modulaSettingsEditorConfig.js`.
- PHP localizes `window.modulaSettingsEditor`; the helper centralizes access.

### 2) Server requests: TanStack Query (`useQuery` / `useMutation`), not ad-hoc `apiFetch` in components

**Intended rule:** Components and most hooks should depend on **Query/Mutation hooks** or small **api modules** that are only called from those hooks — not on raw `apiFetch` spread through UI.

**Established query/mutation modules (examples):**

- `apps/gallery-editor/query/useGalleryBootstrapQuery.js`
- `apps/gallery-editor/query/useGallerySettingsV2Query.js`
- `apps/gallery-editor/query/usePatchGallerySettingsV2Mutation.js`
- `apps/gallery-editor/query/useWpMediaAttachmentQuery.js`
- `apps/gallery-editor/query/useModulaAiGenerateAltMutation.js`
- `apps/gallery-editor/query/useModulaAiDescriptorSettingsQuery.js`
- `apps/gallery-editor/api/galleryUploadApi.js` (thin REST helpers; call from mutations / callers that already manage cache)

**`apiFetch` setup:** `apps/gallery-editor/index.js` registers nonce middleware once when `localized.nonce` is present. **`apiFetch` still is the low-level transport** used _inside_ query functions — the discipline is _where_ it lives.

### 3) Form state: TanStack Form (`@tanstack/react-form`)

- Main editor form: **`useGallerySettingsForm`** (`apps/gallery-editor/form/useGallerySettingsForm.js`) exposed through **`GallerySettingsFormContext`**.
- Image metadata modal: **`useImageMetadataForm`** (`apps/gallery-editor/form/useImageMetadataForm.js`).
- Field binding uses **`form.Field`** with `name` as **`{groupKey}.{groupedKey}`** (dotted path into grouped v2 shape). Example: `SchemaFieldRow.jsx`, `SchemaFieldRowToggleGrid.jsx`, `ImageMetadataModalFieldRow.jsx`, `FormFieldAuxiliaryPanel.jsx`, `GalleryReorderPanel.jsx` (limited paths).
- Rendering is schema-driven: **`FieldControl`** + **`control.kind`** branches under `apps/gallery-editor/components/field/`.

**Do not** add parallel “uncontrolled” field stacks for settings that already exist in the grouped form unless there is an explicit escape hatch (e.g. WordPress classic editor integration — see DOM section below).

### 4) Schema and generated artifacts

- **Do not hand-edit** `apps/gallery-editor/generated/*` (gitignored; regenerate with `npm run generate:settings-schemas`).
- Source of truth: PHP (`includes/v2/settings/data/settings-v2-document.php`, field registry, editor navigation). Regenerate via `npm run generate:settings-schemas` / `npm run build:gallery-editor` (PHP required).
- Rich documentation for humans: `.cursor/skills/modula-gallery-editor/SKILL.md` (navigation, upsells, auxiliary panel, bootstrap keys).

### 5) Styling

- Settings editor SCSS lives under `apps/gallery-editor/styles/` (metabox vs takeover partials).
- Editor SCSS tokens (spacing, radii) live in `apps/editor-shell/styles/`; the public gallery keeps its own copies in `apps/frontend-gallery/` and depends on no admin package.

### 6) `apps/admin-ui/`

- Design-system primitives (`Button`, `Toggle`, `Range`, …) for the admin screens and both editors; editors render them inside `AdminUiScope` (ADR 0050).
- WP admin page chrome (`AdminPage`, `PageHeader`, `PageTabs`) for extensions / insights / getting started / general settings. Gallery-specific pieces belong in `gallery-shared` or `gallery-editor`.

---

## Exceptions and technical debt (direct `apiFetch` outside query modules)

**Resolved / moved (2026):**

| Previous hotspot                                       | Now                                                                                               |
| ------------------------------------------------------ | ------------------------------------------------------------------------------------------------- |
| `ImageMetadataLinkUrlRow.jsx`                          | `api/wpRestSearchApi.js` + `query/useWpPostSearchQuery.js` + `hooks/useDebouncedValue.js`.        |
| `MediaAttachmentControl.jsx`                           | `useWpMediaAttachmentQuery` (no local fetch).                                                     |
| `gallerySortingApply.js` (`fetchAttachmentSortFields`) | `api/wpRestMediaBatchApi.js`; re-exported from `utils/gallerySortingApply.js` for stable imports. |

**Acceptable `apiFetch`:** inside `query/*.js`, `api/*.js`, and `index.js` (nonce middleware).

---

## DOM usage inventory (legacy / bridging)

**Goal:** Prefer **props, React state, Query cache, and REST** over scraping the DOM. The codebase still has justified and questionable cases.

### Acceptable or hard to remove (WordPress integration)

| Location                                                                                       | Why it exists                                                                                                                                          |
| ---------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `apps/gallery-editor/index.js`                                                                 | Entry: `document.getElementById` mount + `DOMContentLoaded` — normal for WP bundles.                                                                   |
| `components/WpClassicCaptionEditor.jsx`, `ContentBlockEditModal.jsx`, `ImageMetadataModal.jsx` | **`getElementById`** to sync with **WordPress classic editor** (`wp_editor`) / textarea instances — bridging until editor APIs are fully React-driven. |
| `GalleryTypeChangeConfirmModal.jsx`                                                            | `createPortal(..., document.body)` for modal layering — standard.                                                                                      |

### Should be minimized / reviewed when refactoring

| Location                                      | Pattern                      | Recommendation                                                                                                           |
| --------------------------------------------- | ---------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `components/GalleryTakeoverPreviewChrome.jsx` (deleted in ticket 59; now `components/preview/GalleryPreviewCanvasToolbar.jsx`) | `document.querySelector`     | Isolated in `utils/firstPresentDomSelector.js` (used from `takeoverAddNewMenuModel.js` for legacy metabox targets only). |
| `components/GalleryReorderPanel.jsx`          | ~~`document.querySelector`~~ | **Done:** drag-handle focus uses a ref `Map` on the handle buttons (no DOM queries).                                     |

### `apps/gallery-shared/` (front + preview)

| Location                             | Pattern                                                                               | Note                                                                                                                                                                                       |
| ------------------------------------ | ------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `utils/data-loader.js`               | `querySelector`, `previousElementSibling`, JSON script tags, `window.modulaGalleries` | **Front-end contract**: gallery data often ships adjacent to markup. Editor preview should prefer **structured props** from bootstrap when possible; keep loader for **public** galleries. |
| `utils/helpers.js`                   | `document.body.clientWidth`                                                           | Layout measurement — consider `ResizeObserver` / container ref where used in React-only trees.                                                                                             |
| `components/EmbeddedGalleryItem.jsx` | `dangerouslySetInnerHTML`                                                             | Sanitization assumptions must stay aligned with PHP output.                                                                                                                                |

---

## Files that are too large / high complexity (refactor priorities)

Sizes are approximate line counts from audit (`.jsx` / `.js` only; generated schema excluded from “split” priority).

### `apps/gallery-editor/`

| File                                          | ~Lines                   | Concern                                                                                                                                                                                                 |
| --------------------------------------------- | ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `components/GalleryTakeoverPreviewChrome.jsx` (deleted in ticket 59; replaced by `components/preview/GalleryPreviewCanvasToolbar.jsx` + `PreviewAddNewSplit.jsx`) | **~570** (after extract) | Add-new menu model + `openTakeoverMediaLibrary` live in `utils/takeoverAddNewMenuModel.js` and `utils/openTakeoverMediaLibrary.js`; further splits possible (e.g. `PreviewAddNewSplit` component file). |
| `components/GalleryReorderPanel.jsx`          | **~792**                 | Reorder UI + Query cache updates + form field coupling — extract hooks (`useReorderCommit`, drag handlers) and presentational subcomponents.                                                            |
| `components/FocusPointModal.jsx`              | **~681**                 | Modal + canvas + mutations — split visual vs persistence.                                                                                                                                               |
| `components/GalleryTakeoverLivePreview.jsx`   | **~556**                 | Live preview wiring — split bootstrap vs layout vs event bridges.                                                                                                                                       |
| `components/ImageMetadataModal.jsx`           | **~470**                 | Modal orchestration vs field list.                                                                                                                                                                      |
| `components/FormFieldAuxiliaryPanel.jsx`      | **~410**                 | Auxiliary column field rendering — could mirror sidebar field pipeline more narrowly.                                                                                                                   |
| `components/FolderImportModal.jsx`            | **~397**                 | Import flow steps.                                                                                                                                                                                      |
| `components/SchemaFieldRow.jsx`               | **~297**                 | Many conditional branches — consider smaller strategy components per `control.kind` where it grows further.                                                                                             |

### `apps/gallery-shared/`

Largest files are **layouts** (`StoryLayout`, `SliderLayout`, `JustifiedGridLayout`) and **utils** (`galleryItemImage.js`, `sliderSettingsToCarousel.js`, `settingsToConfig.js`). These are core rendering paths: refactors should be **behavior-preserving** and tested against real shortcode output.

---

## Best-practice gaps (summary)

1. **Transport vs data layer:** `apiFetch` appearances in **components** / **utils** blur the “Query owns HTTP” rule — consolidate.
2. **God components:** Preview chrome and reorder panel concentrate UX + cache + form edge cases — higher bug risk when adding features.
3. **DOM coupling:** Residual `querySelector` / classic editor textarea sync — document and isolate (adapter modules) so new features do not copy-paste DOM hacks.
4. **Parallel sources of truth:** When adding settings, ensure **PHP schema → generated form schema → TanStack Form defaults → PATCH** stay aligned; avoid one-off local state that never PATCHes.
5. **i18n:** Form schema strings are codegen-wrapped in PHP export; ad-hoc UI strings in React should use `@wordpress/i18n` consistently.

---

## Backward compatibility checklist (before shipping UI changes)

1. **Public shortcode / front:** Still supports **legacy meta** when v2 empty — do not remove fallbacks in PHP when changing editor-only assumptions.
2. **Takeover:** Sites can disable via **`modula_gallery_takeover_ui`**; metabox path must remain viable.
3. **REST contracts:** Prefer **additive** JSON fields; use feature detection or defaults server-side for old stored documents.
4. **Built assets:** Changing `apps/*` requires rebuild so `assets/js/admin/gallery-editor/*` (and maps) match — avoid shipping half-updated bundles.
5. **Preview vs front:** `displayContext` and related metadata in shortcode bootstrap distinguish **settings-editor-preview** from live site — test both.

---

## Quick “add a feature” workflow (LLM checklist)

1. **PHP first:** Extend `settings-v2-document.php` / field registry / REST sanitizer as needed.
2. **Regenerate:** Run schema generation so `generated/` and `formSchema` stay in sync.
3. **Form:** Wire field through **`SchemaFieldRow` → `FieldControl`**; add **`control.kind`** handling if new UX type.
4. **Server IO:** Add **`useQuery` / `useMutation`** in `query/` or `api/` + **invalidate** `useGalleryBootstrapQuery` / bootstrap key used in preview when items change.
5. **Config:** Surface new toggles or URLs via **`modulaSettingsEditor`** localization in PHP, read via **`getModulaSettingsEditorConfig()`**.
6. **Preview:** Touch **`gallery-shared`** only if layout/item behavior changes for both admin preview and front; keep **legacy** `data-loader` contract in mind for public pages.
7. **Styles:** Editor tokens → `editor-shell/styles`; editor-specific → `gallery-editor/styles`; frontend → `frontend-gallery`.
8. **Verify:** Metabox + takeover (if enabled), Lite vs Pro gates, and a page with **only** legacy meta if applicable.

---

## Key reference files

| Topic                           | Path                                                                                  |
| ------------------------------- | ------------------------------------------------------------------------------------- |
| App entry + Query provider      | `apps/gallery-editor/index.js`                                                        |
| Editor shell / routing          | `SettingsEditorApp.jsx`, `GalleryTakeoverShell.jsx`, `SettingsEditorShell.jsx`        |
| Form context                    | `apps/gallery-editor/form/GallerySettingsFormContext.js`, `useGallerySettingsForm.js` |
| Bootstrap query                 | `apps/gallery-editor/query/useGalleryBootstrapQuery.js`                               |
| Human-oriented architecture doc | `.cursor/skills/modula-gallery-editor/SKILL.md`                                       |
| Takeover PHP                    | `includes/v2/admin/class-gallery-takeover-admin.php`                                  |
| Shortcode + v2/legacy           | `includes/v2/shortcode/class-shortcode.php`                                           |

---

_Generated from codebase audit — update this file when major architectural rules change._
