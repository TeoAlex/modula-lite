# Bootstrap stylesheet loading

`Modern_Gallery::bootstrap_stylesheet_url()` is the shared URL for the Beta
visitor enqueue, its preload, and the gallery editor preview. Its `ver` value is
the stylesheet's SHA-256 content hash, computed once per PHP request. A CSS-only
build therefore invalidates the URL even when the plugin version is unchanged.

The visitor receives this URL as `modulaGallery.bootstrapStylesheet`.
`loadGalleryStylesheet()` reuses that exact stylesheet or promotes its matching
preload. It exposes webpack's queryless `data-href` alias only for the selected
version, so MiniCssExtractPlugin's bootstrap import does not create another
stylesheet. The browser continues to request the versioned `href`.

The bootstrap import and stylesheet download run together, but the loader waits
for both before mounting. An existing link alone does not prove that styles are
ready: `link.sheet` or its load event must confirm readiness. Reading `cssRules`
is unnecessary, so cross-origin stylesheets also work. A failed or timed-out
stylesheet is removed, allowing the existing gallery retry action to request it
again. Concurrent galleries share the pending stylesheet promise.

Run `npm run test:wordpress-browser -- --spec bootstrap-stylesheet.spec.cjs`
against the designated Local site. The tests cover real saves and reopened
preview, desktop/mobile visitors, multiple galleries, cached navigation, a cold
preload/runtime race, retry, and mixed classic/Beta paint. The build-change test
temporarily appends a harmless CSS custom property to the generated stylesheet,
records both asset hashes, verifies the new URL and computed value, and restores
the original bytes. The site lock serializes this with other browser runs.

The change does not alter stylesheet rules, theme-inherited controls, JTG aliases,
or classic asset delivery.
