# Architecture and bootstrap

How the frontend gallery bundle mounts on the page and wires into `gallery-shared`.

## Layers

```text
PHP shortcode (includes/v2/)
  → HTML .modula.modula-gallery + JSON script tag (or REST bootstrap attrs)
  → apps/frontend-gallery/loader.js → bootstrap.jsx
  → gallery-shared/store + Gallery.jsx
  → layouts/, lightbox/, FilterBar, PaginationControls
```

| Layer        | Path                                            |
| ------------ | ----------------------------------------------- |
| Bundle entry | `apps/frontend-gallery/loader.js`, `loader.scss` |
| React mount | `apps/frontend-gallery/bootstrap.jsx`, `index.scss` |
| Shared UI    | `apps/gallery-shared/` (alias `gallery-shared`) |
| Webpack      | `webpack.config.frontend-gallery.js`            |
| PHP enqueue  | v2 shortcode / block render                     |

## Detection and requested loading (`loader.js`)

The detector imports only `gallery-shared/loader`, the public entry for pending
root classification and deeplink parsing. The React bootstrap imports
`gallery-shared/runtime` after a gallery requests loading. This keeps React,
layouts and the lightbox session outside the initial detection script.

On `DOMContentLoaded` (or immediately if document ready):

1. Find pending modern visitor roots. Waiting for visibility has no recovery timer.
2. Request a mount within 200px of the viewport, or eagerly for a deeplink,
   explicit `ModulaGalleryInit()`, or saved lazy loading off
   (`data-modula-lazy-load="0"`). Same-page item hash changes also request their target.
3. Deduplicate each requested mount and start its recovery timer. After the
   eight-second stall window and four-second grace period, cancel the attempt
   and show a retry button. A rejected chunk offers retry immediately.
4. Load the shared React bootstrap, then mount only the requested element using
   DOM JSON or the existing protected REST endpoint. Each gallery loads
   independently; a stalled data request does not block another gallery or retry.
5. Build the preloaded state and await its layout chunk within the same recovery
   window. Only then create the store and render the React root, so a stalled
   layout download remains cancellable and retryable. Bootstrap and `Gallery`
   share layout resolution, including the compatible `grid` + `automatic` alias.

The public init/destroy/getInstance helpers are available before React loads.
Destruction accepts an element or its ID, including detached pending and mounted
roots. It cancels
the attempt, timer and visibility observer; REST fetches also receive an abort
signal. Shared chunk downloads may finish for other galleries, but stale attempts
and delayed reveal callbacks cannot recreate a destroyed instance. Retry creates
a fresh attempt while reusing successfully loaded shared assets.

SCSS: `index.scss` imports gallery-shared lightbox/hover/video partials.

### Visitor React dependency selection

Before evaluating the bootstrap, `loadReactDependencies.js` selects a matching
React/ReactDOM 18 pair already loaded by the host (normally WordPress, including
Compatible Pro comments). Both version strings must match, and the pair must
provide `useSyncExternalStore` and `createRoot`. The visitor webpack externals
read this selected pair from `window.ModulaGalleryReact`; the bundled JSX runtime
also consumes the selected React. No host `React`, `ReactDOM` or `wp.element`
global is replaced. This selection is shared by every Beta gallery on the page.

Lite still declares WordPress 5.3 as its minimum, so React 18 cannot be assumed
on every host. If the pair is missing, older, mismatched, or from another major,
the detector loads the bundled React 18.3.1 and then its renderer in separate
async chunks. These chunks stay outside the bootstrap vendor group, so a page
using a compatible host pair does not download them. Dependency selection and
fallback loading start only when a gallery requests mounting; failed downloads
use the existing gallery retry flow. The detector never enqueues WordPress React
just to detect hidden galleries.

This is a visitor-only build contract. Admin builds continue to use WordPress
dependency extraction, Pro comments retain their current enqueue/timing, and
classic galleries retain their existing runtime. A host's incompatible React
may coexist with the isolated fallback; deduplication is deliberately limited to
compatible pairs. Late third-party replacement/loading of host globals after
selection is not merged into an already mounted gallery. When updating the
bundled React major, revisit this compatibility check, JSX runtime, fallback
chunks and browser coverage together.

Async JavaScript filenames include their content hash. PHP still versions the
entry script; the entry's chunk map then requests the matching dependency build,
so an upgraded gallery cannot reuse an old vendor chunk with different React
bindings. Bootstrap CSS retains its separate existing identity mechanism.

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

Admin preview mounts the same `Gallery` from settings-editor code with `metadata.displayContext: 'settings-editor-preview'`. See [settings-editor 20](../../../gallery-editor/docs/contributors/20-gallery-shared-preview-bridge.md).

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
