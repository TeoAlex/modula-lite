# Frontend gallery (Modula v2)

React visitor-facing gallery bundle. Shared UI lives in **`apps/gallery-shared/`** (webpack alias `gallery-shared`); this folder is the **entry + SCSS** only.

Contributor guides (numbered `.md`) target humans and LLM agents. [modula-frontend-gallery skill](../../SKILL.md) is the thin Cursor entry — start here for the full map.

## Documentation index

### Foundation

| Guide                                                                    | Topics                                                      |
| ------------------------------------------------------------------------ | ----------------------------------------------------------- |
| [01-architecture-and-bootstrap.md](./01-architecture-and-bootstrap.md)   | Entry, DOM bootstrap, REST bootstrap, public API            |
| [02-config-and-redux-pipeline.md](./02-config-and-redux-pipeline.md)     | `preloadState`, `settingsToConfig`, Redux slices, RTK Query |
| [03-layouts-and-components.md](./03-layouts-and-components.md)           | `Gallery.jsx`, layouts, items, dynamic CSS                  |
| [04-lightbox-filters-pagination.md](./04-lightbox-filters-pagination.md) | Fancybox v6, filter bar, pagination modes                   |
| [05-pro-runtime-and-parity.md](./05-pro-runtime-and-parity.md)           | Legacy jsConfig, Pro hooks, settings parity matrix          |

### Agent entry

| Guide                                                      | Topics                                   |
| ---------------------------------------------------------- | ---------------------------------------- |
| [06-llm-feature-playbook.md](./06-llm-feature-playbook.md) | **Decision tree, recipes, PR checklist** |

## Suggested reading order

**New contributor:**

1. README (this file) → 01 → 02 → 03
2. Branch by task using [06-llm-feature-playbook.md](./06-llm-feature-playbook.md)

**Agent with a specific task:**

1. [06-llm-feature-playbook.md](./06-llm-feature-playbook.md) decision tree
2. Linked doc for that subsystem
3. Parity matrix: [`docs/frontend-settings-parity-matrix.md`](../../../gallery-shared/docs/frontend-settings-parity-matrix.md)

## Related packages

| Package                 | Role                                                                                                                                  |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `apps/gallery-shared/`  | Components, layouts, hooks, Redux, utils (shared with settings-editor preview)                                                        |
| `apps/settings-editor/` | Admin UI; preview uses same `Gallery` — [20-gallery-shared-preview-bridge.md](../../../settings-editor/docs/contributors/20-gallery-shared-preview-bridge.md) |
| `includes/v2/`          | PHP shortcode bootstrap, item processor, REST `modula/v2/gallery/*`                                                                   |

## Build

```bash
npm run start:frontend-gallery   # watch
npm run build:frontend-gallery   # production → assets/js/front/ + assets/css/front/
```

Output: `webpack.config.frontend-gallery.js` (separate from wp-scripts settings-editor bundle).

**Deploy:** ship `assets/js/front/modula-gallery.js`, all `assets/js/front/*.modula-gallery.js` chunks, and `assets/css/front/modula-gallery.css` together. The loader entry (`modula-gallery.js`) dynamically loads the React bootstrap chunk and layout/lightbox chunks at runtime.

**Entries:** `loader.js` (thin, enqueued by PHP) → `bootstrap.jsx` (React + Redux) when galleries enter the viewport.

## Public API

Galleries auto-init on `.modula.modula-gallery` with adjacent JSON `<script type="application/json">`.

| Global                                      | Purpose                                |
| ------------------------------------------- | -------------------------------------- |
| `window.ModulaGalleryInit()`                | Scan and mount uninitialized galleries |
| `window.ModulaGalleryDestroy(el \| id)`     | Unmount instance                       |
| `window.ModulaGalleryGetInstance(el \| id)` | Redux store reference                  |

REST bootstrap: `data-modula-bootstrap="rest"` + `id="modula-{postId}"` (see [01](./01-architecture-and-bootstrap.md)).

## Manual QA matrix

| Gallery type     | Lite | + Pagination | + Filters | + Pro (download/deeplink/zoom/protection) |
| ---------------- | ---- | ------------ | --------- | ----------------------------------------- |
| creative-gallery |      |              |           |                                           |
| grid / masonry   |      |              |           |                                           |
| justified-grid   |      |              |           |                                           |
| uniform-grid     |      |              |           |                                           |
| custom-grid      |      |              |           |                                           |
| polaroid         |      |              |           |                                           |
| parallax-masonry |      |              |           |                                           |
| slider           |      |              |           |                                           |
| story            |      |              |           |                                           |
| bnb              |      |              |           |                                           |
| video            |      |              |           |                                           |

Also verify: legacy gallery without `modula_settings_v2` meta (flat fallback), mobile caption sizes, load-more pagination, inView loading, tile social share URLs, non-fancybox lightbox modes.

## Cursor skills

| Skill                                                                                     | Use when                                           |
| ----------------------------------------------------------------------------------------- | -------------------------------------------------- |
| [modula-hover-effects](../../../settings-editor/components/hover-effect-builder/SKILL.md)                   | Hover presets, slot motion, frontend CSS classes   |
| [modula-settings-editor-upsell](../../../settings-editor/components/upsell/SKILL.md) | Settings that gate frontend behaviour (Pro fields) |
