# Lightbox open facade splits bind and session for bundle size

The modern lightbox open facade has two entry files:

- `lightboxOpenFacade.js` — bind on a host, open-at-root, and the React bind hook. Visitor `Gallery` and BnB import this so the main gallery chunk does not statically pull `@fancyapps/ui`.
- `lightboxOpenFacade.session.js` — open / close / active-for-gallery / preview patch. Bootstrap teardown and the editor preview adapter import this; Fancybox stays on the lazy open chunk plus these deliberate hosts.

Deeplink stays a separate hook that opens via the bind facade (`openModulaGalleryLightboxAtRoot`). Legacy jQuery Fancybox is untouched. Grouped settings win over pre-built `lightboxOpts` at open time (hybrid mapper).
