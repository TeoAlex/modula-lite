# Real WordPress gallery browser checks

Run `npm run test:wordpress-browser` from the Lite repository with the existing
Local site **dev** running at **http://localhost:10003**. This suite deliberately
supports that installation only. Its plugin directories must resolve to this
Lite checkout and the sibling `modula-pro` checkout, with Lite already active
and Compatible Pro (3.0.0+) installed. It requires macOS Local, its PHP/WP-CLI
runtime, Google Chrome, and the existing npm dependencies in both repositories.
The browser runner comes from the locked WordPress scripts dependencies.

The command rebuilds both plugins, including the editor, visitor, and classic
assets, then runs the same tests sequentially in Lite-only and Compatible Pro
modes. It records the previous activation list and restores it after **each**
mode, including failures. Leave the shared site and both build directories idle
during a run; do not toggle plugins or run a second build alongside it. A
WordPress option acquired atomically prevents overlapping fixture runners.
Unrelated plugins and site options are preserved.

For quick iteration after building, use
`npm run test:wordpress-browser -- --skip-build`. Evidence explicitly records
that builds were reused; use the default command for completion evidence.
Use `--spec slider-thumbnails.spec.cjs` to focus on the Slider journey.
Use `--spec responsive-images.spec.cjs` for saved SpeedUp and responsive delivery.
Use `--spec visibility-recovery.spec.cjs` for saved lazy loading, dormant galleries,
activation, manual initialization, deeplinks, and loading recovery.
Use `--spec small-loader.spec.cjs` for the detector's compressed-size budget,
dormant-only and visible-hero requests, and the Parallax save/reopen journey.
Use `--spec lightbox-on-demand.spec.cjs` for cold and warm lightbox actions,
failed-download retry, pending-action cancellation, keyboard focus, and the
lightbox editor save/reopen/visitor journey. Pro also checks delayed full-catalog
deeplinks into a paginated gallery, including destruction before the response.
Unavailable WordPress, login failures, build errors, and failed assertions exit
nonzero. There is no mocked-success fallback.

## Fixtures and authentication

Each run gets a random `modula-e2e-…` identifier. It creates a temporary
administrator, eight deterministic JPEG attachments, a tiny local video, fifteen
published galleries, one album, and seventeen shortcode pages. Six attachments keep
their WordPress-generated derivatives; one deliberately lacks them; one has a real
WordPress image edit, separate thumbnail-only crop, retained original, and stale
pre-edit derivative. Post/user meta
marks ownership; originals and derivatives live in a run-specific uploads folder.
Cleanup deletes only that run's content. No existing credentials are needed or
changed, and no database reset or site replacement is performed.

The login uses the real WordPress login form before tracing starts. Session state
is stored only in the gitignored run directory and removed at exit. Visitor
contexts explicitly use empty storage state and verify they are anonymous.

`catalog.json` is the shared fixture catalog for later audit tickets:

| Entry                                 | Purpose                                         |
| ------------------------------------- | ----------------------------------------------- |
| `galleries.visible` / `pages.visible` | Beta masonry editor-to-visitor journey          |
| `galleries.farOffscreen`              | Gallery below a 6,000px spacer                  |
| `galleries.hiddenTab`                 | Gallery inside an initially hidden tab panel    |
| `galleries.hiddenSlider`              | Slider inside a separate initially hidden panel |
| `galleries.automatic` / `pages.automatic` | Justified layout and compatible automatic-grid payload |
| `pages.catalog`                       | All four visibility cases, with reveal buttons  |
| `galleries.classic` / `pages.classic` | Classic editor and visitor smoke                |
| `pages.mixed`                         | Same-page classic and Beta layout-paint check   |
| `galleries.responsive`                | SpeedUp, compression and lazy-loading saves    |
| `galleries.responsiveCrop`            | Crop composition, DPR, Parallax, Slider and BnB |
| `galleries.editedResponsive`          | Current edited image and original download     |
| `galleries.lightboxCatalog`          | Paginated gallery with off-page item deeplinks |

