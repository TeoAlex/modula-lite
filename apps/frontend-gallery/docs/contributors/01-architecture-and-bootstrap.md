# Architecture and bootstrap

How the frontend gallery bundle mounts on the page and wires into `gallery-shared`.

## Layers

```text
PHP shortcode (includes/v2/)
  → HTML .modula.modula-gallery + JSON script tag (or REST bootstrap attrs)
  → apps/frontend-gallery/index.jsx
  → gallery-shared/store + Gallery.jsx
  → layouts/, lightbox/, FilterBar, PaginationControls
```

| Layer        | Path                                            |
| ------------ | ----------------------------------------------- |
| Bundle entry | `apps/frontend-gallery/index.jsx`, `index.scss` |
| Shared UI    | `apps/gallery-shared/` (alias `gallery-shared`) |
| Webpack      | `webpack.config.frontend-gallery.js`            |
| PHP enqueue  | v2 shortcode / block render                     |

## Entry (`index.jsx`)

On `DOMContentLoaded` (or immediately if document ready):

1. Query `.modula.modula-gallery:not(.modula-gallery-initialized)`
2. For each element, load bootstrap data (DOM JSON or REST)
3. `buildPreloadedState(galleryData, element)` → `createGalleryStore()` → `createRoot().render(<Provider><Gallery /></Provider>)`
4. Track instances in `galleryRoots` Map; expose destroy/getInstance helpers on `window`

SCSS: `index.scss` imports gallery-shared lightbox/hover/video partials.

## Bootstrap modes

### DOM JSON (default)

PHP prints grouped v2 `settings`, `items`, optional `pagination`, `filtering`, `catalogApi`, `legacyJsConfig`, `metadata` in a sibling `<script type="application/json">`.

`gallery-shared/utils/data-loader.js` → `loadGalleryData(element)` parses the script tag.

### REST bootstrap

Element attributes:

- `data-modula-bootstrap="rest"`
- Gallery id: `id="modula-{postId}"` or `data-gallery-id`

`fetchGalleryBootstrap(postId)` → `GET modula/v2/gallery/{id}/bootstrap` (see `gallery-shared/utils/fetchGalleryBootstrap.js`).

Shows loading placeholder until fetch completes; errors surface in the element.

Mode detection: `gallery-shared/utils/galleryBootstrapContext.js` (`getBootstrapMode`, `parseGalleryPostId`).

## Instance lifecycle

```text
initGalleries()
  → mountGalleryInstance
      → element.classList.add('modula-gallery-initialized')
      → element.dataset.modulaInstanceId = key
      → element._modulaStore = store (debug/extension use)

destroyGallery(el | id)
  → root.unmount(), clear Map, strip classes/attrs
```

`document.body` gets `modula-best-grid-gallery` when at least one gallery mounts.

## Settings-editor preview (not this bundle)

Admin preview mounts the same `Gallery` from settings-editor code with `metadata.displayContext: 'settings-editor-preview'`. See [settings-editor 20](../../../settings-editor/docs/contributors/20-gallery-shared-preview-bridge.md).

## How to extend

### New bootstrap field from PHP

1. Add to shortcode JSON output in PHP v2 renderer.
2. Read in `buildPreloadedState()` (`preloadState.js`) — place in `gallery`, `items`, `pagination`, `filtering`, or `metadata` slice as appropriate.
3. Document in parity matrix if it maps from grouped settings.

### Debug Redux state on frontend

```js
const store = window.ModulaGalleryGetInstance(
	document.querySelector('.modula-gallery')
);
console.log(store.getState());
```

## Related

- [02-config-and-redux-pipeline.md](./02-config-and-redux-pipeline.md)
- [06-llm-feature-playbook.md](./06-llm-feature-playbook.md)
