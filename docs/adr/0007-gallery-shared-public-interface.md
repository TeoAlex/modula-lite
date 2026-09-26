# Public gallery-shared interface: runtime vs preview entry points

Apps imported arbitrary deep paths under `apps/gallery-shared/` because the webpack alias pointed at the folder and the old `index.js` barrel was unused. That made every internal file look like public API and let editor-only helpers leak into mental models (and bundle graphs) without an explicit boundary.

We split the legal import surface into two entry modules: `gallery-shared/runtime` (visitor bootstrap — `Gallery`, store, data loader, layout registry loader, lightbox session teardown) and `gallery-shared/preview` (settings-editor preview bridge — eager layouts, preview contexts, store slice actions, item identity, filter/pagination preview CSS, lightbox preview helpers). Gallery-editor and frontend-gallery in this repo must import only those paths; ESLint `no-restricted-imports` blocks deep `gallery-shared/*` imports. Code inside `apps/gallery-shared/` keeps relative imports.

The albums editor (source in Pro, ADR 0012) is a legal `gallery-shared/preview` consumer for layout policy on album grouped settings writes and for custom-grid layout math on the albums editor canvas. It is not a settings-editor preview host: do not mount `createPreviewStore`, `Gallery`, or `CustomGridLayout` on album members. See ADR 0017.

`index.js` re-exports `runtime` only (legacy alias safety); new code should not import bare `gallery-shared`.

## Detection-only entry (2026-09-26)

`gallery-shared/loader` is a third intentional public entry for the visitor
detector. It exposes only pending-root classification and deeplink gallery-id
parsing, with no mounting, layout, editor or lightbox-session dependencies.
The detector imports this entry and asynchronously imports its React bootstrap
when visibility, an authored eager setting or intentional activation needs it.
ESLint restricts the detector to this shared entry; mounting continues to use
`runtime`, and the settings-editor preview continues to use `preview`.

The runtime barrel remains compatible for existing consumers. Its lightbox
teardown and active-session queries use the lightweight facade and do not
load the session. First-use loading and pending-open cancellation follow
ADR 0003. The preview entry retains synchronous session operations. Lazy
visitor layouts, eager preview layouts and the unknown-type fallback retain
ADR 0002.