The mixed page reuses `hiddenTab` as a visible Beta gallery with unchanged seeded
settings, so its geometry does not depend on a preceding save test. The authoring
journey deliberately keeps the same `visible` gallery across Lite and Pro and
checks the previous mode's saved values before making another edit.

The fixed originals are 1600×1200. Additional named derivatives are 320×240,
640×480 and 1280×960. A 300×300 top-left crop guards against replacing
the selected centered thumbnail with a differently cropped DPR candidate. The
catalog records all actual metadata and grouped settings. Seed operations use WordPress attachment metadata generation and
gallery save hooks. The tested edits use the supported editor controls and real
WordPress saves, followed by reopening and public shortcode rendering.

The failed-save scenario intercepts only the test gallery's settings write and
returns a 503. It verifies retained controls/preview and the displayed failure,
then removes the interception. Takeover currently retries on the **next edit**;
changing spacing retries the retained column change. The retry must receive a
real WordPress response, survive reopening, and appear to anonymous visitors.

## Beta Slider navigation

The Slider journey edits automatic, named, and custom cropped thumbnails in
the editor, saves and reopens them, then checks the anonymous Beta visitor.
Desktop DPR 1 and mobile DPR 2 runs inspect actual responsive files and exercise
pointer, keyboard, touch, and virtualized navigation. Separate fixtures cover
missing derivatives, video posters, no-JavaScript output, and initial HTML with
scripts held back. The initial-HTML network attachment isolates duplicate
navigation requests from later main-slide loads. Classic Slider and album
checks only confirm unchanged legacy output; their files are not optimized.

## Beta responsive delivery

The responsive journey saves SpeedUp and lazy-loading choices, reopens the editor,
and compares preview, initial HTML, bootstrap attributes, picture candidates and
mounted visitor selections. Desktop DPR 1 and mobile DPR 2 retain requested URLs,
transfer sizes and response MIME types. Crop checks inspect both the selected
file's actual dimensions and pixels, so a different crop cannot pass as a sharper
version of the selected composition. Edited attachments must use the current file
while downloads retain the original.

The external CDN cannot retrieve this localhost site. This journey intercepts only
`https://wp-modula.b-cdn.net/**` and serves the actual local WordPress fixture file
identified by the SpeedUp URL. It validates the source belongs to this run's upload
folder. Saves, PHP hooks, HTML and browser selection remain real. This tests URL
policy and duplicate delivery; its JPEG bytes and MIME types do **not** measure live
CDN compression or format negotiation.

## Evidence and recovery

The visibility journey saves lazy loading off and on, inspects the settings-editor
preview, reopens the controls, and checks the anonymous visitor. Desktop and mobile
catalog checks leave the page idle for 15 seconds, then activate the tab and scroll
to the far-offscreen gallery. Navigation, idle, and activation requests are retained
separately. Initial HTML requests and shared hero assets are not attributed to the
watchdog. Deliberately held or failed chunk requests exercise the retry UI; late
completions and destruction must not create another instance. These checks cover
the real production chunks, whose filenames may be numeric. Layout recovery covers
DOM bootstrap, a successful protected REST response followed by a stalled layout,
and the compatible `grid` + `automatic` DOM payload. The last case adapts the
fixture's public JSON because PHP normalizes new saves to `justified-grid`.

Outputs live under `.scratch/wordpress-e2e/<run>/`:

- `environment.json`, `browser.json`, `assets.json`: revisions, dirty-tree
  fingerprint, runtime versions, activation state, and local script/style hashes.
  Browser checks compare served Lite/Pro scripts and styles with those hashes.
- `catalog.json`: fixture IDs, URLs, settings, and image metadata. These URLs are
  intentionally removed at cleanup; rerun to recreate equivalent fixtures.
