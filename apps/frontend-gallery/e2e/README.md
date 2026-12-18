# Real WordPress gallery browser checks

Run `npm run test:wordpress-browser` from the Lite repository. Without
configuration it targets the existing macOS Local site **dev** running at
`http://localhost:10003`; [Choosing the Local site](#choosing-the-local-site)
points it at another Local site, for example on Windows. The suite runs only
against the one site it is configured for. Its plugin directories must resolve
to this Lite checkout and the Pro checkout (by default the sibling
`modula-pro`), with Lite already active and Compatible Pro (3.0.0+) installed.
It requires Local (macOS or Windows), its PHP/WP-CLI runtime, Google Chrome,
and the existing npm dependencies in both repositories. The browser runner
comes from the locked WordPress scripts dependencies.

## Choosing the Local site

Four settings choose the site. Each one comes from an environment variable,
else from `apps/frontend-gallery/e2e/local-site.json` (gitignored, one per
machine), else from the macOS default:

| Setting    | Environment variable   | Default                  | Meaning                                                                                      |
| ---------- | ---------------------- | ------------------------ | -------------------------------------------------------------------------------------------- |
| `site`     | `MODULA_E2E_SITE`      | `dev`                    | The site's name in Local.                                                                    |
| `url`      | `MODULA_E2E_SITE_URL`  | `http://localhost:10003` | The site's address, as its `siteurl` option stores it. http or https, without a path.        |
| `proRoot`  | `MODULA_E2E_PRO_PATH`  | `../modula-pro`          | The Pro checkout. A relative path starts from this Lite checkout.                            |
| `localApp` | `MODULA_E2E_LOCAL_APP` | the default install      | The folder Local is installed in, for its bundled WP-CLI. Needed only for a custom location. |

The runner finds the site in Local's `sites.json`, then uses the PHP build,
`php.ini` and WP-CLI that Local runs it with. Before changing anything, the
fixture driver checks that WordPress's `siteurl` equals `url`. A wrong site, an
unknown setting in the file or an address with a path stops the run. Evidence
records the site as `site` and `localSite` in `environment.json`.

**Windows.** Local keeps its data in `%APPDATA%\Local`, and its PHP builds in
`lightning-services\php-<version>+<n>\bin\win64`. The runner looks for Local in
`%ProgramFiles%\Local`, `%ProgramFiles(x86)%\Local` and
`%LOCALAPPDATA%\Programs\Local`. Set `localApp` if Local lives elsewhere. Pro is
an ordinary folder in `wp-content\plugins`; a symlink is not needed. Example
for a site `modula` served at `https://modula.com`, with Pro in the sibling
`modula` folder and Local installed in `C:\sites\Local`:

```json
{
	"site": "modula",
	"url": "https://modula.com",
	"proRoot": "../modula",
	"localApp": "C:\\sites\\Local"
}
```

Run it from PowerShell or Git Bash, like on macOS:
`npm run test:wordpress-browser -- --skip-build --spec journey.spec.cjs`.
Notes for Windows:

- **https sites.** Local's router serves an https site with its own
  certificate, `%APPDATA%\Local\run\router\nginx\certs\<host>.crt`. Chrome
  trusts it once Local has added it to Windows (Local's *Trust* button for the
  site's SSL). Node does not read the Windows store, so the runner restarts
  itself with `NODE_EXTRA_CA_CERTS` set to that one certificate. TLS checks stay
  on for every other host. If you set `NODE_EXTRA_CA_CERTS` yourself, the
  runner keeps it, and your bundle must include the site's certificate.
- **ImageMagick.** The runner puts the PHP build's `ImageMagick` folder first
  in `Path`, so `php_imagick.dll` loads as it does in Local's own shell.
- **Ctrl+C** reaches the runner and every build, Playwright and WP-CLI process
  in the same console. The runner then restores the site, as on macOS.
- **Not covered on Windows yet:** `--pro-package` redirects a Pro *symlink*
  (macOS layout), and the proofing mail checks read Local's Mailpit at
  `localhost:10000`, which on Windows is the site's own Mailpit web port in
  `sites.json`.

The command rebuilds both plugins, including the editor, visitor, and classic
assets, then runs the same tests sequentially in Lite-only and Compatible Pro
modes. It records the previous activation list and restores it after **each**
mode, including failures. Leave the shared site and both build directories idle
during a run; do not toggle plugins or run a second build alongside it. A
WordPress option acquired atomically prevents overlapping fixture runners.
Unrelated plugins and site options are preserved.
The serial matrix has a 20-minute total deadline per mode; individual test,
assertion and navigation deadlines remain configured separately.

The run owns a primary administrator whose login is the run identifier and may
also own secondary users for permission tests. Native checks that require the
browser's actor must select that primary login as well as the ownership marker;
the ownership marker alone does not imply a single user. Cleanup removes all
run-owned users.

The runner also installs an owned temporary visitor fixture. On run-owned pages
only, it removes run-owned pages from `get_pages` results used by automatic theme
navigation. This keeps the initial viewport stable as native and browser cases
create more pages, without disabling gallery lazy loading or changing ordinary
site pages. On run-owned pages it also restores the browser's `[hidden]` rule,
which some themes (Divi) override, so hidden-tab fixtures stay hidden. Cleanup
verifies and removes the fixture file. The run's administrator uses the
`en_US` locale and signs in through `wp-login.php?wp_lang=en_US`, so specs find
English admin labels on a site in another language. The site's language is not
changed. Use
`--spec fixture-isolation.spec.cjs` to check both the isolated navigation and the
unchanged navigation on the ordinary home page.

Use `--skip-build --spec freeform-composition.spec.cjs --grep 'MCP Freeform'`
for the bounded Freeform ability discovery/create/select/read journey and Beta
editor reopen. It reuses the shared actor, official authenticated MCP session,
owned duplicate/embedded catalog and cleanup. Native checks run without the MCP
adapter. Existing stored composition remains readable in Lite; Compatible Pro authors complete desktop replacements and deterministic resets;
Lite independently refuses placements-only and dormant mutations. The composition
journey follows MCP-authored duplicate occurrences through real editor reopen and
desktop/tablet/mobile visitor paint, stacking and lightbox catalog order. Negative
cases cover malformed JSON collections, geometry, membership, stale revisions and
Pro loss between discovery and admission. In Compatible Pro,
`abilities-freeform-lifecycle.cjs` then follows an MCP-authored gallery through
append, single-occurrence removal, refused ambiguous removal, reorder, Custom Grid
round trip, Lite free-layout switch with dormant geometry, reactivation, duplication
and Preset application, writing `pro/abilities-freeform-lifecycle.json` for the
`MCP Freeform lifecycle` rendered case (editor, visitor devices, Pro-off fallback).
Its duplicate occurrence comes from the `abilities-freeform-occurrence` fixture
action, because abilities address images by attachment ID. The full
Freeform spec also prepares these focused contracts before its rendered cases.
The mixed-catalog Pro cases include a Video row and need the Video extension
enabled on the Local site; with it disabled the editor shows one tile fewer.

For quick iteration after building, use
`npm run test:wordpress-browser -- --skip-build`. Evidence explicitly records
that builds were reused. That is valid completion evidence when only PHP
changed. Rebuild when JS, CSS or built assets changed. The default command (no
`--spec`) runs the whole suite and is reserved for the level 3 triggers in
[test selection](../../../docs/agents/testing.md).
Add `--keep-going` to inventory failures in one lifecycle. After a mode is
activated, a failing pre-check or helper is recorded and the remaining
pre-checks still run. A Lite Playwright failure no longer prevents the Pro
pass. Setup, activation, restore, cleanup and Ctrl-C still stop the run. The
run writes `keep-going-failures.json` and exits non-zero if anything was
recorded. Specs whose pre-check failed may fail as a consequence; triage from
the first recorded failure.
Specs for unreleased features are kept as backup in [`parked/`](parked/README.md).
Playwright ignores that folder, and the runner skips their pre-checks.
Use `--spec item-link-xss.spec.cjs` for unsafe image links (`javascript:`).
Its `item-link-xss` fixture action makes two run-owned Beta galleries for each
of the External URL, Fancybox and Image-click-prefers-URL click modes, and one
page that embeds all of them:
- a saved gallery, whose link went through the merged-items save. The action
  asserts that the save stored `''`.
- a legacy gallery, whose stored rows get the payload written directly, the way
  a link saved before the fix would be stored.

The spec checks three things:
- the REST merged-items save, as the run administrator;
- that no tile href or `data-modula-item-url` in the server HTML or the hydrated
  DOM starts with `javascript:`, `data:` or `vbscript:`, for an anonymous
  visitor;
- that clicking each legacy tile, and its lightbox image where Fancybox opens,
  runs no script.

Use `--spec beta-caption-albums.spec.cjs` for Beta gallery captions as the
Media Library Caption (support #51578). Its `beta-caption-albums` fixture
action makes two attachments of its own (their text is changed, so the shared
catalog's stay untouched), each in a run-owned Beta gallery whose lightbox
shows captions: `edited`, and `legacy`, whose row caption is also the Media
Library Description with an empty Caption, as the gallery editor saved it
before the remap. With Pro it adds a classic album and a Beta album (Album
visitor frontend) holding both galleries, with Lightbox, Show title and Show
caption on. The setup doesn't call the code under test, so it also runs on the
older code. The spec types an italic caption in the item panel's Visual editor
and checks the Media Library Caption (Description unchanged). It checks that
the legacy gallery's visitor output still carries the row caption, then that
the editor's notice and Move to Caption move it into Caption and the notice
stays gone after a reload. With Pro, both album lightboxes show each member's
title and caption, and the Beta album's slide `alt` is empty (no caption
markup). Typing in the caption's Code tab alone saves nothing (see the
ticket), so the spec types in Visual.
Use `--spec settings-page.spec.cjs` for Modula Settings: section navigation and
`?section=` addresses, legacy `?tab=` aliases, one Save across two sections with
reload, a rejected save (the visitor fixture's `X-Modula-E2E-Settings-Fault`
header makes the Image licensing pre-update filter return an error), the
unsaved-changes guard, and the header bell: the
`settings-page-notification-seed` action adds one WPChill notification owned by
the run (`settings-bell-{run}`, removed by cleanup if the case did not dismiss
it); the case opens, closes and dismisses only that one, and never uses Dismiss
all, which would clear the site's own notifications. Section cases follow: Galleries covers the Lite Trio
locks and the Share by email mockup, and with Pro the standalone pages (save,
reopen, and the gallery resolving under the new slug), the link parameter, Copy,
and the Default preset (save, plus Pro's error for an unknown preset).
Performance covers the Lite Trio lock of Image compression and, when the site
is not production (the fixture reports `compressionAvailable`), the disabled
controls with the local-site note. With Pro, the compression toggle and its
thumbnail and lightbox types save and reopen; the visitor fixture's
`X-Modula-E2E-Compression-Available` header makes the settings class's
environment check pass for those requests only, so this case also runs on the
Local site. Protection covers the Lite Business lock of Watermark and, with Pro,
the Watermark fields with an image chosen in the media library (the first
catalog attachment), switching sections, save, reopen and Remove; then Image
Guardian: its fields showing only while site-wide protection is on, the
notice, and the post picker searching for a catalog page, saving it as an
exception and removing it. Roles covers the Lite Business lock of the matrix
and, with Pro, the Contributor row: Access off disabling and clearing it, Access
on checking every permission (as the old role cards stored), save, reopen and
the capabilities Pro applied (read back by the `settings-page-roles-state`
action); the Editor's not-applicable Upload; "Show N more roles" and "Show
fewer roles" with the keyboard; then, when the Albums extension is active, the
Albums tab saving album capabilities without changing gallery ones (this needs
a Pro build with Pro's album role capabilities ticket, which applies album
choices). Connections covers the Lite locks (Instagram Trio, YouTube and
Vimeo Starter, each with its own Upgrade) and, with Pro, Instagram's Connect,
YouTube's Refresh and Disconnect, Vimeo's read-only keys while connected, Copy
for the redirect URI, Disconnect, then new keys saved, reopened and used by
Vimeo's Connect. For it the case calls the `settings-page-connections-seed`
action, which removes the Instagram token (a stored one would schedule Pro's
sync cron) and connects YouTube and Vimeo with stand-in tokens and keys;
Disconnect only deletes them, so nothing calls Google or Vimeo. It seeds from
the case, not the setup step, because later setup checks
(`abilities-watermark-video`) call YouTube with the site's real token; restore
puts the real tokens back. The Connections Pro case needs Pro's Instagram and Video extensions
active. Email covers Lite's locked placeholder (Business badge, the disabled
tabs, sender fields and test email) and, with Pro's Image Proofing extension
active, the sender fields and a logo from the media library, both template
subjects, save, reopen and removing the logo, and the Invitation message:
edited in Code and in Visual, a placeholder chip at the cursor, save and
reopen in both modes, then Reset to default saved and reopened. It does not
send the test email. Debug (Lite only) covers the Debug log card: turning
logging on, a Save the service refuses (with the visitor fixture's
`X-Modula-E2E-Debug-Log-Unavailable` header uploads report an error, so the
log cannot open its storage) showing its reason, the retried Save, reopen,
one entry written by the `settings-page-debug-log-seed` action, Download (the
saved file holds the entry), Clear, and turning logging off. Every request in
that case carries `X-Modula-E2E-Debug-Log-Root`, which moves the log under the
run's uploads folder (`settings-debug`, removed by cleanup), so the site's own
Modula Debug Log is never read or cleared. Pro cases assume pretty permalinks and a Business license on the dev
site (Watermark and Roles need Business; the Galleries and Performance cards
and Instagram need Trio). Its `settings-page` fixture action snapshots
`modula_image_licensing_option`, `modula_debug_log`, `modula_standalone`,
`mas_gallery_link`, `modula_new_galleries`, `modula_speedup`,
`modula_watermark`, `modula_image_guardian`, `modula_roles`, the role table
(`{prefix}user_roles`), `modula_video_vimeo_creds`, the Vimeo, Google and
Instagram token options and `modula_image_proofing_emails` for restore and
cleanup; restoring `modula_standalone` also schedules Modula's rewrite flush.
Use `--spec extensions-license-card.spec.cjs` for Modula › Extensions: which
plan groups offer "Upgrade to <plan>" and the license card, by license state.
Lite alone offers every plan, every switch is locked and there is no card. With
Compatible Pro and the dev site's license, a plan offers an upgrade exactly when
the license does not cover it. Past renewal grace no plan offers one, every
switch is locked, and the card shows Expired with Renew and Change key and no
Deactivate. For that case the visitor fixture's `X-Modula-E2E-License-Expired`
header makes Pro read its stored license answer and license-status cache as a
license that expired 30 days ago. It filters reads only (nothing is stored, and
the license server is not called), and it needs the site's saved license key.
The filters start on `init`, so what Pro decides before that (which modules
load, hence the admin menu) still follows the real license. The case only
asserts the extensions and license routes and the page they drive.
Use `--spec album-role-capabilities.spec.cjs` (Compatible Pro only) for album
role capabilities. It needs the Roles and Albums extensions active on the dev
site. Its `album-role-capabilities` fixture action runs with Pro skipped and
saves the role table (`wp_user_roles`), `modula_roles` and
`modula_album_roles_migrated` for restore and cleanup. It then strips the
editor and author album capabilities and clears the migration record, so the
first real request runs Pro's migration. It also creates an owned editor with
REST session headers, and an album owned by the run administrator and another
owned by that editor. The spec checks that the editor still edits both albums
after the migration. A `modula_roles` save through the Settings REST route
that turns off "Edit Others Albums" then takes away only that access: the
editor's own album and gallery access stay unchanged.
Use `--spec album-visitor.spec.cjs` (Compatible Pro only) for Pro's Album
visitor frontend. The seed adds two galleries and albums of its own: a stored
Beta Grid album, one with the lightbox off, a classic album, a Beta album with the
rollout gate off, and an album with no stored flag on a page of its own. Pro's
`modula_album_visitor_frontend` gate defaults to on (album-frontend ticket 12),
so every stored Beta album on the site renders with the new frontend; the
visitor fixture turns it off only for the run's albums that carry
`_modula_e2e_album_visitor_gate_off`.
The catalog's Beta albums of the album settings specs (captions, download,
zoom, EXIF, Guardian, layout, lightbox, slider, presets, …) carry the same
opt-out: those specs check the classic album visitor.
The spec checks, as an anonymous
visitor, which albums render with the new frontend and which keep the classic
album, the Grid columns, gutter, covers and titles, a gallery member opening its
own images in the lightbox (its right thumbnail strip docked 10px from the
lightbox edge, measured by `thumb-strip.cjs`, which `lightbox-on-demand`
shares), and a nested album, custom URL and standalone page being followed
(the custom URL's request is answered in the browser). Each
album-frontend ticket extends this spec. Its nested trees (`albums.visitor.tree`)
are albums created with their `post_parent`, with Back to album on: a Beta parent
with a Beta gallery (its title and Download all above and below on, so its page
shows what its items hooks print next to the mount without doubling them) and a
Beta, a classic and a Beta child, a classic parent with a Beta and a
classic child, and a Beta parent whose Beta and classic children have "Merge
galleries and albums" off; the spec walks them through their standalone pages.
Its filtered albums (`$album_visitor_filter_album`) share three members tagged
with album filters, one with two, and differ only in their filter bar settings.
Use `--spec gallery-sort-popover.spec.cjs` for the canvas toolbar's Sort
popover (Compatible Pro): "Sort · <mode>", the Sort by radios and their arrow
keys, Escape back to the button (also with Select multiple on or an image
panel open, which stay until a second Escape), and "Open drag-and-drop
reorder" into the Reorder dialog: it is as tall as its grid, and on a short
window stops at its max height while the grid scrolls; a tile's arrows show on
hover and on focus; its arrows and a drag change the draft,
Cancel, Escape and Close drop it, and Save order persists it after a reload.
With Select multiple and Select all at 1440px, the toolbar stays one 60px
line that doesn't overflow, Sort's name keeps its whole mode, and no control crosses
the Add split; at 1200px the controls wrap instead. It chooses no sort
mode, and the save test saves the order back, so the shared `visible` gallery
keeps its order; Lite checks that the toolbar has no Sort. The helpers are in
`gallery-reorder.cjs`.
Use `--spec gallery-width-unit.spec.cjs` for Gallery width's px / % toggle:
switching keeps the number, Undo puts the unit back, a px width saves and
reopens, and an anonymous visitor's gallery takes that width. Its Custom grid
case (ticket 100) shows the row on the `betaCustomGrid` gallery, narrows the
canvas live to 50% and checks the visitor's gallery at half its column. Each
test writes back its gallery's stored width in `finally`.
Use `--spec custom-grid-save-during-gesture.spec.cjs` for a Custom Grid unlock
followed by a slow resize while `save-merged-items` is delayed (`page.route`):
a save already in flight lands without cancelling the resize, a save scheduled
before the resize waits for its release, and the new size survives a reload.
It puts back the `betaCustomGrid` gallery's rows after each test.
Use `--spec slider-thumbnails.spec.cjs` to focus on the Slider journey.
Use `--spec filter-initial-state.spec.cjs` for default-filter save/reopen and
first visitor results, server filter pages/load-more, All/unavailable fallbacks (including
hidden-All dropdowns), independent
galleries, classic controls alone or in either mixed classic/Beta order, and
side bars ("Left", "Right", "Left and right") beside each layout type with
filters, and above its tiles on a phone (`$filter_sides_fixtures`,
`filter-bars.cjs`, which `album-visitor` shares). It owns small filtered galleries in the shared catalog. Compatible Pro
exercises authoring, side bars and classic filters; Lite verifies the
unfiltered fallback.
The mixed cases also exercise modern pagination readiness and independent actions.
Use `--spec responsive-images.spec.cjs` for saved SpeedUp and responsive delivery.
Use `--spec mobile-crop-delivery.spec.cjs` for custom 600px crops, native encoding,
mobile DPR 1.75/2, and controlled CDN redirects with hidden-tab activation.
Its lazy-image handoff also uses 4× CPU slowdown to expose premature fallback
requests while React constructs a responsive picture.
Use `--spec visibility-recovery.spec.cjs` for saved lazy loading, dormant galleries,
activation, manual initialization, deeplinks, and loading recovery.
Use `--spec small-loader.spec.cjs` for the detector's compressed-size budget,
dormant-only and visible-hero requests, and the Parallax save/reopen journey.
Use `--spec layout-stability.spec.cjs` for Parallax's first-paint geometry,
portrait image reservation, cold/warm cache, delayed images/CSS, mobile DPR
1.75/2 and desktop DPR1, motion preferences, resize, lightbox, shuffle, eager
hidden tabs and lazy dormancy. Browser-only observers and the retained trace
filmstrips separate layout shifts (including recent-input exclusions) from
intentional transforms and record paint/image/font/style timing. These are
controlled local measurements; production Lighthouse comparisons still require
a separately authorized upload.
Use `--spec lightbox-on-demand.spec.cjs` for cold and warm lightbox actions,
failed-download retry, pending-action cancellation, keyboard focus, the
lightbox editor save/reopen/visitor journey, and thumbnail-strip geometry
(Below cold/warm desktop/mobile; Left and Right desktop sidebars docked 10px
from their edge + mobile layout integrity via REST-saved position). Pro also
checks the Right strip clearing the open Comments column and returning to the
edge when Comments closes, both side strips in the editor's Lightbox preview,
Show thumbnail strip save/reopen, comments-open/closed strip geometry, and
delayed full-catalog deeplinks into a paginated gallery, including destruction
before the response.
Use `--spec lightbox-zoom.spec.cjs` for the visible Pro zoom master Off/On,
editor save/reopen, the Zoom options "Trigger on hover" save/reopen (hover alone
then does not magnify), fitted-image mouse/touch gestures, toolbar overflow,
navigation, close-on-click and add-on magnification. Lite verifies that an
unavailable Pro control does not disable its existing native zoom. The scenario
reuses the owned offscreen gallery and requires an image larger than its viewport.
Use `--spec listing-publication-date.spec.cjs` for classic/Beta gallery Quick
Edit publication dates, sparse saves, identity/content preservation, date ordering
and explicit Scheduled status. A run-owned actor/header scopes the test site's
Europe/Bucharest timezone while the browser uses America/Los_Angeles; existing
site options are not overwritten. Winter and summer dates exercise UTC conversion.
A second case creates its own gallery, writes rows without focal/grid-lock keys and
with a non-empty `videoSrc`, and checks a date-only Quick Edit leaves the stored rows
unchanged; the gallery is deleted in `finally` (runner cleanup covers interruption).
Use `--spec vimeo-showcase.spec.cjs` for Showcase URL/error handling, real
modern import/save/reopen, legacy AJAX, native ability and authenticated MCP
bounded resolution/replay. The temporary visitor fixture substitutes only Vimeo
transport for its owned actor/header; gallery persistence remains real. Provider
pages and visitor iframe handoff are controlled evidence, not proof of live Vimeo
API access or playback. Record an existing live test connection separately; do not
copy customer credentials into fixtures. The runner prepares the normal MCP
adapter transport for this focused spec and cleans it through the shared lifecycle.
Use `--spec freeform-composition.spec.cjs` for the Custom Grid transient guide,
held drag/resize, scrolled surface alignment, Escape cancellation and displaced
neighbors restored by one Undo. Lite also checks the locked Freeform option.
Compatible Pro composes a six-occurrence mixed catalog (duplicate attachment,
local video, content block and shortcode), checks transient overlap, Undo/Redo,
cancellation, resize and extent growth/shrink, then saves/reopens the real editor
and compares anonymous desktop geometry, stacking and duplicate lightbox order.
It uses the dedicated `freeform` gallery and existing video fixture; editor guide
and pointer controls must be absent publicly.
Select `--grep 'Custom Grid guides'` for the shared Lite/Pro capture-loss
regression. It holds native drag/resize across controlled capture loss before
native mouse release, checks repeated terminal events, one-step history and
Escape/pointercancel/blur, then verifies saved cells after reopen and anonymous
paint. Capture loss alone must neither save nor cancel the provisional layout.
The focused continuation uses a saved mixed composition for all four stacking
commands, duplicate-occurrence selection, shortcode stacking, Undo/Redo,
save/reopen, held Freeform drag/resize guides, and automatic tablet/mobile paint.
It compares preview and anonymous output at matching container widths, checks
read-only device previews without settings writes/history entries, then resizes
the public mobile container and opens the duplicate in catalog lightbox order.
Use `npm run test:wordpress-browser -- --skip-build --spec freeform-composition.spec.cjs --grep 'Freeform stacking'`
after building the affected editor/visitor assets to run that continuation only.
`--grep <test-title-pattern>` forwards a Playwright title filter in either edition;
it retains the normal fixture ownership, asset evidence, debug-log and cleanup
lifecycle. It filters browser scenarios; native checks selected by a spec keep
their existing selection.
The short-catalog regression can be selected with `--grep 'Interaction guide fills'`.
It holds a drag with one item, verifies the guide reaches the preview's lower
edge before and after scrolling and paints its bottom line, then cancels. Lite covers Custom Grid; Pro
covers both Custom Grid and Freeform. This does not rerun the full composition
or responsive journey.
The lifecycle/fallback continuation is selected with
`--grep 'Freeform lifecycle|Freeform availability'`. It covers first-session UI
removal of a duplicate without an extra history step, catalog additions, layout
round-trips, duplication, settings Presets (including a fresh target), dormant
geometry across a Classic save, and real Media Library folder synchronization.
The availability journey keeps one saved composition across Pro on → off → on,
checks anonymous Lite Masonry output and an existing private-gallery restriction,
then verifies restored editor/visitor geometry. Activation is serialized by the
existing site lock and restored in both the test's `finally` and runner cleanup.
`wordpress-driver.cjs` shares the runner's existing WP-CLI implementation with
these journeys. Its PHP/runtime paths are supplied by the runner; every action
still uses `wordpress.php` ownership checks. Do not invoke it outside an owned run.
The autosave/status continuation uses
`--grep 'Freeform autosave acknowledgement|Gallery save indicator'` after building
the editor. Pro holds an earlier real settings response across a live resize and
drag, then checks Undo/Redo, cancellation, reopen and anonymous geometry. The
shared Lite/Pro Custom Grid journey checks settings debounce, completed edits
while saving, queued item writes, one injected settings failure, an unrelated
successful item save and recovery of the current document. Successful writes
remain real; only acknowledgement timing and the single failed request are
controlled. The source gallery is never used; all changes stay in the dedicated
`freeform` gallery and normal runner cleanup.
The safe-release continuation uses `--grep 'Freeform prompt release'`. Pro checks
short drag/resize with both capture-loss/release orders, pointer identity,
repeated terminal events, one-step Undo/Redo and genuine cancellation, then real
save/reopen and anonymous geometry. Starts and movement use browser mouse input;
terminal ordering is deliberately dispatched to reproduce the observed
`lostpointercapture` before `pointerup`. This controlled sequence is distinct
from the separate native in-app Browser replay. It uses the dedicated `freeform`
gallery and the shared authentication, evidence and cleanup; the user's gallery is not a fixture.
Freeform rows carry an optional gallery-local `freeformId`; legacy IDs are
projected without read-time persistence, then pinned on writes. Presets retain
the target composition, and `_modula_freeform_placements` carries dormant geometry
through Classic's settings whitelist. No attachment identity migration is involved.
Use `--spec gallery-business-operations.spec.cjs` for the reusable grouped-settings
writer, no-repair reads, mixed-item/custom-grid persistence, composition without
shared attachment-text writes, the editor's explicit attachment-text sync, and
Pro Password Protect synchronization. The runner executes the matching PHP
service checks after activating each mode and before the browser spec. These
checks use the same site lock, temporary actor, owned content and cleanup; their
results are retained in `<mode>/gallery-business-operations.json`. The browser
reopens the editor, checks the supported REST interfaces and views the second
gallery sharing the attachment anonymously. Pair with `journey.spec.cjs` for
the real settings controls/save/retry/reopen/visitor and classic smoke journeys.
Use `--spec legacy-rest-credentials.spec.cjs` for anonymous and authenticated
non-editor credential redaction on the core gallery REST field: individual and
collection responses, view/embed contexts, `_fields`, per-gallery author access,
disabled protection with retained credentials, and sparse legacy meta. It also
checks v2 password and username redaction (settings reads, the bootstrap route
and visitor HTML) and unpublished access, Gutenberg block rendering, real Beta
editor save/reopen, and Pro classic save plus wrong/correct visitor
credentials. The runner seeds
separate owned galleries and a secondary author per mode through the shared
fixture action. Its private mode manifest contains an owned session cookie/nonce;
normal cleanup deletes that actor and invalidates the session. Evidence records
credential presence and access outcomes; gallery password values are synthetic.
Use `--spec album-settings-preserve.spec.cjs` (Compatible Pro) for Beta album
`mergeItems` REST PATCH, reopen, members identity, and public shortcode smoke.
Use `--spec album-typed-settings.spec.cjs` (Compatible Pro) for Beta album
`gutter=1` and `lazyLoad` REST PATCH, reopen, and anonymous visitor config/lazy markup.
Use `--spec album-password-preserve.spec.cjs` (Compatible Pro) for a password-
protected Beta album whose title/status REST updates keep `post_password` and
the anonymous visitor gate.
Use `--spec album-migrate-existing.spec.cjs` (Compatible Pro) for classic sparse
open/migrate legacy defaults, Try the beta draft copy, Convert identity/members,
and protected Convert preserving the anonymous password gate.
Use `--spec album-layout-responsive.spec.cjs` (Compatible Pro) for distinct
desktop/tablet/mobile album CSS after a settings PATCH, custom width only in
custom mode, and nested-album navigation position.
Use `--spec album-image-size-crop.spec.cjs` (Compatible Pro) for custom album
image size/dimensions/crop and member cover PATCH → reopen → anonymous cover
derivative.
Use `--spec album-lightbox-controls.spec.cjs` (Compatible Pro) for core Albums
Lightbox settings PATCH → reopen → anonymous open/navigate/close/caption/thumbs,
Play/share/slideshow value preservation, and a member gallery with supported video.
Use `--spec album-lightbox-slideshow-sharing.spec.cjs` (Compatible Pro) for Play
toolbar, autoplay start, slideshow duration timeout, share networks/email text,
and preservation when share/slideshow are switched off.
Use `--spec album-captions-titles.spec.cjs` (Compatible Pro) for album tile title
and caption visibility, colors, and desktop/mobile font sizes.
Use `--spec album-hover-cursor.spec.cjs` (Compatible Pro) for hover effect,
colors/opacity/padding, image-count styling, custom cursor asset round-trip, and
preservation of uploadCursor when switching cursor modes.
Use `--spec album-download-settings.spec.cjs` (Compatible Pro) for Albums Download
extension controls, public download-all chrome, Lightbox download-all, and authorized
ZIP download (distinct from the Lightbox toolbar Download switch).
Use `--spec album-zoom-settings.spec.cjs` (Compatible Pro) for Albums Zoom modes,
public Lightbox `mzoom`, and elevateZoom enqueue (distinct from the Lightbox toolbar
Zoom switch).
Use `--spec album-password-settings.spec.cjs` (Compatible Pro) for Password Protect
settings PATCH enable/change/disable syncing `post_password`, omit-preserving
unrelated edits, and anonymous wrong/correct password checks.
Use `--spec album-exif-settings.spec.cjs` (Compatible Pro) for Albums EXIF
`displayExif` (default/on/off) PATCH → reopen and anonymous Lightbox caption
metadata (distinct from gallery `enable_exif` toggles).
Use `--spec album-guardian-settings.spec.cjs` (Compatible Pro) for Albums Image
Guardian registration/settings and anonymous protection/blur/URL consumers.
For release-package verification, first run Pro's `verify:plugin-zip` check and
extract the verified ZIP. Then use `--skip-build --pro-package /absolute/path/to/modula
--spec album-guardian-settings.spec.cjs`. The shared runner acquires its normal
Local lock, records the existing Pro symlink, temporarily redirects it to the
extracted package, and hashes that package's served assets. The Pro mode asserts
that the actual Albums class loaded from the package and registered its post
type, then checks public/login/admin bootstrap and the Guardian journey. Cleanup
restores the exact original symlink and activation list. An interrupted run uses
the normal `--cleanup <run-id>` command, without requiring the package argument.
Keep the extraction available until cleanup completes. This option requires
`--skip-build`: build and verify the ZIP separately, retaining its digest and
build provenance with the run evidence. It does not publish or install an update
on a customer site.
Use `--spec album-save-status.spec.cjs` (Compatible Pro) for the shared
save-status contract on a test-owned Add New album (deleted afterwards): a failed
title write shows the error, a successful settings write keeps it, and a later
successful title write recovers to Saved.
Use `--spec album-sort-order.spec.cjs` (Compatible Pro) for the album Sort &
order panel: Title Z–A reorders the Beta merge album's members canvas, the mode
and order persist after reopen, and Drag and drop opens the manual list. The
album's sort mode and member order are restored afterwards.
Use `--spec album-unified-editor-history.spec.cjs` (Compatible Pro) for settings
plus custom-grid undo/redo, history jump/clear, autosave echo retention, and
member cell reopen after a restored layout.
Use `--spec album-autosave-recovery.spec.cjs` (Compatible Pro) for Albums editor
failed settings PATCH retention, retry via a further edit, reopen + anonymous
visitor gutter, and rapid mixed settings + members updates without cross-clobber.
Use `--spec editor-shell-parity.spec.cjs` for the shared takeover shell
(`apps/editor-shell`). It captures geometry and computed styles of paired shell
regions (`editor-shell-regions.cjs` pairs them by class suffix across the
`modula-takeover__`, `modula-gallery-takeover__` and `modula-album-takeover__`
prefixes) for the owned visible Beta gallery in light and dark, set through
test-context localStorage only. It also checks the top bar's back link, title
copy, shortcode copy and status-menu keyboard model without changing status.
The Albums editor half (album shell, top bar, canvas, member picker, boot shell,
translated strings against the gallery's, and the editor choice on a bare Add
New Album) is
`album-editor-shell-parity.spec.cjs` (Compatible Pro only); both halves share
`openEditor`, `expectStatusMenuKeyboard` and `writeCapture` from
`editor-shell-parity.cjs`. Close any editor tab of your own on the shared site
during runs: its heartbeat in Lite mode logs a `map_meta_cap` notice for the
unregistered album post type. Set
`MODULA_E2E_SHELL_BASELINE=<dir>` to a directory of earlier
`<mode>-gallery-shell-<appearance>.json` captures (written to each test's
output directory) to require the gallery shell to be unchanged.
Use `--spec custom-css.spec.cjs` for the Beta editor's Custom CSS field on the
owned visible gallery: typing across an autosave whose stored value differs (a
`<` the server strips) keeps the text and caret, Tab and Shift+Tab indent and
outdent, Escape then Tab leaves the field, and the multi-line CSS (child
selector, quotes, a `\` escape) saves, reopens and paints for the anonymous
visitor unescaped. The case restores the gallery's Custom CSS.
Use `--spec album-apply-preset.spec.cjs` (Compatible Pro) for listing/REST Apply
preset overwrite of supported settings, members preserve, omitted protection staying
gated anonymously, and visitor gutter CSS from the applied preset (opaque flat keys
remain covered by the Pro CLI apply-preset seam).

Explicit editor save (ADR 0059). The editors store nothing until Save, so every
spec that edits in the gallery editor or the Albums editor saves through the
shared step in `editor-save.cjs` (`saveEditor`, `saveButton`, `saveState`,
`countSettingsWrites`) before it reloads or reads stored data.
Use `--spec editor-item-changes.spec.cjs` for item changes as unsaved changes in
the gallery editor: a removal, Image panel title/alt and a row-only caption cleared
send no write before Save, Undo reads Saved, Save stores them (Pro: bulk title
edit and bulk delete).
Use `--spec editor-first-save.spec.cjs` for a new gallery: left without a save it
stays an auto-draft; its first Save writes title and status first (a Draft is
never public), and a failed status write sends nothing else and Retries in order.
Use `--spec editor-add-replace.spec.cjs` for Media library add, upload and replace
through the read-only `item-rows` route: shown at once, not stored before Save,
Undo/Redo, then stored by Save (the uploaded file is in the Media Library at once).
Use `--spec editor-recovery-copy.spec.cjs` for the gallery editor's recovery copy:
leave with unsaved changes, reopen, Restore (shown as unsaved, nothing stored until
Save) or Discard, and the "saved elsewhere" warning.
Use `--spec album-recovery-copy.spec.cjs` (Compatible Pro) for the same recovery
copy in the Albums editor (members, Spacing, title; Restore sends no write).
Unavailable WordPress, login failures, build errors, and failed assertions exit
nonzero. There is no mocked-success fallback.

## Fixtures and authentication

Each run gets a random `modula-e2e-…` identifier. It creates a temporary
administrator, fifteen deterministic JPEG attachments, a tiny local video, twenty-one
galleries (including one private gallery), twenty-one albums (classic Slider, Beta merge, Beta typed settings, Beta password-protected, classic sparse Try, classic Convert, classic password-protected Convert, Beta layout parent and two nested children, Beta image-size parent and nested child, Beta lightbox with image and video members, Beta captions tile title/caption, Beta hover effect/cursor, Beta Download extension, Beta Zoom extension, Beta Password Protect settings, Beta EXIF displayExif, Beta Image Guardian, Beta custom-grid with gallery members), and shortcode pages. Six landscape attachments keep
their WordPress-generated derivatives; one deliberately lacks them; one has a real
WordPress image edit, separate thumbnail-only crop, retained original, and stale
pre-edit derivative. Post/user meta
marks ownership; originals and derivatives live in a run-specific uploads folder.
Cleanup deletes only that run's content. No existing credentials are needed or
changed, and no database reset or site replacement is performed.
Visible fixture titles are stable across runs; unique slugs retain the random
identifier. This also stabilizes the theme's automatic page-navigation text for
matched performance measurements.

The login uses the real WordPress login form before tracing starts. Session state
is stored only in the gitignored run directory and removed at exit. Visitor
contexts explicitly use empty storage state and verify they are anonymous.

`catalog.json` is the shared fixture catalog for later audit tickets:

| Entry                                                             | Purpose                                                    |
| ----------------------------------------------------------------- | ---------------------------------------------------------- |
| `galleries.visible` / `pages.visible`                             | Beta masonry editor-to-visitor journey                     |
| `galleries.freeform` / `pages.freeform`                           | Custom Grid/Freeform target, seeded like `visible`         |
| `galleries.farOffscreen`                                          | Gallery below a 6,000px spacer                             |
| `galleries.hiddenTab`                                             | Gallery inside an initially hidden tab panel               |
| `galleries.hiddenSlider`                                          | Slider inside a separate initially hidden panel            |
| `galleries.automatic` / `pages.automatic`                         | Justified layout and compatible automatic-grid payload     |
| `pages.catalog`                                                   | All four visibility cases, with reveal buttons             |
| `galleries.classic` / `pages.classic`                             | Classic editor and visitor smoke                           |
| `pages.mixed`                                                     | Same-page classic and Beta layout-paint check              |
| `galleries.responsive`                                            | SpeedUp, compression and lazy-loading saves                |
| `galleries.responsiveCrop`                                        | Crop composition, DPR, Parallax, Slider and BnB            |
| `galleries.mobileCrop`                                            | Custom 600px crop, native encoding and CDN redirects       |
| `galleries.layoutStability`                                       | Six portraits, stable order, Parallax first-paint geometry |
| `pages.layoutStability{,Hidden,Offscreen}`                        | Visible hero, hidden tab and offscreen Parallax            |
| `galleries.editedResponsive`                                      | Current edited image and original download                 |
| `galleries.lightboxCatalog`                                       | Paginated gallery with off-page item deeplinks             |
| `albums.betaMerge` / `pages.albumBetaMerge`                       | Beta album mergeItems PATCH preserve journey               |
| `albums.betaTyped` / `pages.albumBetaTyped`                       | Beta album gutter/lazyLoad typed round-trip                |
| `albums.betaProtected` / `pages.albumBetaProtected`               | Password-protected Beta album title/status preserve        |
| `albums.classicSparse` / `pages.albumClassicSparse`               | Classic sparse open/migrate + Try the beta                 |
| `albums.classicConvert` / `pages.albumClassicConvert`             | Classic in-place Convert to beta                           |
| `albums.classicProtected` / `pages.albumClassicProtected`         | Classic protected Convert preserves gate                   |
| `albums.betaLayout` / `pages.albumBetaLayout`                     | Beta layout parent: responsive CSS and custom width        |
| `albums.betaImageSize` / `pages.albumBetaImageSize`               | Beta album image size/crop and member covers               |
| `albums.betaLightbox` / `pages.albumBetaLightbox`                 | Beta album core Lightbox + Play/share/slideshow journeys   |
| `albums.betaCaptions` / `pages.albumBetaCaptions`                 | Beta album tile title/caption colors, sizes, hide          |
| `albums.betaHover` / `pages.albumBetaHover`                       | Beta album hover effect and custom cursor                  |
| `albums.betaDownload` / `pages.albumBetaDownload`                 | Beta album Download extension chrome and ZIP               |
| `albums.betaZoom` / `pages.albumBetaZoom`                         | Beta album Zoom extension Lightbox mzoom                   |
| `albums.betaPasswordSettings` / `pages.albumBetaPasswordSettings` | Beta album Password Protect enable/change/disable          |
| `albums.betaExif` / `pages.albumBetaExif`                         | Beta album EXIF displayExif on/off/default captions        |
| `albums.betaGuardian` / `pages.albumBetaGuardian`                 | Beta album Image Guardian right-click / blur / URL         |
| `albums.betaCustomGridMembers`                                         | Beta custom-grid album with two gallery members (history, autosave) |
| `albums.betaSlider` / `pages.albumBetaSlider`                     | Beta album Slider editor save ↔ visitor                   |
| `pages.albumBetaLayoutChild`                                      | Nested child: album navigation position                    |
| `album_id` / `pages.albumSlider`                                  | Classic Slider album visitor smoke                         |

The mixed page reuses `hiddenTab` as a visible Beta gallery with unchanged seeded
settings, so its geometry does not depend on a preceding save test. The authoring
journey deliberately keeps the same `visible` gallery across Lite and Pro and
checks the previous mode's saved values before making another edit.

Specs must not leave shared catalog galleries changed. The catalog is seeded once
per run, Lite and Compatible Pro reuse it, and `restore` resets only options and
plugin activation, never gallery meta, so a leaked setting or row reaches every
later spec. A scenario that rewrites a gallery's layout, settings or rows uses a
dedicated seeded entry (`abilitySettings`, `freeform`) or a gallery it creates and
removes. A small toggle on a shared gallery saves the original first and restores
it in `finally`, so a failed assertion cannot leak it. The `visible` journey's
deliberate Lite-to-Pro continuation is the documented exception.

The fixed originals are 1600×1200. Additional named derivatives are 320×240,
640×480 and 1280×960. A 300×300 top-left crop guards against replacing
the selected centered thumbnail with a differently cropped DPR candidate. The
catalog records all actual metadata and grouped settings. Seed operations use WordPress attachment metadata generation and
gallery save hooks. The tested edits use the supported editor controls and real
WordPress saves, followed by reopening and public shortcode rendering.

The layout-stability portraits are 1200×1500/1650/1800, so delayed image
mounting cannot hide behind uniform landscape geometry. Its visible stage uses
the live hero's 60px horizontal inset, four/two/one responsive columns and 10px
gaps. Test-owned page CSS removes the theme header for attribution; the theme
footer and all its resource timing remain observable. Production settings,
fonts and header are never changed by this fixture.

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

The mobile crop journey uses a separate textured attachment with a visible crop
marker, native WordPress reference files, and pre-existing quality-100 crop files.
It compares the actual decoded candidate and transferred bytes with the same-size
native reference, not a fixed global byte budget. Image Guardian is off on this
fixture, matching the affected live hover galleries. The normal responsive and
protection journeys retain their original configurations. Redirect scenarios
serve an empty 307 followed by the real origin image; redirects and complete image
transfers are counted separately. These controlled responses do not establish
real CDN availability or compression. Initial HTML, reopened preview, bootstrap,
candidate pixels, requests and response sizes are saved with the test results.

## Divi legacy capture

`divi-legacy-capture.spec.cjs` captures what Divi 5 stores for a Divi 4 Modula
page: (b) after a Visual Builder save in compatibility mode, (c) after Divi's
Migrator. It runs only when selected
(`--skip-build --spec divi-legacy-capture.spec.cjs`); a full run skips it. It
needs the Divi theme active and a Modula build without the native Divi 5
module.

- Pages: two run-owned pages built from `fixtures/divi-legacy/divi4-page.json`,
  showing the catalog's classic gallery.
- (c) calls Divi's Migrator endpoint for one of those pages only. The Migrator
  page is not used: it converts every Divi 4 post on the site, fetches remote
  roadmap data and writes site transients.
- Results go to `<run>/<mode>/divi-legacy/`. Copying them into
  `fixtures/divi-legacy/` is a manual step; its `README.md` records how the
  committed fixtures were made.
- Divi writes `wp-content/et-cache/<page id>/` for every page it renders, plus
  `et-cache/<locale>/` for the run user's `en_US` locale. Cleanup does not
  remove these files.

## Divi 5 native module

`divi-native-module.spec.cjs` checks the native Divi module (ADR 0060) on a
site whose active theme is Divi 5. On any other site it skips, and the skip
reason names the theme it found. It runs in full runs and in both passes.

- Pages: one run-owned page per legacy state, each showing the catalog's
  classic gallery:
  - (a) `fixtures/divi-legacy/divi4-page.json`, Divi 4 content;
  - (b) `compat-saved.json` and (c) `migrated.json`, the wrapped form Divi 5
    stored before the native module existed.
- For each page, the visitor gallery layout is read before the page is opened
  in Divi 5 and again after the Visual Builder save. Both reads must match: tile
  boxes relative to the gallery root, and the gallery width and height, within
  2 px or 1% (`divi-layout.cjs`).
- In the Visual Builder the module's settings show no compatibility notice, the
  gallery picker shows the converted gallery by its title and ID, and their
  Advanced tab offers Attributes (CSS ID and classes), CSS (custom CSS),
  Conditions and Visibility. The saved page stores one `modula/divi-gallery`
  block with the same gallery and the fixture's admin label
  (`module.meta.adminLabel`), and no wrapper or Divi 4 shortcode. The block also
  keeps the fixture's advanced fields (ticket 13): CSS ID and class (as
  `module.decoration.attributes` entries), main-element custom CSS, hidden on
  phone, and a "logged out" display condition.
- Visitors see those fields: before and after conversion the gallery is hidden at
  phone width (375 px). After conversion the anonymous visitor's module has the
  ID, class and outline, and the logged-in editor's page leaves the gallery out.
- The module picker lists "Modula Gallery" once.
- Fixture actions (`divi-legacy-capture.php`): `divi-legacy-environment` reports
  the active theme and Divi version. `divi-legacy-page` creates one owned page
  from `MODULA_E2E_DIVI_PAGE`, titled `MODULA_E2E_DIVI_TITLE`.
- The `et-cache` note above applies here too.

## Divi 5 Builder preview

`divi-builder-preview.spec.cjs` checks the Builder preview of the native Divi
module on a Divi 5 site; elsewhere it skips like the native module spec.

- Galleries: the spec's own, made in `beforeAll` by `divi-legacy-galleries`. Each
  copies a catalog gallery's images and settings and sets its type, so edits
  other specs make to the catalog do not change what is compared.
  - Lite and Pro passes: classic Creative (Tiles), Custom grid, Masonry with
    columns and Masonry justified; Beta Masonry, Justified, Tiles, Custom grid
    and Uniform grid.
  - Pro pass only: classic and Beta Slider, classic BnB, Beta Bento and Beta
    Showcase.
- Pages: one run-owned page per test, holding one native `modula/divi-gallery`
  module per gallery in the Divi 5 layout of `migrated.json`
  (`nativePageFromFixture` in `divi-legacy-fixtures.cjs`).
- Layout parity, per gallery type. The Visual Builder opens in a 1600 px
  window; Divi's panels leave a narrower canvas (1272 px on 5.20.1). The layout
  is read there, then again after a click on the page bar's phone view, which
  narrows the canvas under Divi's 768 px phone breakpoint once the gallery has
  laid out. The anonymous visitor gets a viewport as wide as the canvas in each
  view, and the gallery must lay out the same: same root width and height, same
  tiles within 2 px or 1%. A Beta gallery is read once its renderer has mounted
  (`.modula-gallery-initialized`). Beta Tiles and Beta Custom grid in phone view
  are the exception: they split tiles by width, and Divi's phone canvas gives the
  gallery 1 px less than the visitor (386 vs 387 px on 5.20.1), which can reorder
  and resize them; they must keep the same width and number of tiles
  (`expectSameWidthAndTileCount`), and keep full parity at desktop width.
- Every layout read first makes lazy images load (native `loading="lazy"` and
  lazysizes), then waits until every image shown has loaded. Gallery motion is
  off on both sides: the suite's contexts prefer reduced motion, and
  `withoutGalleryMotion` turns gallery transitions and animations off in every
  document, the builder's app frame included.
- Visitor chrome, for a Beta gallery whose tiles open the lightbox and a classic
  gallery whose tiles link to `#modula-e2e-link` ("Go to URL"), both with filters
  and pagination: the builder shows the same filter bar and pagination as the
  visitor (Beta filter bar and pagination in both passes; the classic ones need
  Pro) and no visitor edit gallery link. A click on a tile selects the
  module (Divi opens its "Modula Gallery" settings), opens no lightbox and
  leaves the frame's URL unchanged; the same click opens the lightbox or follows
  the link for the visitor.
- A page with a classic and a Beta gallery shows both, each laid out like the
  visitor gallery.
- Evidence: `builder-preview-<type>.png`, `builder-preview-<type>-phone.png`,
  `visitor-<type>.png` and `visitor-<type>-phone.png`; the chrome screenshots
  before and after the click; `builder-preview-classic-and-Beta.png`.
- `divi-builder.cjs` opens a page in the Visual Builder for the Divi 5 specs,
  opens the module's settings and switches to phone view.
- Fixture action `divi-legacy-galleries` (`divi-legacy-capture.php`): owned
  galleries from `MODULA_E2E_DIVI_GALLERIES`, a JSON list of
  `{title, source, beta, settings, item_link?, status?}`. The source must be a
  gallery the run owns; `item_link`, when given, becomes every item's link.
  `status` is `publish` (the default), `draft` or `trash`; a trashed gallery is
  saved published, then trashed with `wp_trash_post`. Every entry is checked
  before any gallery is made.

## Divi 5 gallery picker

`divi-gallery-picker.spec.cjs` checks the Divi module's gallery picker and
settings panel on a Divi 5 site; elsewhere it skips like the native module spec.

- Galleries, made in `beforeAll` by `divi-legacy-galleries` and titled
  `divi gallery picker <mode> <key>`: two published (one classic, one Beta), one
  draft and one trashed.
- A module with no gallery shows "Select a gallery" in the builder. The picker
  in its settings, searched by the shared title, lists both published galleries
  as `<title> (#<ID>)`, the draft with "(Draft)" after it, and not the trashed
  one. Choosing the classic gallery shows it in the Builder preview; searching
  the Beta gallery's ID and choosing it replaces it.
- A module showing the draft gallery renders it in the Builder preview; the
  anonymous visitor's module says "This gallery is not published." instead.
- The module's Design tab offers Spacing and none of Background, Border, Box
  Shadow, Filters, Transform, Animation or Text.
- The draft label checks that the picker's request follows the author's language
  (the run's user is `en_US`; the site may not be).
- Evidence: `builder-placeholder.png`, `picker-list.png`,
  `builder-first-gallery.png`, `builder-second-gallery.png`,
  `builder-draft-gallery.png`, `visitor-draft-gallery.png` and
  `builder-design-tab.png`.

## Divi 4 Builder preview

`divi-four-builder-preview.spec.cjs` checks the Divi module's Builder preview in
the Divi 4 Visual Builder, through the Divi Builder plugin 4.x on Twenty
Twenty-Five. It runs in full runs and in both passes, and skips when the site
has no Divi Builder plugin 4.x (the skip reason names the version found).

- Site: `beforeAll` switches to Twenty Twenty-Five (not `WP_DEFAULT_THEME`: on
  WordPress betas it names a theme that logs notices on every request) and
  activates `divi-builder/divi-builder.php`; `afterAll` puts back the theme and
  the plugin's activation as the run began. Both write the `template`,
  `stylesheet` and `active_plugins` options only: `switch_theme()` would remap
  widgets and run the themes' switch hooks, and the plugin is never loaded in
  the WP-CLI process that switches. The run lock keeps the original theme, so
  the runner's `restore` and `cleanup` put it back if the spec stops early.
- Galleries: a classic and a Beta Masonry with columns, and in the Pro pass a
  classic Slider (Pro loads it on `modula_divi_builder_sripts_after_modula` and
  starts it on `modula_builder_preview_init`); copies made by
  `divi-legacy-galleries`.
- Pages: one run-owned page per gallery from
  `fixtures/divi-legacy/divi4-page.json`. The visitor seeing the gallery shows
  that Divi still renders the page's `modula_gallery` shortcode.
- Layout parity at desktop for the classic and Beta galleries: the builder's
  app frame (`iframe#et-fb-app-frame`) in a 1600 px window against an anonymous
  visitor as wide as that frame, as in the Divi 5 spec, and no visitor edit
  gallery link in the module.
- The classic Slider is only checked to start (its track gets `.f-carousel`):
  in the builder the carousel measures its height before the lazy images load.
  The maintainer accepted that.
- Evidence: `divi4-builder-preview-<classic|Beta|classic-Slider>.png` and
  `divi4-visitor-<classic|Beta>.png`.
- Fixture actions (`divi-legacy-capture.php`): `divi-legacy-builder-plugin-activate`
  (refuses when Twenty Twenty-Five is not installed) and
  `divi-legacy-builder-plugin-restore`. `divi-legacy-page` needs a Divi builder
  active, the Divi theme or this plugin.

## Divi 5 visitor assets

`divi-visitor-assets.spec.cjs` checks what a visitor's Divi page loads on a
Divi 5 site; elsewhere it skips like the native module spec.

- Galleries: the catalog's `visible` (Beta) and `classic`.
- Pages: run-owned, made by `divi-legacy-page` in the two forms a page stores
  the Divi module in: native (`nativePageFromFixture` from `migrated.json`) and
  unconverted Divi 4 (`pageFromFixture` from `divi4-page.json`). A third,
  native page with an empty column (`nativePageFromFixture` with no gallery)
  holds no Modula content.
- A Beta gallery in either form has its stylesheet tags in the same place as on
  the catalog's `[modula]` page (`pages.visible`): in the head, read from the
  served HTML. The bootstrap preload is compared too; it is currently missing
  on every page (ticket 11 of the Divi 5 module spec).
- A classic gallery in either form keeps its per-gallery CSS
  (`style#modula-gallery-styles` names `#jtg-<ID>`).
- The page without Modula content has no gallery asset tags. The Divi
  extension's own `modula-divi-styles` and frontend bundle load on every page
  and are not checked.
- Evidence: per Beta page, the tag places, first contentful paint and the
  stylesheet request times as JSON attachments; screenshots
  `divi-beta-<native|divi4>.png`, `divi-classic-<native|divi4>.png`,
  `shortcode-beta-for-<native|divi4>.png` and `divi-no-modula.png`.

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
- Response evidence collection has a 15-second deadline across completion,
  sizes and body hashing. Incomplete document/media metadata is recorded as a
  `captureError`; an unverifiable plugin script/style still fails the test.
  Late completion cannot clear that failure. Run
  `--spec evidence-lifecycle.spec.cjs` for the controlled unfinished-document
  regression; its temporary local server closes all connections during cleanup.
- `catalog.json`: fixture IDs, URLs, settings, and image metadata. These URLs are
  intentionally removed at cleanup; rerun to recreate equivalent fixtures.
- `lite/` and `pro/`: Playwright JSON reports, screenshots, traces, network and
  console attachments, and each mode's activation/restoration records.
- `cleanup.json`: final cleanup and activation restoration result.
- `timings.json`: wall-clock seconds for every WP-CLI action, pre-check helper,
  build and Playwright command, with its mode. It is rewritten after each step,
  so an interrupted run keeps what it measured. A helper's entry includes the
  WP-CLI actions it calls, which are also listed on their own.
- Build logs: compiler output from both repositories.

A full run writes about 285 MB, so each run prunes old run folders once it owns
the site lock. It keeps the newest 20 runs, plus any run whose folder changed in
the last 3 days. Set `MODULA_E2E_KEEP_RUNS` and `MODULA_E2E_KEEP_DAYS` (whole
numbers) to keep more, for example `MODULA_E2E_KEEP_RUNS=50 npm run
test:wordpress-browser`. An invalid value stops the run before it touches the
site. Pruning deletes only `modula-e2e-<16 hex>` directories directly under
`.scratch/wordpress-e2e/`, never the current run or other files there. While a
failed run still holds the lock, no run starts, so nothing is pruned until it is
recovered. `--cleanup` never prunes. A deletion error is logged and the run
continues. Copy evidence you need to keep elsewhere, for example into the
ticket's folder.

Traces are retained for failed tests by default. Set `MODULA_E2E_TRACE=on` when
a focused run needs a passing trace as evidence, for example to inspect a
performance filmstrip. JSON reports and the tests' explicit evidence attachments
are still saved for passing tests.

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
download. The actual browser-saved file must match the original fixture image.
Direct access without Referer, unsigned downloads, and navigation without the
download marker remain denied. The modern lightbox marks signed Guardian
downloads, and Guardian accepts Chrome's explicit `empty` Fetch destination.

## Integrated acceptance and lab measurements

`--spec integrated.spec.cjs` adds authorized/anonymous private-gallery access,
ordinary browser-saved downloads and saved/reopened video lightbox playback with
reduced motion. The full suite combines this with every per-ticket authoring and
visitor journey above. All temporary comments, files and settings belong to the
run's fixtures.

For an idle-machine lab run, point `MODULA_LIGHTHOUSE_CLI` at an installed
`lighthouse/cli/index.js` from **13.5.0**, then run:

```sh
npm run test:wordpress-browser -- --performance
```

The normal build/fixture/cleanup lifecycle still applies. Use `--skip-build` only
with already verified build artifacts. The optional `MODULA_PERFORMANCE_BUILD`
label records the source condition; environment and asset hashes identify what
was actually served. `--performance` measures the build in place and does not
check out historical revisions. Keep both build directories and the site idle;
never overlap benchmarks with compilation, tests or other audits.

Each Lite/Pro mode gets three sequential mobile and three desktop Lighthouse
navigations on `pages.catalog`. JSON/HTML reports, trace/devtools logs, exact
browser/throttling/cache settings and raw metrics are retained. Errors, warnings
and fixture recorder activity fail the run. Each condition needs its own run;
compare medians and ranges, including regressions. Do not substitute the old
public homepage for a matched fixture baseline.

Separate unthrottled traces record navigation, 15-second idle, tab activation,
scroll, first lightbox and resource reuse at 1440/DPR1 and 390/DPR2. Document
HTML, inline JSON and detector gzip bytes are retained; transfer and decoded
bytes have distinct fields. These local results are not field Web Vitals or INP
and do not authorize a release. Detailed ticket evidence lives in the local
`.scratch/frontend-performance-audit-2026-09-25/` tracker.

## Native abilities and the official MCP adapter

Use `--spec abilities-discovery.spec.cjs` for the three optional Modula read
abilities. The separately installed official `mcp-adapter` plugin must be active
on the designated Local dev site. The runner creates test-owned Beta targets
and uses the existing lock, temporary actor, Lite/Compatible Pro modes, production
asset identity, evidence and cleanup. It exercises native registration/execution,
input bounds, discovery/item pagination, current object and attachment capability
denial, private/subscriber and anonymous denial, classic refusal, closed secret
projections, missing-settings/no-repair reads and stored-only feature inspection.
The browser initializes a real authenticated official MCP HTTP session, discovers
abilities and schemas, executes the same reads and terminates its own session.
The runner also invokes native discovery in a fresh process with the MCP plugin
skipped; `abilities-native-without-mcp.json` records that the adapter is not loaded.
No passwords or credentials are written to these result JSON files.

Discovery's database-write observer retains only SQL operation verbs while the
public ability executes. It avoids attributing unrelated background cron writes
to discovery. Gallery state snapshots independently check unchanged persisted
metadata and publication. No license refresh, remote provider or media ingest is
substituted by a successful result.

A separate **component-only** compatibility probe can load official WordPress
6.9 source without an installation, database or shared-site changes:

```sh
node apps/frontend-gallery/e2e/abilities-compatibility.cjs \
  --php /absolute/path/to/php \
  --core /absolute/path/to/wordpress-6.9
```

It validates actual core registration/schema/input rejection and a fresh v2
bootstrap with the API absent. It skips the database migration callback and
supplies translation/charset context. Its output includes source/plugin hashes
and exact limits; it does not prove a full installed 6.9 site, authenticated
actors, successful data reads or full plugin operation without the API. Keep
these limits distinct from the real current-core native/MCP journey above.

Add `--plugin /absolute/path/to/extracted/modula-best-grid-gallery` to load the
same probes from an actual Lite release ZIP. The JSON records the selected
directory and hashes selected plugin source files; an invalid package path fails
instead of falling back to the checkout. This remains a component probe, not an
installed packaged-Lite site. For installed Pro package coverage, use the shared
runner's `--pro-package` option with focused native/MCP scenarios. Record both ZIP
hashes and compare packaged PHP files with the site checkout before combining
those results; package component and installed integration evidence have
different limits.

The package bootstrap assertion uses the existing request-scoped `baseline`
policy fixture to enable Albums under its included plan. This verifies actual
packaged initialization even when the site's saved extensions are disabled;
it does not change those saved options or the policies of subsequent scenarios.
Every policy profile keeps `modula_pro_current_plan` and
`modula_pro_active_extensions` read-only for its request: Pro reconciles saved
enablement against the current plan on each load, so a simulated `starter`
profile would otherwise persist its reduced list over the site's extensions and
change every ability revision that hashes them.

### Creation, publication and durable recovery

Use `--spec abilities-creation.spec.cjs` for native/MCP Beta creation from existing
attachments, strict validation, explicit publication, replay and changed-input
conflicts, current permission checks, editor reopen and anonymous shortcode/draft
access. Compatible Pro also exercises an actual configured Standalone URL. The
runner temporarily enables the already entitled/enabled local gallery Standalone
rewrite, preserving and restoring the original option and rewrite rules.

The same owned actor, site lock, Lite/Pro modes, built asset hashes, evidence and
cleanup are reused. A fresh process skips MCP and invokes native creation/recovery.
An abrupt PHP exit after a real insert retains admission; time advancement is
confined to the system-clock seam for interrupted/30-day expiration assertions.
Only the owned result is removed to exercise expiration after retention cleanup.
A different actor is tested on the installed site; site-key isolation is a
component assertion at the database boundary, not a second installed multisite.

The browser sends simultaneous authenticated HTTP requests and discards an actual
completed creation response at the client boundary. A temporary, run-owned MU
fixture keeps the concurrent claim active and corrupts one exact MCP request's
confirmation after a real save, exercising core output validation and recovery.
It never substitutes a successful save. Cleanup verifies/removes that exact file,
owned requests/outcomes, galleries (including partial inserts without fixture
metadata), users, pages and uploads, and restores activation/site settings.

The installed MCP 0.4.1 wrapper's missing `data.type` schema generates known core
warnings. The temporary fixture counts only those exact warnings for the owned
actor and expected anonymous MCP permission-denial logs in cleanup evidence;
validation uses the installed schema unchanged. Unexpected warnings/errors still
reach `debug.log`. `debug-log.json` records log size before/after, new bytes and
warning/fatal/notice/deprecation counts. New PHP diagnostics fail the run after
owned cleanup and activation restoration; ordinary log messages are recorded
without failing. No test clears the user's log or changes debug configuration.

### Metadata/settings patches and revision conflicts

Use `--spec abilities-settings.spec.cjs` for `modula/update-gallery`: selected
native/MCP settings and publication, strict whole-target validation, Lite/Pro
and disabled-extension gates, Hover Builder free/premium/forged nested gates,
sparse/grouped/flat preservation, password and
shared-item preservation, current object/publication permissions, request replay
and actor isolation, editor save/reopen (including a free Hover Builder preset)
and anonymous appearance/draft access.
These mutations use the dedicated `abilitySettings` gallery and page. The shared
`visible` gallery remains available to the editor and visitor suites, including
the intentional Lite-to-Pro editor continuation. A trailing regression checks
its saved appearance and anonymous rendering after the publication tests.
A fresh native process skips the MCP adapter. A real post-effect output-schema
failure remains recoverable and cannot re-execute the write.

Two simultaneous HTTP patches using one revision produce one success and one
conflict. The owned MU fixture pauses a settings SQL write **after** the ability
checks the revision, while its transaction holds the relevant rows. An ordinary
editor REST PATCH enters concurrently and survives as the later save. No successful
save is substituted. A metadata filter changes the requested title to exercise
local rollback and unconfirmed recovery. Extension disablement is supplied at
the stored-option read seam in the native fixture; it does not reconfigure the
user's installed extension list. Bound mutations remain in their later family.
Native checks additionally change an owned attachment's folder membership,
folder name and provider mapping through the existing repositories. Old revisions
are rejected without invoking a remote provider. Storage-map options are restored;
owned folders are tracked by their fresh test actor and removed during shared
cleanup, including interrupted setup. These checks do not prove remote transfers.
The runner's lock, asset hashes, activation restoration, request cleanup,
exact MU-file removal and debug evidence apply to this scenario.

### Image composition patches

Use `--spec abilities-composition.spec.cjs` for `modula/update-gallery-images`.
It reuses the shared lock, owned actors/content, native and authenticated MCP
clients, Lite/Pro modes, served asset checks and cleanup. Native checks cover
ordered add/update/remove/move, whole-target rejection, embedded preservation,
shared attachment text/bytes, stale gallery/media revisions, current permissions,
bound/classic refusal, no implicit settings repair and replay after later changes. A fresh process skips MCP.
The browser reopens the editor, checks custom-grid geometry anonymously and media
text shared by a second gallery, the rendered custom-URL target, executes MCP patches from a partial read,
recovers post-save output-schema failure and exercises simultaneous patches and
an ordinary editor composition save. The existing exact-request MU fixture only
corrupts confirmation after a real write; successful persistence remains real.

### Content blocks and shortcode items

Use `--spec abilities-embedded.spec.cjs` for `modula/update-gallery-items` in Lite
and Compatible Pro. It reuses the shared runner/lock, owned fixtures, native and
authenticated official MCP clients, asset identities, cleanup and debug-log
evidence. Native checks run with and without MCP and cover stable authored
identities, mixed image/content/shortcode order, kind-specific sanitization,
whole-target rejection, permissions, replay/conflicts, shared attachment text and
bytes, background references and administrative reads that never render shortcodes.
The browser saves/reopens the real editor, checks anonymous custom-grid content,
order and presentation, authors via MCP from a partial read, recovers a real
post-save output failure and races native requests with an ordinary editor save.
The existing exact-request MU fixture pauses the real write/corrupts confirmation;
it never substitutes successful persistence. Content items have no dedicated Pro
extension gate; their current Lite availability is intentional.

### Gallery lifecycle and recoverable batches

`--skip-build --abilities-native-only --spec abilities-batch.spec.cjs` also runs
`abilities-batch-commercial.cjs` using the existing authenticated MCP session
helper and owned Local fixtures. Native calls without the adapter and HTTP calls
exercise two commercially refused targets, nested Hover Builder restrictions,
and a mixed batch with a permitted free update and a validation refusal. Exactly
one aggregate recommendation addresses an actual commercial blocker; children
retain blockers without promotions. Included-but-disabled settings and purely
technical/unauthorized batches offer no purchase advice. Post/meta, public reads
and shared source-byte snapshots confirm refused targets remain unchanged.
Historical batches preserve original content or absence across policy and actual
Pro activation changes, while changed payloads, per-target access revocation and
native expiry keep their existing failure behavior. Existing interruption and
uncertainty cases run in the same selection. `abilities-batch-commercial.json`
retains each edition's eight multi-target outcomes. No frontend build or browser
is needed when validating this outcome-only scope; the runner owns activation,
fixtures, diagnostics and cleanup.


Use `--spec abilities-lifecycle.spec.cjs` for revision-protected duplicate,
trash, explicit draft/publish restore and permanent deletion. Native checks run
with and without MCP in Lite/Compatible Pro. The browser uses the official MCP
adapter, reopens the copied gallery and checks anonymous gallery/album output,
soft-hide/restore/prune, shared bytes and recovery after deletion. Classic album
dependencies are refused; unrelated classic albums are not initialized.

Use `--spec abilities-batch.spec.cjs` for 1–25-target updates with distinct success,
rejection and conflict results. Before normal native checks, the runner exits a
separate PHP worker immediately after its first committed target. The next phase
recovers progress, changes that completed gallery and resumes pending targets,
proving completed writes are not repeated. Native-only checks, deliberate retry,
permission redaction, official MCP replay, editor reopen and anonymous output
reuse the same owned fixtures and site lock. Interrupted input/progress and
outcomes are retained under the mode directory. Every admitted parent/child
request has an individual test ownership marker, removed with its recovery
result by the ordinary cleanup path, including after interruption.

### Album and gallery preset abilities

Use `--spec abilities-albums.spec.cjs` for native/MCP album discovery, creation,
metadata/settings patches, revision conflicts, recovery and permission redaction.
The native checks execute in Lite and Pro, with and without the official adapter.
The browser reopens the Albums editor, preserves members and existing password
protection, verifies anonymous output, races revisions and exercises a real saved
mutation whose confirmation fails output validation. Pair with the existing album
settings/password suites for the shared writer's ordinary REST behavior.

Use `--spec abilities-presets.spec.cjs` for gallery preset CRUD, source/target
revisions, single/batch Apply preset and recovery after permanent deletion.
Native interruption at the committed-target boundary demonstrates pending progress,
preserves a later edit to a completed target and rejects a changed source on resume.
The MCP journey creates/updates a preset, applies a mixed-result batch, reopens the
gallery and checks anonymous membership, then deletes and recovers the preset.
Unavailable source fields, Lite feature explanations and current permission checks use the same
owned actor/site lifecycle. Cleanup includes gallery presets and album/preset posts
created by the temporary actor, as well as the common request/result ownership keys.

The album mutation journey uses its own `abilityAlbum` fixture and page, preserving
the separate merge-settings fixture. Member-span assertions explicitly use
custom-grid; uniform grid computes widths from its columns instead of member spans.
The autosave recovery journey likewise owns `autosaveLayout` and `autosaveMembers`;
its settings and drag edits must not change the layout or history fixtures. It
compares the shared settings/member documents before and after its mutations.

The `abilities-albums.spec.cjs` journey also covers tickets 10 and 13: native
membership and album-preset CRUD with/without the adapter, classic-reference
preservation, cycle and previous-parent authorization, replay/recovery, preset
chooser compatibility, MCP composition and concurrent stale-write rejection,
editor reopen and anonymous member order/spans. Album presets created by the
owned actor are included in cleanup even when HTTP creation loses its response.
The runner records the `debug.log` byte delta and warning/fatal counts per run.

### Album lifecycle and album preset application

`abilities-albums.spec.cjs` also covers `read-album-lifecycle`, `duplicate-album`,
`trash-album`, `restore-album`, `delete-album`, `apply-album-preset` and
`apply-album-presets` through native and authenticated official MCP calls.
Lifecycle writes use the graph revision from `read-album-lifecycle`, which works
for trashed albums too. Copies are root albums containing the same member
references and configuration; nested children keep their original parent.
Trash/restore retain references. Permanent deletion prunes references from Beta
albums and detaches Beta children to root, refusing changes to classic objects.
Member objects and media bytes are never deleted by these operations.

Preset application uses source preset and target album document revisions from
`read-album-preset` and `read-album`. Single-target input includes `request_id`,
`id`, `revision`, `preset_id` and `preset_revision`. Batch input includes the same
source identity/revision and 1–25 distinct `targets` with `id` and `revision`.
Replacement keeps member order/spans, classic references, parentage and omitted
password protection. Sorting follows the preset. Unavailable active source
configuration is refused. Each target has a retained result: resubmit the exact
batch input to resume pending work; retry rejected/conflicted targets with fresh
revisions and a new identity. Successful targets are never automatically applied
again. Recovery rechecks current resource permissions and extension availability.

The native journey interrupts a real batch at its committed-target hook, edits
that completed target through the editor REST interface and changes the source,
then proves resumption preserves the edit and refuses the changed source. It
uses a controlled exception, not process termination. Browser checks reopen the
Albums editor, verify anonymous composition/settings and lifecycle visibility,
replay deletion after the target disappears, and exercise Lite/permission denial.
The normal fixture ownership, site lock, asset hashes, cleanup and debug-log
checks apply. These checks do not authorize or prove production behavior.

### Media folders and explicit shared attachment text

`abilities-media.spec.cjs` covers tickets 15–18 through native abilities with
and without the adapter, authenticated official MCP, the existing Folders
workspace, both sharing gallery editors (including a real settings autosave),
and an anonymous page displaying both galleries. Fixtures own separate copied
attachments and gallery documents. Cleanup removes referring documents before
attachments so the real usage guard remains enabled, and removes folders owned
by the temporary actor or named with the exact random run prefix. Do not edit
the temporary MU fixture source during a run: cleanup verifies its checksum.

| Ability                         | Input beyond pagination/search                                                      | Result/effect                                                                       |
| ------------------------------- | ----------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| `modula/list-media-folders`     | Optional `search`                                                                   | Accessible folders and site organization `revision`                                 |
| `modula/create-media-folder`    | `request_id`, `revision`, `name`; optional `parent_id`, `menu_order`                | Creates one folder in the existing organizer                                        |
| `modula/update-media-folder`    | `request_id`, `revision`, `id`, `changes`                                           | Patches name, parent and/or menu order                                              |
| `modula/delete-media-folder`    | `request_id`, `revision`, `id`                                                      | Deletes the subtree and clears assignments; preserves members and bytes             |
| `modula/assign-media-folder`    | `request_id`, `revision`, attachment `id`, `object_type: "attachment"`, `folder_id` | Moves the attachment's media folder location; `folder_id: 0` makes it Uncategorized |
| `modula/list-attachments`       | Optional `folder_id`, `search`                                                      | Accessible attachment summaries; omission means all, `0` means Uncategorized        |
| `modula/read-attachment`        | `id`                                                                                | Shared text, attachment revision and visible media folder location                  |
| `modula/read-attachment-usage`  | `id`                                                                                | Permission-filtered known references and an explicit coverage statement             |
| `modula/update-attachment-text` | `request_id`, `id`, attachment `revision`, `text`                                   | Explicit sparse change to `title`, `description`, `caption`, `alt`                  |

Pagination is 1-based, defaults to 20, and permits 1–100 results. Supply
`page: 1` for a parameter-free list through the installed MCP adapter (0.4.1
otherwise passes an empty parameter object as null). Search is limited to 200
characters. Folder names are at most 191 characters; parent `0` is root. The
supported foldable object type is explicitly `attachment`. Folders are shared
site organization, with current actor/object permissions checked on every call;
basic folders are available in Lite. Storage residence also requires the host's
storage entitlement. Active folder-transfer locks are respected.

Folder mutations use a conservative site-wide organization revision, covering
folders, memberships, provider configuration/maps and transfer state. Reads
return a digest only; secrets never leave the server. InnoDB row/gap locks
protect validation and persistence against ordinary organizer writers. A stale
revision returns `conflict/stale_revision`. Renaming a storage folder changes
only its organizer label. Storage hierarchy moves and assignments that would
require offload/onload are refused with no byte operations; those use the
separate storage delivery stage. Creation under an accessible storage parent
inherits its existing residence using the library service.

Text input limits are title 200, alt 2,000, description/caption 65,536 characters.
Read responses preserve existing longer text; a sparse update does not rewrite
omitted fields. Empty strings explicitly clear fields. Description maps to
WordPress `post_content`, caption to `post_excerpt`; the gallery visitor/editor
bootstrap reads current attachment text while raw catalog rows remain intact.
A revision detects Media Library and editor writes. Replaying an old request
returns its saved outcome and never overwrites a newer edit.

Usage reads include the existing post/page content and featured-image index,
stored Modula gallery references, effective local bound-folder members and
exclusions, and known provider maps for bound remote prefixes. They do not
repair metadata, ingest objects, refresh remote objects or claim complete
coverage of themes, widgets, other plugins or external references. Protected
references are excluded from both rows and totals.

All mutations use the shared actor/site/input-bound 30-day recovery journal and
`modula/recover-request`, with current permissions rechecked before returning
results. Native regressions cover invalid trees, stale ordinary-writer edits,
revoked access, long pre-existing text, explicit clearing, known bound usage,
storage gates and transfer locks. MCP exercises duplicate admission and two
writers using the same revision. The owned MU fixture holds selected media SQL
writes for 900 ms after the revision lock, allowing ordinary organizer and
Media Library REST requests to overlap the protected interval. No live provider
operation, production deployment or external OAuth connection is exercised.

The shared debug-log evidence also counts `databaseErrors` (WordPress SQL error
entries) and fails a run on those, alongside PHP warnings/fatals/notices. A zero
PHP warning count alone does not establish a clean log. Existing log bytes are
preserved.

### Collections/favorites and guarded local attachment lifecycle

The shared `abilities-media.spec.cjs` also covers tickets 16/18. Native checks
verify Folders entitlement, real labels/site favorites, pagination, stale writes,
revoked member/recovery/delete permission, hidden gallery usage, media batches,
provider-map refusal and original/derivative deletion. Controlled WordPress
file/service and outcome-persistence failures must retain refusal/uncertainty;
these are bounded fault injections, not external provider simulations. Browser
checks invoke authenticated official MCP and reopen Collections, Favorites and
Media Library, including deletion recovery after the target disappears.

The site's default media trash remains disabled. Native-only execution sets
`MEDIA_TRASH=true` through WP-CLI `--exec` for that process only. To prove the
same enabled lifecycle through real HTTP MCP, the runner inserts a temporary
block at the start of the existing Local `wp-config.php`; only requests carrying
`X-Modula-E2E-Media-Trash` equal to the random owned run ID enable trash. Normal
requests retain their existing configuration. The fixture refuses an existing
explicit `MEDIA_TRASH` configuration rather than overwriting it. Both enabled
trash/restore and default disabled-trash refusal are tested. Shared cleanup
removes exactly the recorded block, preserving other configuration content; a
failed removal retains the recovery lock. The normal `--cleanup <run>` command
also removes it after interruption.

Cleanup additionally removes collections named with the exact run prefix and
labels/favorites on owned attachments. It never clears site-wide favorite data.
All diagnostics still use the preserved `debug.log` byte delta, including SQL
errors. API names, limits, effects and recovery are documented in
[`docs/abilities-api.md`](../../../docs/abilities-api.md).

### Optional Folders dependency (PHP and HTTP MCP only)

`node apps/frontend-gallery/e2e/run.cjs --abilities-folders-only` reuses the
site lock, seed catalog, owned administrator, temporary transport fixture,
activation restoration, request ownership and cleanup. It skips builds, browser
launch and all frontend specs. It runs native WordPress checks and authenticated
HTTP requests to the official MCP adapter in Lite and Compatible Pro, followed
by the existing native media/collections/attachment lifecycle checks.

Profiles cover absent classes, loaded but uninitialized classes, missing tables,
a missing usage index, and the normal initialized library. Absence is confined
to the owned CLI process or HTTP request: a no-op library bootstrap prevents
classes from loading; the uninitialized profile removes the two host init hooks.
Missing storage uses real SQL in an absent table namespace only for Abilities
queries; live tables are never renamed or removed. These are controlled Local
integration faults, not proof of a separately packaged distribution. Successful
folder and batch requests are retained across profiles and replayed after recovery.

`php apps/frontend-gallery/e2e/abilities-folders-probe.php` is the separate
no-database schema regression. It does not load WordPress or the Local debug log.

### Site administration and byte intake

`--skip-build --spec abilities-administration.spec.cjs` verifies tickets 37/24
through native WordPress abilities (also with the MCP plugin skipped), real
HTTP MCP, Modula Settings reopen, Media Library, a real gallery editor save/reopen
and anonymous decoded images in Lite and Compatible Pro. It covers sparse global
settings, secret exclusion, stale revisions, current capabilities, extension
state, upload/ZIP replay, invalid archives, retained attachments after gallery
conflicts, cleanup after an attachment-insertion refusal, byte preservation on an early post-insert hook failure, and a controlled metadata-generation interruption. The latter is an
in-process failure probe, not a hard process-kill or production provider test.

Native setup preserves original site options in the runner's durable recovery
state. Uploaded attachments are marked at insertion for normal owned cleanup.
Media bytes are fixture data in the private run directory, never request outcomes.
The usual debug.log delta, asset identity and activation restoration apply.

`node apps/frontend-gallery/e2e/run.cjs --abilities-native-only` executes the
complete existing native gallery/business/Abilities matrix in Lite and Compatible
Pro, with no browser, frontend specs or build. This reuses the same seed, site lock,
ownership, transport fixture and cleanup. Use it for shared PHP contract changes
alongside the relevant focused HTTP/browser scenario; it does not claim frontend
coverage. `--spec` can narrow native selection in the same way as normal runs.

### Server import and Diagnostics (PHP / HTTP MCP)

The administration selection also runs `abilities-operations.php` and
`abilities-operations.cjs` for tickets 25/38. Use
`node apps/frontend-gallery/e2e/run.cjs --abilities-native-only --spec abilities-administration.spec.cjs`
for native checks (with and without the adapter) plus authenticated HTTP MCP in
Lite and Compatible Pro. The HTTP client does not launch a browser. No frontend
build is needed. The complete `--abilities-native-only` matrix includes these
checks once, alongside the existing PHP business and ability contracts.

Coverage includes allowed/forbidden paths, symlink escape, explicit source
retention/deletion, interrupted metadata, failed deletion, retained pending files,
optional gallery composition, duplicate admission, recovery, current permissions,
bounded redacted log reads, stale clears, replay after new log entries, and the
existing authenticated Diagnostics REST actions / Media Library readback. The
owned MU fixture restricts HTTP path/log overrides to the run token and actor.
Diagnostics storage is isolated below the run's uploads directory; the original
option is saved in the shared lock and restored. Cleanup removes only this owned
subtree, never the user's Modula Debug Log or WordPress debug.log.

### Storage and shared-file replacement (tickets 19/26)

`--skip-build --spec abilities-storage.spec.cjs` runs native checks with/without
MCP, real authenticated HTTP MCP and focused Media Library / two sharing gallery
editor/visitor checks. `--abilities-native-only --spec abilities-storage.spec.cjs`
skips the browser but retains native and HTTP MCP checks. The full native matrix
includes this selection. No frontend rebuild is required for PHP-only changes.

Compatible Pro requires an existing working storage connection with object
read/write/delete and prefix listing access. The first configured connection is
used exclusively below a fresh random `modula-e2e-.../` prefix. Uploaded JPEGs
are synthetic solid-color images, never existing user media.
Remote keys are recorded in the shared recovery lock before PUT. Cleanup deletes
only those keys and removes their mappings; failure retains the lock for the
normal `--cleanup <run>` recovery command. Connections and credentials are never
changed. An unavailable provider fails the test; there is no simulated-success
fallback. Native failure injections are bounded to individual WordPress/provider
calls. Native successes use real SQL, files and remote objects.

Artifacts include `abilities-storage.json`, `abilities-storage-native-only.json`,
`abilities-storage-http.json`, usual screenshots/network/served-asset hashes,
activation restoration, cleanup and preserved `debug-log.json` deltas. Gallery
checks compare decoded replacement pixels, not only image visibility. Local's
macOS PHP-FPM DNS resolver can abort in Objective-C after fork: only HTTP requests
carrying the owned run's storage header and owned actor use the provider address
resolved by the native fixture via cURL's CURLOPT_RESOLVE. Normal cURL, signing,
TLS verification and real provider calls remain in use. This is not proof of
external ChatGPT OAuth or production.

### Folder transfers and bound galleries (tickets 20/22)

The storage selection also includes `abilities-bound-transfers.php`. Reuse
`--skip-build --spec abilities-storage.spec.cjs` for native/HTTP MCP plus the
bound editor save/reopen and anonymous visitor journey. The native-only variant
retains native and authenticated HTTP checks without launching a browser.
No frontend rebuild is needed for these PHP changes.

The test owns local 20-pixel JPEGs, an 800×600 derivative fixture, and fresh folders whose slugs begin with the
run identifier. Folder offload necessarily creates keys at that folder's root
prefix, rather than the separate storage test's `run/` prefix. Exact keys are
recorded before any PUT; cleanup accepts only `run/` or `run-` prefixes and clears
only owned actors' active/terminal jobs and expiry events. Other transfer state
is preserved. Cleanup must finish before starting another run.

Native checks compare original hashes, real provider bytes, local absence/return,
mappings and residence through offload, partial cancellation and onload. Real
provider replacements between admission and copy must fail conditional GET/PUT
while preserving intervening bytes. Bound checks cover pure source reads,
explicit remote ingest, size-sibling filtering, membership-only stale conflicts,
hide/restore/replay and shared text/layout preservation. HTTP checks create a
bound gallery, hide/restore, reconnect to a completed native job, and admit/replay
an empty folder transfer. Browser coverage opens that MCP-created gallery,
saves settings through the editor REST interface, reopens, and decodes anonymous
source images. This is Local/provider proof, not external ChatGPT OAuth.

Additional native checks reserve a colliding local destination, revoke the actor's
source read permission after admission, cancel an abandoned checkpoint through
the ability, and force a real conditional derivative PUT conflict. They verify
preserved destination bytes, zero unauthorized copies, released active state and
canonical attachment metadata after the derivative error.

The focused library transfer script additionally covers interrupted initialization,
abandoned in-flight cancellation and expired terminal results. Those are controlled
checkpoint fixtures, not a hard OS process-kill test. Normal WordPress debug.log
is preserved and measured with the existing strict delta checks.

### Library offload and guarded cloud delete (tickets 21/23)

Use `--abilities-native-only --spec abilities-cloud-jobs.spec.cjs` for the
focused native checks with/without the adapter and authenticated HTTP MCP in
Lite and Compatible Pro. Use `--skip-build --spec abilities-cloud-jobs.spec.cjs`
to add the offloaded gallery's editor reopen and anonymous remote-image journey.
No unrelated storage replacement, bound creation, frontend suite or rebuild is
selected. PHP scripts `test-cloud-delete.php`, `test-folder-library-transfer.php`
and `test-folder-transfer.php` cover the service refusal order, source conflicts
and shared queue lifecycle.

This selection uses the existing site lock, catalog, actor, transport fixture,
provider connection, remote-key recovery inventory, activation restoration and
cleanup. The temporary MU fixture restricts only the library object-provider's
query to this run's explicitly owned attachment IDs, requiring the run token and
owned actor. It leaves actual SQL writes, permissions, metadata, provider
transfers and outcomes real; existing user media never enters the offload job.
Remote keys are registered before PUT and are strictly under the run prefix.
HTTP uses the same DNS workaround as the existing storage checks.

Native coverage includes explicit scope/connection, shared admission, partial
cancellation, mapped skips, replay, terminal retention, changed sources, revoked
access, real remote bytes/local absence, private gallery usage, the ordinary
cloud-delete service, actual WordPress refusal, exact target, stale revision and
partial remote deletion after a successful original DELETE. Only the failing
size request is intercepted. Its original is really deleted, its derivative
really remains, committed WordPress removal and the retained reverse mapping index are verified, and replay does not retry it. An owned CLI process also exits after its first confirmed DELETE; a fresh process and HTTP client recover the durable counter and phase, while the remaining derivative stays remote.
HTTP races identical starts/deletes, processes only owned jobs through the
existing worker, reads Media Library and remote catalog, reconnects to deletion
recovery and verifies anonymous denial. These are Local/provider checks, not
external ChatGPT OAuth or production deployment evidence.

### Watermark and video sources (tickets 27/28)

Use `--skip-build --spec abilities-watermark-video.spec.cjs` for the focused
native checks with/without MCP, authenticated HTTP MCP, editor save/reopen and
anonymous file/player journey in Lite and Compatible Pro. The native-only option
retains native and authenticated HTTP checks. Rebuild first when changing the
shared lightbox selection code; column layouts must open the selected video
identity even when DOM order differs from catalog order. Native CLI processes
receive Local's ImageMagick coder
module directory so the existing watermark service can decode real JPEG files.

This selection owns a 3000px JPEG and its WordPress scaled image/derivatives, two
sharing galleries, a local video attachment using the existing owned sample,
an additional partial-effect fixture and exact per-gallery backup folders.
Backup cleanup requires the gallery ownership marker and run-prefixed filenames.
No user media or historical debug.log contents are modified by fixtures.

Native/HTTP checks cover separate settings-only saves, actual apply/remove/apply
and original-byte restoration, shared text/composition preservation, stale
revisions, replay/current permissions, missing backups, reapply destination
collisions, and a deliberate metadata-confirmation failure after real bytes were
written. Interrupted provider recovery is a controlled durable-checkpoint fixture,
not an operating-system process kill. Partial effects cannot auto-retry.

The existing configured YouTube account resolves the public Blender Open Movies
playlist (`PL6B3937A5D230E335`) over the real provider API. At least one source
must resolve in native checks; unavailable provider/account fails the selection.
Both native and HTTP also request `max_sources: 2`, assert a partial result with
two retained rows, and replay the identical result. No provider success is
simulated. HTTP retains and applies selected source
indexes, alongside local video add/update/move/remove and independent item/media
identities. Browser evidence saves/reopens both sharing galleries, decodes real
watermark pixels and full-file hashes, opens the local player and the imported
YouTube player. Embedded-player display is not proof that YouTube allows playback
for every visitor/region or that Vimeo was exercised. Artifacts use
`abilities-watermark-video{,-native,-http}.json`, plus the normal build hashes,
screenshots, cleanup/restoration and strict debug-log delta files.

### Instagram intake and historical AI recovery (ticket 29 / successor image-text 01)

Use `--skip-build --spec abilities-instagram-ai.spec.cjs` for focused native
abilities with/without MCP installed, authenticated HTTP MCP and two sharing galleries' editor save/reopen
and anonymous image/alt journey in Lite and Compatible Pro. The native-only option
keeps native and HTTP checks and skips browsers. No frontend rebuild or unrelated
JS/frontend matrix is needed for these PHP changes.

The selection reuses the shared site lock, owned actor, synthetic files, media
ownership hook, activation restoration, strict debug-log delta and cleanup.
Native fixtures seed historical AI success/uncertainty records and verify recovery,
30-day expiration, revoked access, native refusal of retired ability names, website
cache handling, Instagram attachment reuse/composition,
partial pages and redacted provider failures. HTTP recovers the proposal, applies
selected title/alt through the existing attachment writer and verifies replay and
stale refusal. Browser checks reopen both sharing galleries and assert decoded
public images and the selected alt text.

Owned cached reports/media are cache-path evidence, **not live provider success**.
A process-local public hostname/configuration enables only cache admission and
controlled failure probes; credentials and site settings are never changed.
Provider-backed image-text abilities are retired; the website feature retains its
Local restriction. No new live AI generation or credit-consumption proof is claimed. When an existing Instagram
account is configured, native checks inspect at most five fresh one-item provider pages, stopping at
the first supported image imported into an owned gallery, retain its actual status and artifacts, and use the shared
attachment insertion marker for cleanup. HTTP repeats the bounded live source
with replay protection, and a separate editor/anonymous journey verifies it. No account configuration changes or
shared cache clearing occurs. A provider refusal is recorded as a live verification
gap, never replaced with simulated success. Artifacts are
`abilities-instagram-ai{,-http}.json`, normal browser evidence and
`debug-log.json`. External ChatGPT OAuth remains outside this Local proof.

### Website-only image-text AI retirement and visual transport prerequisite

Use `--skip-build --spec abilities-ai-retirement.spec.cjs` for the complete focused
Lite/Compatible Pro matrix, or add `--abilities-native-only` to skip browsers.
It reuses the Instagram/AI fixtures but excludes Instagram provider work. The
shared text browser journey runs from `abilities-instagram-ai.spec.cjs` only, so
select that spec too when the journey matters. Native and authenticated MCP checks prove the retired
image-text names are absent from catalogs and cannot execute, historical outcomes
remain recoverable, and the shared attachment writer still persists/replays.
The HTTP client supplies the protocol-version header required by adapter 0.7.0.

The website browser case controls only the AI availability GET response so the
real Generate button is enabled. The real POST reaches the unchanged handler and
its Local refusal. Native REST checks the existing cached-report path using a
process-local host filter. No live AI success or paid credits are claimed.
`abilities-shared-text-browser.cjs` registers the two-gallery journey for
`abilities-instagram-ai.spec.cjs`; entry specs never import another collected
spec.

An opt-in owned-actor transport probe uses documented adapter server-config and
result filters. Inspect `<mode>/visual-transport-probe.json`: adapter 0.7.0 emits
image-only (with `_meta`) or text containing JSON, not paired text plus image.
This is historical evidence for the original paired-response blocker. Ticket 02
now uses the explicitly approved two-call contract; the probe remains a transport
regression, not a passing visual-read feature test. The probe reads no attachment files. Its temporary MU
fixture is installed/removed by the same site lock and cleanup lifecycle.

### Retired gallery CSS AI ability (former ticket 36)

Run `node apps/frontend-gallery/e2e/run.cjs --skip-build --spec abilities-css-ai.spec.cjs`
for focused Lite/Compatible Pro checks. Native execution without the MCP plugin
and authenticated official MCP both refuse the retired generation name. Discovery
omits it; retained historical success/failure/interrupted results remain recoverable
under current permissions and the existing expiry contract, without regeneration.

The website CSS UI and REST handler remain available. A bounded provider refusal
checks the handler; explicitly authored fixture CSS is applied through the normal
settings writer and verified after editor save/reopen and on the anonymous gallery.
No live provider calls are made. The former `--css-ai-live` option no longer enables
provider generation. Historical seeded results prove recovery, not live AI success.

Artifacts remain `<run>/<mode>/abilities-css-ai.json`, `abilities-css-ai-http.json`,
and shared editor/visitor evidence and diagnostics. The shared runner owns all
fixtures, request journals, activation restoration and cleanup. Current built assets
are reused for this PHP-only retirement; historical debug.log is preserved.

### Proofing administration and clients (tickets 30/31)

`--skip-build --spec abilities-proofing.spec.cjs` runs native abilities without
the adapter, authenticated official HTTP MCP, and the Pro editor/admin to
anonymous/invited visitor journey. Lite native/MCP verify unavailable-extension
refusal; the Pro-only browser journey is skipped in Lite. PHP-only changes reuse
recorded current builds. `--abilities-native-only --spec abilities-proofing.spec.cjs`
selects the same native/MCP checks without browser work.

Owned users and galleries exercise explicit email choice, existing-email role
preservation, separate association, stale state, invitation create/expire/delete,
selection preservation, current-rights recovery, and successful/failed/interrupted
notification outcomes. Native password emails pass through WordPress notification
construction and are captured at `pre_wp_mail`, never sent to an external mailbox.
This proves mail-layer behavior, not delivery. HTTP fixture accounts are marked
at registration only for the run-owned actor/header/login prefix. Shared cleanup
also removes Proofing invitations/selections belonging to owned gallery IDs.
Artifacts: `abilities-proofing.json`, `abilities-proofing-http.json`, browser
trace/screenshots, `cleanup.json`, and `debug-log.json`.

### Proofing invitation email and selection moderation (tickets 32/33)

The same `--skip-build --spec abilities-proofing.spec.cjs` scenario additionally
checks real invitations through dev's existing Mailpit sink (SMTP 10001, HTTP
10000). Native success uses the configured Local sendmail transport; HTTP races
identical request identities. Mailpit must contain exactly two native messages
(accepted and a post-acceptance exception) and one additional HTTP message, all to an owned `@example.test` recipient.
The runner deletes only messages whose sole To address has this run's prefix,
including after failed scenarios and `--cleanup` recovery, and records `proofing-mail-cleanup.json`.
No external mailbox or existing customer is contacted. This demonstrates real
local transport acceptance, not production inbox delivery. Failed and interrupted
mail probes alone use bounded `pre_wp_mail` failure substitutes.

Native checks create a selection through the real invited-client service, inspect
pagination/current rights, unlock without changing images/notes, resubmit as the
owned client and reject stale deletion, retain replay outcomes, and preserve
another client's history. HTTP exercises all new operations and the existing
admin REST view confirms the retained unlocked selection after reopening.
`proofing-moderation-http.json` retains message counts and moderation evidence.
No frontend build or unrelated JS/browser matrix is needed for these PHP changes.

### Revision-bound image inspection and shared text (image-text ticket 02)

Run `node apps/frontend-gallery/e2e/run.cjs --skip-build --spec abilities-media.spec.cjs`.
This extends the existing media suite: `abilities-image-text.php` is included by
its owned native fixture, with/without MCP and in Lite/Compatible Pro. Native
checks cover bounded decoding, source/text conflicts, private access, permission
revocation, trash/missing/corrupt/animated inputs, EXIF orientation, full-image
edges, shared sparse writes and replay. Failure cases mutate only run-owned
bytes and the runner removes them. Language fixtures use process-local option
filters, not persistent site-language changes.

The existing shared-text browser scenario first obtains context, calls the
actual direct MCP image tool using both revisions, decodes its image content,
and verifies the generic wrapper remains text JSON. It then uses the same
visual revision for the existing real write, editor reopen and two-gallery
anonymous-rendering checks. The shared MCP client supplies the 2025-06-18
protocol header required by adapter 0.7.0. Existing media/lifecycle scenarios
also protect old callers omitting the new optional visual precondition.

Inspect `visual_checks` in each mode's `abilities-media*.json`, browser results,
`debug-log.json`, cleanup and restoration artifacts. Image bytes are not copied
into diagnostic JSON. Fixtures verify transport and shared persistence; generated
prose is deterministic test data, not evidence of a connected model's vision.

### Cloud images and agent selections (image-text tickets 03/04)

Use `--skip-build --spec abilities-cloud-image.spec.cjs` for the complete affected
cloud matrix. It reuses storage setup, actor, native/HTTP MCP checks, DNS handling,
provider-object ledger and cleanup, but omits unrelated bound/transfer tests.
Compatible Pro requests a private ACL for an owned synthetic object on the existing
connection and records `private_verified` plus `anonymous_status`. A public bucket
policy may override the ACL; absent anonymous denial is an explicit private-access
verification gap, not private-provider proof. The fixture inspects signed pixels without a local original,
changes that owned source to prove stale-write refusal, and saves shared text.
Provider fault substitutions cover unknown/oversized sources, missing validators,
timeouts, denied reads, conditional conflicts and truncation. They are distinct
from real signed private reads. MCP returns real image content; Media Library,
two editor reopens and public alt markup confirm persistence. The read never alters access policy; this visitor check does not require
anonymous pixel delivery. Lite
proves mapped sources cannot use stale local copies to bypass entitlement.

`--skip-build --spec abilities-media.spec.cjs` includes
`abilities-image-selection.php`: a deterministic demonstration of the documented
assistant loop through existing native operations, with gallery/folder/library
pages, direct vs requested descendant membership, repeated references, frozen
IDs, mixed fill-only fields, a denied target, a concurrent human edit and lost
response recovery. Per-target counts must sum to the frozen selection. The
existing shared-text MCP/browser journey verifies the same writer and visual
contract. `selection_checks` records orchestration proof, not model vision proof.
No selection service, text batch operation, background queue or new runner is
introduced. No frontend build/typecheck is needed for these PHP/docs changes.

### Older and partial Pro packages during Abilities bootstrap

Run `node apps/frontend-gallery/e2e/run.cjs --skip-build --abilities-pro-compatibility-only`.
This focused PHP/native/HTTP matrix uses the same Local site lock, actor, catalog,
activation restoration and cleanup as the browser suite; it does not rebuild UI
or run unrelated frontend scenarios. Recover an interrupted run using the normal
`--cleanup <run-id>` command. Cleanup also verifies/removes the owned package
substitution MU fixture. The snapshot packages remain in private run artifacts.

The old package is Pro 3.0.10 Git snapshot
`bff39529d5233afabae6d283a20790be5b507ba2`, with installed Composer dependencies
reused only after confirming unchanged composer.json/lock. Autoload maps resolve
inside the snapshot and omit nonexistent classes. This is an actual historical
source package, not verification of a downloaded release ZIP. Ignored built PHP
asset manifests are reused where needed for bootstrap. Partial current-source
packages remove Extensions/Licensing reads, the extension cache entry point,
the album writer, Instagram uploader or Watermark remover, and add an incompatible required argument. The cache
profile preserves Pro's own internal bootstrap calls under its renamed method.
A synthetic below-floor version exercises Lite's existing compatibility gate;
it does not claim coverage of a particular historical 2.x package.

Abilities register whenever the native API is present. Free gallery discovery, read, create and recovery stay available without Pro. Incompatible or incomplete Pro packages keep those Lite operations registered and advertise unavailable premium families. Lite alone, the 3.0.10 snapshot, and the synthetic below-floor package must not crash or replace free operations. Native checks initialize `wp_get_abilities()` without MCP, inspect all
discovery pages and site settings without network refresh, refuse unsupported
writes before effects while retaining authorized feature refusals, create a
published gallery, preserve an existing gallery read, and update an independent
Lite setting. Authenticated official MCP discovery and gallery reads agree with
those native results. Native extension/Instagram/watermark refusals also verify
unchanged public replay, changed-input identity conflicts and unchanged saved
extension/file state. Public checks cover rendered HTML, not the complete
historical JavaScript asset/runtime matrix.

Inspect `pro-package.json`, `<profile>-native.json`, `<profile>-http.json`,
`assets.json`, `cleanup.json`, and `debug-log.json`. Historical debug.log is retained;
deliberate red reproduction is recorded separately from passing final runs.

### Provider fallback and family policy remediation

The focused `--skip-build --abilities-native-only --spec abilities-settings.spec.cjs`
selection also runs native settings refusals with/without the adapter and
`abilities-settings-commercial.cjs` through authenticated official MCP. It
checks mixed metadata/free/paid settings, scalar and nested Hover Builder context,
all blockers, one commercial recommendation, noncommercial enablement remedies,
validation and current access, retained replay after entitlement changes, and
free edits preserving omitted data. Product revision and source-file hashes
prove rejected requests preserve settings, items, memberships and image bytes.
`abilities-settings-commercial-http.json` retains each edition's matrix. The
shared site lock, owned fixtures, activation restoration and debug-log delta
remain authoritative; no browser or asset rebuild is needed for this PHP-only
contract change.
The same selection runs `abilities-field-requirements.php` once and records
`abilities-field-requirements.json`. This pure public-rule check uses synthetic
metadata to prove overlapping base/extension memberships and same-setting
field/value combination. It does not insert synthetic settings into the product
document or replace the native/MCP effect assertions.

`--skip-build --abilities-native-only --spec abilities-discovery.spec.cjs` also
runs `abilities-provider-policy.cjs`: native execution without the adapter and
authenticated official HTTP MCP in Lite/Compatible Pro. Its request-scoped
profiles cover baseline, rejected protocol/callback, partial provider, duplicate,
excluded plan, disabled extensions, missing Folders tables, compound requirements
and object permission revocation after discovery. They compare discovery with
schema-valid invocation and verify pure reads and unrelated free execution.
No browser or frontend build is required. The existing lock, owned actor/catalog,
MU fixture, strict debug-log delta and cleanup own these checks; do not edit the
MU fixture source while its hash-verified copy is installed.

`provider-policy-*-native.json` and `provider-policy-http.json` retain the matrix.

The same focused selection also runs `abilities-recommendations.cjs` through
the existing policy MCP session. Native checks with and without the adapter and
authenticated HTTP calls create free successes and batches with all relevant
features included, original suggestions with an excluded plan, commercial
refusals (including whole-operation preset batches) and supported older records
without recommendation metadata. Actual Pro
deactivation/reactivation and plan changes must preserve absence or the original
suggestion's full content. Older child suggestions are omitted from batch
responses and direct child recovery while their stored records stay untouched.
Whole-batch refusals retain their original explanation after current target and
preset-source authorization. Record/resource snapshots,
native write/provider observers, current resource denial and expiry checks guard
historical inspection. `recommendations-*.json` retains each fixture and replay
result; `recommendations-http-summary.json` records the matrix. No frontend build
or browser journey is needed for this outcome-only behavior. The shared lock,
owned actor, MU fixture, activation restoration, strict diagnostics and cleanup
remain authoritative.

Dedicated locked reads (Albums, album Presets, Watermark and storage) also
assert the complete recommendation payload and all factual blockers through
native output validation and authenticated HTTP MCP. Commercial responses keep
conditional activation guidance; disabled included extensions and technical
provider failures offer their existing remedies without a purchase suggestion.
Read-only SQL observers assert that discovery/explanations create no mutation
history. Dedicated Watermark removal refusals exercise commercial, disabled and
rejected-provider states, retained response/replay, changed-input conflicts and
current resource denial. Recommendation history includes dedicated refusals with
an original suggestion or older absence, plan/activation changes and native/HTTP MCP
expiry, with unchanged gallery/attachment metadata and source-file hashes.
These checks require no browser or frontend build.

The separate `abilities-compatibility.cjs` component probe also covers invalid
provider identity, retired operation rejection and stable empty resolution against
official WordPress 6.9 source; it remains component-only evidence.

### Storage/transfer ownership remediation (tickets 03/04)

Parked since 2026-10-13: the storage specs are in [`parked/`](parked/README.md),
and the `--controlled-storage` option was removed with them. Its MU fixture is
kept as `parked/abilities-controlled-storage.php`; the runner and
`wordpress.php` plumbing that installed and cleaned it can be recovered from git
history. The description below records what that coverage did.

A temporary MU fixture exposes one synthetic connection only for the run token.
Its HTTP substitute stores objects under the owned uploads subtree, implements
list pagination and conditional GET/PUT, and refuses external provider traffic.
It never writes saved connections or credentials. Object/attachment SQL,
authorization, transactions, request journals and queue workers remain real.
Controlled storage omits replacement/image-analysis,
while reusing the storage ingest/uningest and folder transfer assertions.
Cloud-job coverage includes retained native/MCP reads after actual Pro
activation changes, storage entitlement loss, and resource permission revocation.
The PHP source ownership assertion is additional evidence for physical absence;
it does not substitute for invocation assertions. Cleanup verifies the MU copy,
removes its owned objects/directories and restores original plugin activation.
An interrupted cleanup can reinstall the controlled callbacks without making
external provider requests. These are Local controlled integration checks, not
production storage, external OAuth, or a published ZIP verification.

Protected-admission regressions drop the public executor contribution at the
mutex boundary and verify terminal rejection/recovery without queue or mapping
effects. Storage/Transfers also require a public Pro operation table: older
forwarding executors expose only `run` and are rejected as requiring a package
update. The paid method implementations remain private to Pro.

### Bound/Collection ownership remediation (tickets 05/06)

Parked since 2026-10-13 (see above): bound galleries were covered by
`abilities-storage.spec.cjs` and Collections/Favorites by
`abilities-media.spec.cjs`, both now in `parked/`. Bound coverage used the
same controlled provider for source reads, explicit remote ingest, source revisions,
creation and hide/restore. The native-only selection also executes authenticated
official MCP Collection CRUD/member calls; it does not launch editor/visitor tests.

Both selections exercise executor loss at protected transaction admission,
terminal rejection and recovery with unchanged product state. Fresh native and
HTTP calls recover/replay retained results after actual Pro deactivation, the
existing Lite Folders host initialization, and current media permission revocation.
An owned empty remote bound source also proves historical inspection without
storage entitlement. Missing/uninitialized Folders keeps independent free gallery
reads available. Favorites and ordinary media organization retain Lite ownership.
Source checks verify paid methods are absent from Lite; Pro requires its own public
`operations()` dispatch contract so older forwarding executors cannot be selected.

Artifacts include `abilities-bound-ownership-http.json`,
`abilities-collections-ownership-http.json`, the retained input records, usual
native/MCP evidence, `cleanup.json`, and preserved `debug-log.json`. These are
controlled Local integration results, with no live paid provider or published ZIP
claim. Fixture changes must finish before a run: cleanup verifies the exact MU
source hash before removing its installed copy.

The focused `abilities-administration.spec.cjs` native-only selection also runs
`abilities-intake.cjs` and `abilities-rejections.cjs` against the installed official
MCP adapter. Both use the shared actor, lock, authentication and cleanup lifecycle.
`abilities-http.cjs` supplies their session/protocol headers; it is not a standalone
runner. Intake verifies free upload and premium ZIP through MCP alongside native
archive/server safety and interruption checks. The refusal regression deactivates
and reactivates Pro through the owned driver, checks terminal history/fingerprint
conflicts and concurrent admission, then verifies no-Pro and revoked gallery,
attachment and client authorization. It restores the selected mode in `finally`;
ordinary runner cleanup restores original options, activation and owned content.
