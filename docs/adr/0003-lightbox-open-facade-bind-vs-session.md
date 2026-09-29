# Lightbox open facade splits bind and session for bundle size

The modern lightbox open facade has two entry files:

- `lightboxOpenFacade.js` — bind on a host, open-at-root, the React bind hook, synchronous close/active queries, and cancellation of a pending open. Visitor `Gallery`, BnB, and bootstrap teardown use this surface without statically pulling `@fancyapps/ui`.
- `lightboxOpenFacade.session.js` — synchronous open / close / active-for-gallery / preview patch for the editor preview adapter. The visitor loads the underlying session and vendor styles only on first use.

Deeplink stays a separate hook that opens via the bind facade (`openModulaGalleryLightboxAtRoot`). Legacy jQuery Fancybox is untouched. Grouped settings win over pre-built `lightboxOpts` at open time (hybrid mapper).

## Visitor session deferral (2026-09-26)

The former allowance for bootstrap to import the session made every mounted
Beta gallery download Fancybox even without a lightbox action. Teardown now
consults only an already loaded session; it never initiates an import.

One pending visitor action owns slide preparation and loading across gallery
hosts. Concurrent actions reuse that request and preserve its selected item.
Close, binding cleanup, and gallery destruction cancel the pending action;
a late module completion cannot open it. Failed imports reset their cached
promise and expose a persistent Retry lightbox button for the same action.
Successful imports are shared for later opens. This retains a single active
modern session without adding mixed-stack lightbox isolation.

The settings-editor category preview retains synchronous open/patch/close
through its existing preview boundary. Making all session methods asynchronous
would unnecessarily change that live preview contract. Keeping the static
session in visitor bootstrap was rejected because it defeats first-use loading.