- `lite/` and `pro/`: Playwright JSON reports, screenshots, traces, network and
  console attachments, and each mode's activation/restoration records.
- `cleanup.json`: final cleanup and activation restoration result.
- Build logs: compiler output from both repositories.

Use `npx playwright show-trace <path-to-trace.zip>` to inspect a failure. Traces
include editor requests and local session information; keep the ignored evidence
private. They contain no login password, and cleanup deletes the temporary user.

Normal failure, Ctrl-C, and termination run cleanup. If the process or machine
is forcibly killed, the persistent site lock prevents another run from hiding
the unfinished state. Recover using the identifier printed by the runner:

```sh
npm run test:wordpress-browser -- --cleanup modula-e2e-0123456789abcdef
```

Recovery refuses any identifier that does not own the lock. Do not remove the
lock by hand: recovery restores the saved activation list and deletes only the
matching fixtures. A new run reseeds the same catalog with new IDs.

## Scope of the baseline

The suite checks desktop/mobile layout and image content, real save/reopen and
retry behavior, Lite/Pro capability gating, classic persistence, and mixed-stack
layout paint. Mixed-stack lightbox and Pro visitor chrome remain best-effort per
ADR 0033. Their behavior is not promoted to a stronger compatibility guarantee.

The catalog test records hidden/offscreen behavior after 12 seconds, beyond the
current recovery timeout. It does **not** require performance fixes from later
tickets. Console failures and network activity remain in the evidence. These
local correctness checks are neither homepage Lighthouse scores nor real-user
Web Vitals, and introduce no performance-budget claims.

Add feature-specific scenarios to this directory and reuse `catalog.json` and
`evidence.cjs`. Keep positive saves and visitor HTML real; scope any intentional
failure interception to a single fixture operation. Keep tests serialized while
plugin activation is global to the shared site.

## Comments on first use

`--spec comments-on-demand.spec.cjs` checks deferred Beta comments on desktop
and mobile, keyboard focus, selected-image recovery after JS/CSS failures,
pending-open cancellation, isolated guest submissions and moderator-only API
access. `react-dependencies.spec.cjs` covers enable/disable in the editor,
save/reopen, cached navigation and reuse of one React renderer.

Pro builds a small Beta loader plus content-hashed runtime/style chunks alongside
the unchanged eager classic entry. The visitor lightbox waits for comments before
its first slide event; loaded resources are reused and failed loads can retry.
Shared WordPress dependencies remain registered through the asset manifest.
Mixed pages reuse an already initialized classic comments integration. The Beta
toggle uses SVG, without adding Dashicons. Fixture cleanup also removes comment
notifications belonging to the run's galleries.

## Compact initial Beta data

`--spec compact-data.spec.cjs` checks inline payload repetition, restored tile
presentation and useful no-JavaScript output across ordinary gallery pages.
Measurements distinguish decoded JSON/HTML from the actual encoded response body
and HTTP transfer. The browser benchmark calls the real DOM data loader for both
complete and compact representations, including default expansion; it is a small
fixture microbenchmark, not a Web Vitals result.

Only identical tile classes and item/link attributes move to `itemDefaults` in
inline Beta JSON. The DOM loader restores complete items before gallery config,
store and item-tile preparation. Extension filters, editor preview, REST catalog
pages, media URLs/crops, optional interaction data and fallback HTML retain their
existing contracts. A one-item gallery stays unchanged; older full inline data
continues to load. No additional request, shared cache or persisted schema is used.

The isolated `compactControls` gallery saves/reopens page size and filter-count
settings, checks preview page boundaries, then exercises server pagination and
filtering, signed Image Guardian URLs, EXIF captions and the toolbar-selected original-file
download response. Chrome cancels saving that protected download on both the old
and compact builds; the test records this pre-existing limitation and compares
the selected endpoint response byte-for-byte with the original fixture image.
