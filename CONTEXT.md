# Modula gallery

WordPress gallery product: one shared gallery runtime mounted from two hosts — the gallery editor in wp-admin, and the visitor gallery from a shortcode.

## Language

**Modula ability catalog**:
The description of Modula operations an automation caller can discover, including premium operations that are currently locked. A locked operation can explain why it is unavailable without performing its requested effect.
_Avoid_: Enabled extensions, executable tools (both are narrower)

**AI Connect**:
The feature that lets Claude and ChatGPT users add Modula from their connector directories and work with Modula on customer sites through an AI Connect account. A single site can also be added to Claude.ai or ChatGPT directly by URL, as an OAuth connection (ADR 0044); that is not AI Connect. Unrelated to the existing Modula AI feature, which generates image text with its own API key.
_Avoid_: Modula AI (that is the image-text feature), MCP integration

**AI Connect gateway**:
The single public endpoint (operated by Modula, outside this plugin) through which Claude and ChatGPT reach Modula abilities on customer sites. It identifies the caller by their AI Connect account and forwards each tool call to one Connected site, which still decides what is allowed.
_Avoid_: Modula AI gateway, Modula MCP server (the site's MCP endpoint comes from the separate MCP Adapter plugin), proxy plugin

**Connected site**:
A site whose admin approved AI Connect for an AI Connect account, so the AI Connect gateway holds a credential for its Modula agent. A license activation does not make a site connected.
_Avoid_: Activated site, licensed site

**AI Connect account**:
The gateway's own account, identified by an email address, that owns Connected sites. It is separate from the wp-modula.com customer account; it counts as Pro only while a Modula Pro license key linked to it is valid.
_Avoid_: wp-modula.com account, customer account

**Modula agent**:
The dedicated WordPress user, with a role limited to Modula capabilities, that every AI tool call on a Connected site or through a Direct MCP connection runs as. Content created through the gateway or a Direct MCP connection is authored by this user. It can read and change Modula settings and toggle the site's available extensions, but never WordPress or other plugins' settings, roles, users or plugins.
_Avoid_: Bot user, AI admin

**Direct MCP connection**:
A connection in which an MCP client the admin uses (such as Claude Code, Claude.ai, ChatGPT, Codex or Cursor) reaches the site's MCP endpoint directly, without the AI Connect gateway, and runs as the Modula agent. It is either an OAuth connection (the primary path) or a Password connection (the fallback). Each connection is revocable on its own. Until ADR 0044 this term meant a Password connection only.
_Avoid_: AI Connect (that is the gateway path), manual adapter setup, MCP integration

**OAuth connection**:
A Direct MCP connection the client obtains by signing in: given only the endpoint URL, the client is sent to the consent screen, and an administrator approves it there. Its tokens act as the Modula agent, never as the approving administrator, who is only recorded. It is Read & write or a Read-only connection, and stops working when the approving administrator loses `manage_options` or is deleted. No secret is shown to the admin.
_Avoid_: Connector token, personal token, AI Connect approval (that is the gateway path)

**Password connection**:
A Direct MCP connection that uses its own Application Password on the Modula agent, shown once in a ready-to-paste client config. It is the fallback for clients that cannot sign in through OAuth.
_Avoid_: Personal token, API key

**Consent screen**:
The WordPress page on the customer's site where an administrator with `manage_options` approves or declines an OAuth connection for a named client and chooses its access.
_Avoid_: Approval screen (that is the AI Connect approval for the gateway), login page

**Read-only connection**:
An OAuth connection approved for Read only. It lists and calls only Modula tools annotated read-only; the Modula agent's containment still applies.
_Avoid_: Viewer role, read scope (the scope is how it is stored, not what it is)

**MCP activity log**:
The bounded list of recent tool calls and connection events (connect, disconnect, regenerate, toggle) for Direct MCP connections: tool or event, connection, time and outcome. It never holds arguments, content or secrets.
_Avoid_: Debug log (that is the Modula Debug Log), audit trail

**Modula upgrade suggestion**:
A commercial recommendation accompanying a Modula operation result, either to unlock a requested premium feature or to suggest a premium feature after a successful free operation. Distinct from instructions to enable an owned extension, update an incompatible plugin, or obtain user permissions.
_Avoid_: Availability error, activation notice, permission error

**Compatible Pro**:
Modula Pro active at version 3.0.0 or newer. Lite treats only this as Pro. Absence of Pro, or Pro below that floor, is not Compatible Pro.
_Avoid_: Entitled Pro (that is license or extension gates), Pro installed (presence without a version floor), isPro (the editor/listing flag for this)

**Extension**:
A premium module bundled in Modula Pro (Video, Albums, Watermark…) that an admin turns on or off for the site. It is never a separate plugin and is never installed or downloaded.
_Avoid_: Add-on, addon (the retired standalone plugins), Pro feature (too broad), install

**Extension catalog**:
The fixed list of extensions with their names, descriptions, plan and order. Lite owns it, so a site without Compatible Pro still shows every extension; Compatible Pro adds each extension's state on this site. See ADR 0048.
_Avoid_: Modula ability catalog (that is automation operations), plan map (implementation name)

**Partner plugin**:
A separate WordPress plugin that is known to work well alongside Modula, recommended on the Partners page. Unlike an extension, it is its own plugin, installed from its own source; Modula only links to it and shows whether it is active.
_Avoid_: Extension, add-on, integration

**Getting Started page**:
The Modula admin page that welcomes an admin: resource links, common use cases and where to get help. It is one of the four pages joined by the shared tab row, with About us, Partners and Extensions.
_Avoid_: Welcome page, dashboard (the designs' analytics Dashboard is a different page)

**Plan**:
The tier of a Modula Pro license: Starter, Trio or Business, each including the cheaper plans' extensions. Starter is the cheapest paid plan; there is no free plan.
_Avoid_: License package, tier, Free plan

**Available extension**:
An extension whose plan the site's license covers while the license is active or in renewal grace. Only an available extension can be active.
_Avoid_: Owned, unlocked, entitled

**Active extension**:
An available extension the admin has turned on for the site.
_Avoid_: Enabled (code name), installed

**License**:
The Modula Pro license key activated on this site. Its status (active, expired, none) and its plan decide which extensions are available. Without an active license or renewal grace, no extension is available.
_Avoid_: Modula AI key (that is Modula AI), AI Connect account, subscription

**Renewal grace**:
The 14 days after a license expires during which its plan's extensions stay available, so the customer can renew. Distinct from the license check grace, which keeps the last active status for 7 days while the license server cannot be reached.
_Avoid_: Grace period (ambiguous between the two)

**Extensions page**:
The wp-admin screen (Modula › Extensions) where an admin sees the extension catalog grouped by plan, turns available extensions on or off, and, with Compatible Pro, manages the license.
_Avoid_: Add-ons page, Extensions tab

**License card**:
The block that shows the license (plan, term, masked key, sites used) and its key actions: activate, change key, deactivate. The same card appears on the Extensions page and in the License settings section, and only with Compatible Pro.
_Avoid_: License header, license tab

**JTG legacy CSS aliases**:
Dual classes on visitor/preview item chrome so Justified Grid Gallery–era selectors still match: `.modula-title` + `.jtg-title`, `.jtg-description` + `.modula-description`, `.modula-social` + `.jtg-social`. We keep emitting `jtg-*` because customer CSS, Compatible Pro Defaults CSS, and much of our own hover/caption CSS still target those hooks; dropping them breaks styling silently. Helpers live in `itemChromeLegacyCssAliases.js` (ADR 0029). Pagination has a separate dual-class seam. Classic visitor **gallery root** stays `id="jtg-{id}"`; Beta / modern root is `id="modula-{id}"`. Not a restore of nested `.jtg-body` DOM.
_Avoid_: Full JTG markup restore, jtg-only class names on new item chrome (dual-class), forcing `#modula-{id}` on classic roots, silent rename of item hooks to modula-\* alone

**Gallery item**:
A real tile in a gallery: image, video, content block, or shortcode. An image can carry its own **hover effect** (`hover_preset`: a Hover Effect Builder preset id; empty follows the gallery's hover) and **CSS class** (`css_class`: space-separated class names added to the item's element on the frontend). Both are edited in the image edit panel and in Bulk edit. A preset the site may not use (a premium preset without Compatible Pro) falls back to the gallery's hover. The keys are named in `Item_Fields` (PHP) and `galleryItemFields.js` (editor).
_Avoid_: Photo (too narrow), row (ambiguous with store index), item hover "override" stored as a full builder (the item stores only the preset id)

**Content block**:
A gallery item that holds authored title, body, and optional background — not an attachment. It is a first-class slide/tile in every layout (including Slider peek, visible-at-once, and advance-by), same catalog as images.
_Avoid_: Embedded tile (implementation nickname), HTML block, poster (too narrow)

**Content block create defaults**:
The persisted span and fill assigned when Add new creates a content block: `width`×`height` `4`×`2` (global, all gallery types) and a mid-tone `blockBackgroundColor` (rgba) that contrasts with both light and dark editor chrome. Only new rows get them — existing blocks are unchanged.
_Avoid_: Editor paper surface (preview-only affordance), demo placeholder copy (when color alone suffices), layout-aware create spans

**Preview catalog**:
The list of gallery items the settings-editor preview shows. It contains only gallery items, never preview page dividers.
_Avoid_: Display items, items array, mixed list

**Preview page divider**:
The visual “next page” line in the settings-editor preview that marks where visitor pagination would split the preview catalog.
_Avoid_: Page-break, editorPageBreak, pagination (that is visitor chrome)

**Beta gallery**:
A gallery opted into the modern stack for itself only: gallery editor in wp-admin and visitor gallery on its shortcode. Not a site-wide setting. Flag: `_modula_beta` on `modula-gallery`.
_Avoid_: v2 gallery (that is grouped settings), modern beta option (removed site-wide toggle), touched gallery (one-time migration probe, not the runtime gate), Beta album (album uses the same meta key with different meaning)

**Beta album**:
An album opted into the Albums editor takeover for itself only (`_modula_beta` on `modula-album`). Only a stored `_modula_beta` also switches the visitor to the **Album visitor frontend**, as a Beta gallery does. Try the beta, Convert, the editor choice and a new Beta album store it, and so does an editor save in the Albums editor that stores members, sorting or settings (ADR 0053, ADR 0059). Opening the editor stores nothing. Only a stored `_modula_beta` makes an album Beta, in the editor as for visitors; no filter does (ADR 0054). A classic album opens the Open gallery editor choice, as a classic gallery does. Not a site-wide setting. Albums editor takeover is available by default wherever Pro albums run: the New album editor choice, the Open album editor choice, Try the beta and Convert are offered. `modula_enable_modern_settings_editor` false is the site-wide force-OFF, as for galleries; albums have no filter of their own. It hides those entry points and keeps Beta albums on the classic edit screen without clearing `_modula_beta`.
_Avoid_: Beta gallery (that also flips the visitor stack), v3 album, modern album

**Album filter**:
A named filter an album defines for itself, used to show only some of its members on the album page. Any member, a gallery or a nested album, can carry several album filters. Album filters work like a gallery's image filters, but on members, and are independent of the filters inside the member galleries.
_Avoid_: Gallery filter (that filters a gallery's images), category, tag

**Album visitor frontend**:
The new visitor rendering of an album, built like the visitor gallery on the shared gallery runtime, which replaces the classic PHP/JS album for Beta albums. A member click keeps today's behaviour: a gallery opens in the lightbox or follows its link, and a nested album opens its own page.
_Avoid_: React album (implementation detail), album v3, unfurl album (a separate future album type that expands a member's images in place)

**Try the beta**:
A listing action that duplicates a classic gallery or classic album as a **draft**, marks the copy with `_modula_beta`, and opens the gallery editor or Albums editor on the copy. The original stays classic with its status unchanged. For albums, offered only when Albums editor takeover is available (the default unless forced off). Distinct from Duplicate, which keeps the source status.
_Avoid_: Convert to beta (that is in-place), migrate, touch

**Convert to beta**:
A listing action that opts a classic gallery or classic album into `_modula_beta` in place. Same post, same shortcode; settings and members are unchanged — adapters project them. For albums, offered only when Albums editor takeover is available.
_Avoid_: Try the beta (that is a duplicate), migrate (the one-shot last-writer probe), touch, remake

**Gallery editor**:
The React app that loads in wp-admin when you open a Beta gallery (`gallery-editor`).
_Avoid_: Backend, WP backend (wp-admin is the host; this is the editor app)

**Add media dialog**:
Modula's own dialog for adding items in the gallery editor (takeover), opened by Add, the Add split's Upload files and Media library rows, and the empty canvas. Tabs: Upload files, Media library (search and date filters, multi-select, over REST) and Video link (hands over to the Video extension's import flow). Items go to the gallery's insert position. It replaces the WordPress media frame there; the Add split's import rows keep their own flows.
_Avoid_: Media frame, wp.media modal (the WordPress picker it replaces), media modal

**Gallery editor history**:
The client-side undo/redo stack in the gallery editor for the current session: grouped settings steps, custom-grid layout steps and item steps (an item removed from the gallery; undo puts it back at its position) on one stack. Not WordPress revisions. Chrome may still say “Settings history”.
_Avoid_: Settings history (chrome label only), WP revisions, undo stack (too generic), albums editor history (that is the album's own stack)

**Selection mode**:
Gallery editor multi-select (Pro): Select multiple in the canvas toolbar replaces the preview with a grid of checkbox thumbnails, one per image. The toolbar then shows Done selecting, Select all, "N selected · Clear" and Bulk edit (N). Bulk edit opens on the selection and holds the actions on it (filters, remove, watermark). Escape or Done selecting leaves the mode. The Albums editor has the same mode over its members (editor-shell's grid and count), with Remove from album (N) in place of Bulk edit (N): one removal step with an Undo toast, disabled while nothing is selected; there, Shift+click on a canvas tile starts the mode with that member.
_Avoid_: Selection bar (removed in both editors), tile selection (gallery preview tiles do not select), listing selection (that is the gallery listing)

**Gallery sorting**:
The Sort choice in the gallery editor. Picking a mode reorders the gallery's items once, in the editor; the gallery keeps that order and remembers the mode, and visitors see the stored order. Modes: Custom order (drag and drop), date created, date modified, title, file name, random. File name compares the uploaded file's name in natural order (`IMG_2` before `IMG_10`), ignoring letter case, the extension and the "-scaled" suffix WordPress adds to large images; items with no file go last, and items with the same name keep their previous order. The mode travels with a Preset; where a mode is not known (a classic gallery, an album) it counts as Custom order. Custom grid and Freeform have no Sort.
_Avoid_: Live sorting, frontend sorting (visitors never re-sort), listing Sort (that orders the Content page table), album sorting (orders an album's galleries)

**Albums editor history**:
The client-side undo/redo stack in the Albums editor for the current session: album settings steps and custom-grid member layout steps on one stack, with the same history jump and history clear as the gallery editor. Separate from gallery editor history. Chrome labels it “Editor history”. Not WordPress revisions.
_Avoid_: Settings history, WP revisions, gallery editor history (that is the gallery's stack)

**History jump**:
Restoring a gallery editor history or Albums editor history entry and truncating every step after it. Past and future entries are both jump targets; it is not N× undo with redo preserved.
_Avoid_: Multi-undo, scrub, time-travel with redo

**History clear**:
Emptying gallery editor history or Albums editor history while keeping the current document as the sole checkpoint. Does not change form or preview content by itself. Confirm before clearing.
_Avoid_: Reset gallery, discard unsaved (it keeps unsaved changes), sync checkpoint

**Editor save**:
The explicit Save in the gallery editor or Albums editor top bar (the Save button, or Cmd/Ctrl+S). It is the only way the editor's changes reach the stored gallery or album, and so its visitors. Save is disabled while there are no unsaved changes. The editor does not save by itself (ADR 0059). Gallery editor history and Albums editor history continue across an editor save: undoing past it leaves unsaved changes again.
_Avoid_: Autosave, sync, Publish / Update (the status menu sets the status; Save stores it), submit

**Unsaved changes**:
Everything changed in the gallery editor or Albums editor since the last editor save: settings, items or members, their order and layout, image title, alt and caption, the title and the editor document status. They show at once in the editor and nowhere else. An uploaded or imported file reaches the Media Library right away; its place in the gallery is an unsaved change. Leaving the editor with unsaved changes asks for confirmation. A few Pro actions still act on the stored gallery at once: the Instagram and content galleries imports, which wait for "Save and continue" while there are unsaved changes, and the proofing lock; a watermark burn changes the image files at once, using the editor's settings as shown.
_Avoid_: Draft (that is a publish status), dirty state, pending edits, working copy

**Recovery copy**:
This browser's copy of a gallery's or album's unsaved changes, kept so a crash or a closed tab does not lose them. Reopening the editor offers it with Restore or Discard, and warns when the gallery or album was saved elsewhere since the copy was made. It is removed once an editor save stores everything. It holds the changes only, not the history, and never reaches the site by itself.
_Avoid_: Local draft, autosave, backup, revision (there are no WordPress revisions), offline mode

**Custom-grid item cell**:
The custom-grid placement of a gallery item on the settings-editor preview: origin (`gridX`, `gridY`), span (`width` × `height`), and lock (`gridLocked`). Floor for gallery tiles stays 2×2. Not an album member cell.
_Avoid_: Album member cell, Packery position, RGL layout row (implementation)

**Freeform**:
A standalone gallery type for positioning and resizing the whole gallery catalog on a fine snapping grid, allowing overlap and control of stacking order. It has one composition surface and does not require Canvas areas.
_Avoid_: Custom grid (which displaces and compacts neighboring items), Canvas (which composes areas), image crop

**Bento**:
A paid gallery type (`general.type = bento`, Beta editor, galleries only) that lays items out as a bento box: square cells, tiles of mixed spans, the grid always closed as a full rectangle. The spans are computed from each item and its place in the gallery order, never stored and never edited: the author changes the layout by reordering. Gated like BnB (code in Lite, unlocked by Compatible Pro); without Compatible Pro it renders as Masonry, like Freeform (`proEnhancements.fallbackToDefaultWithoutPro`). At least two columns; captions stay inside the image and "Randomize images" is not offered. See ADR 0058.
_Avoid_: Custom grid (the author sizes each tile and the span is stored), Mosaic (a Creative engine that never crops), bento template, bento preset

**Bento tile shape**:
The span Bento gives one item: small (1×1), wide (2×1), tall (1×2) or large (2×2). Landscape images and videos are wide, portrait ones tall, near-square ones small; content blocks and shortcodes are wide; large follows the Bento rhythm. A tile that does not fit takes a smaller shape. To close the grid only the tail (tiles starting in the closed grid's last two rows) is reshaped, by growing tiles first, so a short gallery keeps its large tile two rows high; tiles are shortened onto the last item's row only when growth cannot close the rectangle.
_Avoid_: Custom-grid item cell (stored origin and span), item `width`×`height` (Bento does not read them)

**Bento rhythm**:
The fixed interval at which Bento makes a tile large: the first visible item, then every sixth (1st, 7th, 13th…); a content block or shortcode on the rhythm stays wide. It counts visible items, so a filtered view or a page starts with a large tile. Not a setting.
_Avoid_: featured image, hero setting

**Creative tile engine**:
The Creative type is shown to authors as "Tiles" (since 2026-11-16); its stored id stays `creative-gallery`, and code and this glossary keep "Creative".
How a Beta Creative gallery arranges its tiles: `general.creativeEngine`, shown as "Tile engine", either Classic tiles or Mosaic. Schema default Classic tiles (existing galleries unchanged); new Beta galleries are stamped Mosaic on create; the select works both ways (ADR 0056). Classic frontend unaffected.
_Avoid_: layout type (the engine is inside the Creative type), gallery type, Jetpack mode

**Classic tiles**:
The Creative engine that splits a fixed-height canvas (`general.height` per breakpoint) into tiles with a `randomFactor` jitter and crops each photo into its tile (`packeryLayout.js`). The only engine before 3.0.18. Height and Randomness apply here; Infinite scroll does not; the Focus Point modal frames its tiles.
_Avoid_: packery (implementation name, fine in code), creative gallery (the type, not the engine)

**Mosaic**:
The Creative engine ported from Jetpack Tiled Gallery's rectangular layout (`mosaicLayout.js`, `CreativeMosaicChunk`): rows of columns chosen from the photos' ratios, every photo at its own proportion in an integer cell, the gallery as tall as its photos, Modula's gutter between neighbours, symmetric rows above 1000px. Infinite scroll allowed; Height, Randomness and focus-point framing do not apply. Not the Canvas "Mosaic" arrangement.
_Avoid_: tiled gallery (Jetpack's product), justified (a different row algorithm), masonry

**Tile selection**:
In the editor preview, a click (or Enter/Space on the tile's select button) selects one tile without opening anything: the selection outline (`--mod-se-selection-outline`) and a toolbar inside the tile ("Edit image"/"Edit video"/"Edit shortcode"/"Edit content block", which opens the item's panel; Remove). A double-click on a tile selects it and opens its panel directly, through the same action as Edit; a double-click whose press dragged or resized the tile (Custom grid, Freeform), or one with Shift/Ctrl/Cmd/Alt held, does nothing extra. The keyboard path has no shortcut to open: Enter/Space selects, then Tab reaches Edit. While the panel is open it follows the selected tile, and paging the panel moves the selection. Escape steps back (Image focus, then the panel, then the selection); a click on the empty canvas deselects. The Albums editor canvas has its own rule (a click opens the member's panel) and ignores double-clicks.
_Avoid_: Selection mode (multi-select grid), "editing" a tile on a single click (a click only selects; Edit or a double-click opens the panel)

**Freeform selection**:
The tile selection on an arrangeable Freeform (Pro, desktop preview): the outline is drawn outside the tile on a frame with eight resize handles (Freeform's only ones: an unselected tile only moves), the size badge while resizing, and the toolbar sits beside the tile with the stacking steps (Bring to front, Move forward, Move backward) between Edit and Remove. Every control runs an existing item action.
_Avoid_: Selection mode (multi-select grid), Canvas area frame

**Grid helper**:
Temporary editor guides shown during an editable drag or resize in Custom Grid or Freeform: the layout's actual cell grid, proposed snapped item outline and dimensions in cells. These guides do not change the layout's placement rules or appear in the visitor gallery.
_Avoid_: Gallery layout, permanent background grid, Canvas arrangement

**Canvas**:
A gallery type whose composition contains areas, each with its own arrangement of gallery items.
_Avoid_: Settings-editor preview (the authoring surface for all gallery types), albums editor canvas, Custom grid

**Canvas area**:
A reorderable vertical section within a Canvas gallery whose height follows its item composition, using a Canvas arrangement or Freeform. Moving an item to another area transfers it rather than creating another occurrence.
_Avoid_: Gallery (the containing document), album, media folder

**Canvas arrangement**:
A ready-made composition for the items in a Canvas area, such as Overlap, Trio or Mosaic.
_Avoid_: Gallery type (Masonry, Slider and other whole-gallery layouts), Preset (a saved gallery or album settings template)

**Canvas Freeform**:
The arrangement mode in a Canvas area where the author directly positions and resizes gallery items on a fine snapping grid, with overlap and control of stacking order.
_Avoid_: Custom grid (a separate gallery type), image crop

**Canvas device composition**:
The positions and dimensions of Canvas items for desktop, tablet or mobile, edited through the corresponding preview viewport. Area structure and item membership are shared; tablet follows desktop by default and mobile starts with items stacked vertically in sequence.
_Avoid_: Separate gallery, device-specific area membership

**Automatic Canvas composition**:
An area's tablet composition that follows desktop, or its mobile composition that stacks items vertically in sequence. It remains automatic until the author edits that area's composition for the device.
_Avoid_: Responsive arrangement template, global device override

**Custom Canvas device composition**:
An area's manually edited positions and dimensions for a particular device, preserved independently of subsequent desktop geometry changes. Reset layout returns tablet or mobile to its automatic composition.
_Avoid_: Separate area, separate gallery, gallery-wide responsive override

**Unassigned Canvas item**:
A gallery item that belongs to no Canvas area and is available for placement in the editor, but is absent from the visitor Canvas. Removing an item from an area or deleting its area returns it to this state without removing it from the gallery.
_Avoid_: Deleted item, hidden attachment, item in another area

**Classic gallery editor**:
The wp-admin gallery screen for a gallery that is not a Beta gallery: metaboxes and Backbone grid, no React takeover.
_Avoid_: Backend, old editor, v1 editor, gallery editor (that is the React app)

**Albums editor**:
The Pro React app that loads in wp-admin when you open a Beta album. Sidebar edits album grouped settings; the albums editor canvas shows album members and reacts to `general.albumType` (`grid` | `custom-grid`).
_Avoid_: Gallery editor, album preview (ambiguous: albums editor canvas vs visitor album), gallery listing (that is the list of galleries and albums), settings-editor preview (that is the gallery canvas)

**Albums editor canvas**:
The live members authoring surface in the Albums editor. It follows `general.albumType`, `general.columns`, `layout.gutter` (and tablet/mobile when responsive is on), and album width (`general.albumWidth` / `general.width`). Tiles are selection surfaces: click opens member options in the settings panel; remove lives there, not on the tile. Type and shuffle badges may remain on media. Captions, hover, and lightbox stay off this authoring surface. Custom-grid on this canvas is not the settings-editor preview and does not mount the shared Gallery. The editor offers no public-result preview of the visitor album until the album frontend is ready.
_Avoid_: Settings-editor preview, live preview, placeholder canvas, Packery canvas (that is visitor / classic admin), previewer

**Takeover shell**:
The editor chrome shared by the gallery editor and the Albums editor (`apps/editor-shell`): top bar, takeover sidebar chrome, canvas toolbar frame, the dark stage with the artboard and the floating device pill ("Preview on": Desktop, Tablet, Mobile), empty state (a message, optionally with the Add split's primary action as a button), the editor toast (bottom right of the canvas; a removal toast offers Undo), desktop-only notice and pre-React boot shell. There is no status bar. The top bar's columns line up with the rail, the settings panel and the canvas: the back link; the save state with its History popover (history jump), Undo and Redo, and the Save button (editor save) beside them; then the title with Rename, the status menu and the Embed popover. The rail footer holds only the appearance menu. Each editor supplies only its document content: copy, embed rows, listing destination, canvas body, toolbar actions, its preview viewport, and its undo stack and history scope. Lite owns it; the Albums editor compiles it into its Pro bundle, so both editors look and behave the same except for deliberate album exceptions (no Bulk edit, no Public result).
_Avoid_: Album shell / gallery shell (there is one shell), settings-editor host (that is the runtime extension host), forked takeover

**Takeover sidebar**:
The combined left chrome of the gallery editor or albums editor: sidebar rail plus settings panel.
_Avoid_: Two sidebars, first sidebar + second sidebar

**Sidebar rail**:
The left column of the takeover sidebar — the category list (Layout, Lightbox, Filters, …).
_Avoid_: First sidebar, nav view, section rail (that is the CSS token nickname)

**Settings panel**:
The right column of the takeover sidebar — the fields for the active category. The category's hub comes first: its main fields, with each field's dependent settings in a box under it. When the box would only repeat the field's name (Enable download → Download), it has no header and stays open while the field is on, and the field's reset covers the box too. A labelled hub group (Interact › Share) is a heading inside the hub. A "More settings" heading follows, over **sections** that expand in place as accordions, nested where the navigation nests them. A section's header carries its reset (a dot while any of its settings differs from the default; it resets them all) and a PRO pill while the section is locked. Sections the user opens or closes stay that way when switching tabs. There are no drill-down sub-screens and no Back header (the gallery editor; the Albums editor follows in ticket 16). The hub and its boxes hold the settings the canvas draws there; the others live under More settings. Each setting is a **row** (label left, control right), a **slider** (label, device switch and value box on one line, the slider under them) or a **column** (label above the control), by its control kind; its help sits behind the ⓘ beside the label, never under the field.
_Avoid_: Second sidebar, settings column (when you mean this chrome), drill, sub-screen (for a section)

**Setting search**:
The "Find a setting…" field at the top of the settings panel. It matches setting labels and descriptions across every category, locked PRO settings included (shown with their PRO pill). It lists only settings the panel would show for the current gallery (type, toggles, plan), so every result has a row to land on. Choosing a result opens that category and section, scrolls to the setting and highlights it. Esc or switching the rail tab clears it.
_Avoid_: Filter (that is a gallery image filter), settings filter, field finder

**Proofing manager**:
The Pro modal for a gallery locked for client proofing, opened from "Lock gallery for proofing" / "Open proofing" under Client proofing in the Proofing category. Its Summary tab shows each client's selection (download, unlock, delete) and its Invitations tab creates and manages invites (copy URL, send email, expire or activate, delete); Stop proofing unlocks the gallery. The proofing settings stay in the settings panel. The editor keeps its takeover shell while a gallery is in proofing; a gallery that opens locked opens with the manager on top. Pro owns the modal and its data; Lite owns when it shows.
_Avoid_: Proofing shell, proofing takeover (the editor no longer swaps its shell), proofing mode (the lock, not the screen)

**Rail density**:
How much copy the sidebar rail shows: comfortable (title + helper) or compact (title only). Chosen automatically so the settings-editor preview or albums editor canvas keeps leftover space.
_Avoid_: Sidebar view, rail state, collapsed sidebar (that hides the settings panel), rail-only

**Preset**:
A saved gallery or album settings template (CPT). Gallery presets and album presets are the product formerly called Defaults; the label is Presets. Persistence stays the CPT. There is no dedicated new presets editor — classic CPT list/edit is the presets admin. Until a later product decision removes them, the Modula sidebar shows temporary **Gallery presets (legacy)** / **Album presets (legacy)** entries (CPT when Defaults is installed; Lite upsells otherwise), after Galleries (and after Albums for album presets). “(legacy)” is menu discovery only, not the list screen title. Proofing is not a sidebar item.
_Avoid_: Defaults (old product name; fine as internal/code names), default gallery (ambiguous with create defaults)

**Preset layout**:
The Freeform arrangement a Freeform Preset carries: an ordered list of tile positions, sizes and stacking with no link to particular items. Applying the Preset lays slot N over the gallery's Nth item in catalog order and replaces the gallery's own Freeform arrangement. Items beyond the slots take the initial layout, and slots beyond the items are dropped. A gallery with no items keeps its layout untouched, so creating a gallery from a Preset brings no Preset layout.
_Avoid_: Layout template, open slots (unused slots are not kept for items added later), arrangement (the gallery's own Freeform composition)

**Default preset**:
The one gallery Preset a site marks, in Modula settings, as the starting point for new Beta galleries created from the admin editor choice (the listing's New gallery editor choice or the post-new editor choice). Classic creates keep built-in defaults unless New from preset is used. Requires Defaults. Albums, Duplicate, Convert to new editor, Try the beta and agent or bound-gallery creates do not use it. If it is missing, trashed or Defaults is unavailable, new galleries quietly start from built-in defaults and the choice is kept for when the preset returns. Applying it replaces the new gallery's settings and sorting outright, the same as Apply preset.
_Avoid_: Defaults (old product name), default settings / site defaults (ambiguous with built-in defaults), default gallery

**New from preset**:
Creating a gallery from a chosen Preset for this one create, picked from the arrow on a New gallery editor choice button (new editor or classic). Does not change the Default preset. Only the listing's New gallery editor choice offers it; the bare post-new editor choice modal does not.
_Avoid_: Apply preset (that changes an existing gallery), Default preset

**Built-in defaults**:
The plugin's own starting values for gallery settings, used for a new gallery when no Default preset applies.
_Avoid_: Default preset, Defaults (old product name)

**Editor appearance preference**:
The stored choice for gallery editor and albums editor chrome: light, dark, or system. One preference, shared by both editors. System is the OS color scheme at load, or when a preference is chosen. Not a gallery setting, not the visitor gallery, not a WordPress admin color scheme.
_Avoid_: Mode, theme, color scheme (that is WP admin), dark mode (that is resolved editor appearance)

**Resolved editor appearance**:
Light or dark — what the gallery editor and albums editor paint. Derived from the editor appearance preference; system becomes the OS scheme at load, or when a preference is chosen. If the OS changes while the editor is open, the next load or the next choice picks it up.
_Avoid_: Preference (that is the stored choice), system (system is never painted), mode

**Content page**:
The React app that replaces the wp-admin posts list for Modula, titled “Content”. Lite owns all of it: mount, REST index, table UI built from admin-ui. It is not a Pro-gated product. Its **content sections** are tabs over the same list. A listing row is a gallery or an album; **listing row badges** on the title (Beta, proofing, in an album) and a **password hint** under Status are visual of data that already exists, not listing features to unlock. Classic and Beta galleries both appear. The WordPress list table is not kept as a fallback.
_Avoid_: Gallery listing (former name; the code is `apps/content-page`, `Content_Page_Admin` and `Content_Page_Controller`, while the page slug `modula-gallery-listing`, the `/listing` REST routes, the `modula_gallery_listing_config` / `modula_gallery_listing_enqueue` hooks, the `modula-gallery-listing` script handle, the `modulaGalleryListing` global and the `modula-gallery-listing-root` mount keep the old name for saved URLs and Pro; older docs and listing modules still say listing), WP list table, All galleries screen, dashboard, library, gallery editor (that is the edit takeover), gallery-listing-ai (that is the AI column widget on the old list), Pro listing app (there is none)

**Content section**:
A tab of the content page: All (galleries and albums), Galleries, Albums, Proofing (galleries with Image Proofing on), Presets, Licenses. Without Pro, Albums, Proofing, Presets and Licenses carry the PRO pill and show a **section upsell** instead of rows. Presets and Licenses lead to their existing Pro screens until those are redesigned.
_Avoid_: Filter (Proofing is a section, not an ONLY SHOW filter), page, view

**Section upsell**:
What a Pro-only content section shows without Pro: title, short text, four benefits, three example images, the plan name and an upgrade button. No prices.
_Avoid_: Upsell modal (that is the legacy menu-entry modal), LockedCard (that is a settings card)

**New gallery editor choice**:
The modal on the gallery listing when you click New gallery. It introduces the Beta 3.0 gallery editor and asks whether to create in the gallery editor (Try the new editor) or the classic gallery editor (Not now). Dismiss without choosing does not create a gallery. Shown every time; no remembered preference.
_Avoid_: Beta editor announcement (that is marketing copy inside the modal, not the feature name), Choose an editor (legacy modal title on edit.php), Convert to beta, Try the beta, New album editor choice

**New album editor choice**:
The modal on the gallery listing when you click New album, only when Albums editor takeover is available site-wide (the default; see **Beta album**). Same shape as New gallery editor choice: create a Beta album (Albums editor) or a classic album (Not now). Dismiss without choosing does not create an album. When takeover is force-OFF, New album creates a classic album with no modal and must not enter awaiting-editor-choice on album `post-new` (a blank Add New Album screen is a bug). No remembered preference.
_Avoid_: New gallery editor choice, Open gallery editor choice, Choose an editor (legacy gallery-only create modal)

**Open gallery editor choice**:
The same Beta 3.0 editor choice modal when you click a classic gallery or classic album title or Edit on the listing, and when you use Open gallery / Open album on a listing row preview — for albums, only when Albums editor takeover is available. When album takeover is force-OFF, classic albums skip this modal and open the classic album editor. Not now persists classic editor preference and opens the classic editor. Try the new editor runs Try the beta (duplicate, mark copy with `_modula_beta`, open copy); the original and shortcode stay classic. Close without choosing leaves the listing unchanged and does not set preference. Beta galleries and Beta albums skip the modal. From the row ⋮ menu, Try the new editor and Convert to new editor offer the same two paths without the modal for galleries always, and for albums only when takeover is available.
_Avoid_: New gallery editor choice (create flow), New album editor choice, preview Open gallery link (that footer is this modal, not a raw edit URL)

**Classic editor preference**:
Per-post meta (`_modula_classic_editor_preferred`) set when you choose Not now on the open editor choice modal for a gallery or album. Suppresses that modal on later title or Edit clicks for the same post; navigation goes straight to the classic editor. Not set by the New gallery / New album flows.
_Avoid_: New gallery editor choice (no persistence there), New album editor choice, Convert to beta, Try the beta (that is the duplicate-and-open path when you choose Try the new editor on open)

**Convert to new editor**:
In-place switch of a classic gallery or classic album to `_modula_beta`: same post, same shortcode. Offered on the listing (⋮, and the listing bulk bar for galleries) and via **Gallery WP-CLI** (`wp modula gallery convert`) for galleries. For albums, offered only when Albums editor takeover is available (row action only in v1). For galleries, writing **classic settings backup** from current flat `modula-settings` (replaces any previous backup). Distinct from Try the new editor (duplicate copy) and from the legacy wp-list-table “Convert to beta” chrome.
_Avoid_: Try the beta (duplicate), Convert to beta (legacy admin label on edit.php list table), Convert to v3, Restore classic editor

**Classic settings backup**:
A copy of a gallery’s flat `modula-settings` stored in `_modula_classic_settings_backup` when Convert to new editor runs (listing or Gallery WP-CLI). Written only for galleries (not albums in v1). Replaced on each Convert from classic. Used by Restore classic editor. Not a full site backup; images are not included.
_Avoid_: Pre-beta snapshot (vague), classic editor preference, Try the beta (that keeps a whole classic post)

**Restore classic editor**:
Restore of a Beta gallery that has a classic settings backup: restores flat `modula-settings` from the backup, clears `_modula_beta`, deletes `modula_settings_v2`, keeps the backup meta, same shortcode. Offered on the listing (⋮) and via **Gallery WP-CLI** (`wp modula gallery restore`). Hidden on the listing when no backup exists (e.g. galleries created as Beta or converted before backups). Not on albums in v1. Not on listing row hover actions.
_Avoid_: Convert to new editor, Convert to classic, Switch to old editor, flag-only clear of `_modula_beta`

**Gallery WP-CLI**:
WP-CLI group `wp modula gallery` for galleries only: list classic vs Beta, and run Convert to new editor / Restore classic editor through the same PHP seams as the listing. Not Try the beta. Not albums in v1. Usage: `includes/v2/cli/README.md`.
_Avoid_: Convert to v3, migrate galleries, wp modula convert-beta

**Listing row badge**:
A pill beside the gallery or album title on a listing row: Beta, Proofing (green, with icon), In Album, Draft, or PRO expired (a non-trash gallery of a Pro-only gallery type while Pro is installed and its license is expired or in **renewal grace**; Pro supplies the types from the settings document's `proEnhancements`; the **license expired banner** above the toolbar counts those galleries on every page). Rendered only when the listing document flag is true. Not a table column. Not a **listing row preview** trigger.
_Avoid_: Status badge (status is its own column), password badge (password is a hint under Status)

**Password hint**:
The second line under Status on a listing row when the post has a password: lock icon + label “Password”. Aligns under the status dot, not beside the title.
_Avoid_: Password protected (UI copy), password badge, Password protected column

**Listing row**:
One gallery or one album as it appears on the content page: one cover thumbnail (play icon for a video cover; a gallery with no thumbnail but with content blocks shows a **layout miniature**, its layout drawn small with each content block in its background colour and image), title with listing row badges, and the **item count** under the title, one part per item kind joined with " · " (`12 photos`, `12 photos · 2 videos`, `78 blocks`, `12 photos · 3 blocks`, `3 galleries`; content blocks and shortcodes are their own kinds, never photos); on hover or focus the listing row hover actions take that line's place without moving the row. For albums, the gallery count is live **album members** only (trashed and missing galleries omitted). The **Type** column shows the **gallery type** or **album type** product name (Masonry, Custom grid…); clicking it filters the list to that type. Columns: Gallery, Type, Shortcode, Status, Updated. No Items column.
_Avoid_: Collection, library item, photo (a row is not a gallery item)

**Listing row preview**:
A hover (or tap) popover opened only from the listing row’s cover thumbnail (not the title, badges, or the rest of the row). Shows contextual content, not actions. Album: live **album members** (galleries only in v1) with edit chevrons and an “Open album” footer. Gallery: **gallery item previews** as thumbnails, or the **layout miniature** when no item has a thumbnail. Open gallery / Open album use Open gallery editor choice (same as title / Edit), not a raw edit URL. Closes or stays closed when the pointer moves onto **listing row hover actions**. Trash rows have no preview. Not the listing dropdown (that is filters / row actions).
_Avoid_: Similar items, hover menu, row actions, listing dropdown

**Album member**:
A gallery (or nested album) referenced by an album. In the listing row preview v1, only gallery members appear; nested albums are omitted. An album must not reference itself or form a cycle through nested albums. Each member has an album member span; on a custom-grid album it may also have an album member cell. A trashed gallery stays in album membership but is soft-hidden from the visitor album, listing counts, listing row preview, and the Albums editor until restored. Permanent delete of that gallery (from the listing, Clear trash, or any other WP delete) removes it from every album that referenced it.
_Avoid_: Child gallery, album child, nested gallery (when you mean the album membership list), membership (jargon for the set of album members), gallery item (that is a tile in a gallery)

**Album member span**:
The custom-grid size of an album member, in grid units (`width` × `height`). Floor is 1×1 (classic one-cell parity). Gallery custom-grid tiles stay at a 2×2 floor.
_Avoid_: Pixel size, columns (that is `general.columns`)

**Album member cell**:
The saved custom-grid origin of an album member (`gridX`, `gridY`) on the album members document. The albums editor canvas writes it; the visitor album does not read it.
_Avoid_: Position (ambiguous), Packery position

**Album member style**:
How an album draws its members (`general.memberStyle`): **Classic**, the gallery-tile look, or **Card**, the album member card. Offered on Grid and Custom grid albums, not Slider. The schema default is Classic, so existing albums keep their look. New Beta albums are stamped Card on create only (ADR 0057). Not the album type and not a hover effect.
_Avoid_: Tile style, card mode, Classic tiles (that is a Creative tile engine)

**Album member card**:
An album member drawn in the Card member style, at the visitor and on the Albums editor canvas alike. It has a rounded cover and a body with the title, the caption (2 lines at most) and a meta line with one part per kind ("2 galleries · 1 album · 248 photos"; a gallery reads as its item count). A nested album's card also has a pill badge with its galleries ("3 galleries") at the top right of the cover and a strip of its first 3 visitor-readable members' covers at the bottom left. A nested album's photos are summed over every visitor-readable gallery under it, at any depth. Display image count shows or hides the badge and the meta line together.
_Avoid_: Album card (ambiguous with the listing row), member tile (that is Classic)

**Gallery item preview**:
A small set of gallery items (photos / videos) shown as thumbnails inside a gallery’s listing row preview. Decorative in v1 — click does not deep-link into the gallery editor.
_Avoid_: Similar items, related galleries, media strip

**Listing header**:
The page chrome above the content sections: title “Content”, New album (PRO pill without Pro), New gallery (primary), each keeping its New from preset menu, and the notifications bell. Built from admin-ui.
_Avoid_: Table header (that is thead), DataViews toolbar

**Listing toolbar**:
The controls above the table: search, the **status segments**, and Sort (menu select: Newest first, Oldest first, A–Z; no item-count sort, counts are not stored). When the Trash segment is on and the trash count is greater than zero, Clear trash sits beside search. When listing selection is non-empty, the listing bulk bar appears here too. Not the table column header row.
_Avoid_: Table header, listing header (that is title + New buttons), DataViews bulk footer, Trash filter control (removed; Trash is a segment)

**Status segments**:
The segmented control All / Published / Drafts / Trash, each with its row count. All is the default and means every status except trash (published, drafts, private). Private has no segment; the Status column filter reaches it.
_Avoid_: SHOW filter (removed), listing filter menu (removed), Everything

**Column filter**:
A menu select with checkboxes in the Type or Status column header. Type lists the product types present in the current section and status segment. Status (Published, Draft, Private) narrows the current status segment and is hidden on Trash. Both persist with the saved view, as do sort and rows per page.
_Avoid_: ONLY SHOW filter (removed), DataViews filter chips

**Listing selection**:
Checkbox multi-select of listing rows on the current page. Always available (not Defaults-gated). Selection changes only from the row checkbox or header select-all — not from clicking the rest of the row, listing row hover actions, or their confirm dialogs. Row checks accumulate: galleries and albums may both be selected (mixed). Header select-all is unchanged — always available; with an empty selection on a mixed page it opens a chooser (Galleries / Albums / All — only types that have selectable rows, plus All when both exist); on a homogeneous page it selects that type directly; with a non-empty selection it clears. **All** still yields a mixed selection for the whole page. Does not replace listing row actions or listing row hover actions.
_Avoid_: DataViews default selection alone (product chrome is ours), cross-page select-all (v1 is current page only), type-locked row checks (removed), row-click selection (DataViews table default)

**Listing bulk bar**:
Custom actions in the listing toolbar for the current listing selection. Live homogeneous galleries: Convert to new editor when at least one selected row is classic and convertible; Move to trash; when Defaults-entitled, Apply preset. Live homogeneous albums: Move to trash; Apply preset when entitled (no bulk Convert). Live mixed: Move to trash; Apply preset is shown disabled when entitled (select galleries or albums only). Trash view: Restore and Delete permanently — no Apply preset, no Convert. Convert confirms before writes (classic settings backup, same shortcode). Uses listing destructive confirm with a count for trash / permanent delete. Not Clear trash (that wipes all deletable trash without selection).
_Avoid_: DataViews bulk-actions footer, Bulk Editor (listing) (that is per-gallery images), classic CPT bulk dropdown

**Clear trash (listing)**:
A listing toolbar action that permanently deletes every trashed gallery and album the current user can delete. Shown only when the Trash status segment is on and the trash count is greater than zero. Sits immediately after search as a destructive secondary control labeled Clear trash. ConfirmDialog uses the deletable count (“Permanently delete N items from the trash? This cannot be undone.”) and the verb Clear trash; busy until finished. Ignores search and column filters — those only change what the table lists. After success, the Trash segment stays on (survivors remain if any; button hides when the trash count is zero). Not listing selection. Not soft trash.
_Avoid_: Delete permanently (that is one row or listing selection), Empty Trash (WP core posts list label), listing bulk bar

**Listing dropdown**:
Retired name for the popover shell the listing row actions and New from preset used. Every menu on the Content page is now an admin-ui Menu: the ⋮ row actions, New from preset, Sort, the column filters, rows per page.
_Avoid_: MenuSelect, DataViews default row menu, `@wordpress/components` SelectControl

**Shortcode cell**:
The Shortcodes column control on a listing row: the primary embed shortcode with a copy affordance, and when more variants exist for that row, a menu to copy them. Same shortcode strings as the gallery editor; not a Pro-gated listing feature.
_Avoid_: Shortcode picker, ways to show this gallery, takeover shortcodes chrome (that is the gallery editor top bar)

**Listing row hover actions**:
The shortcuts in the reserved line under a listing row title, where they take the item count's place on hover or keyboard focus without moving the row. Live galleries: Edit / Quick Edit / Duplicate / Bulk Editor / Trash. Live albums: Edit / Quick Edit / Duplicate / Trash (no Bulk Editor). Without Pro, Save as preset (PRO pill) sits before Trash and opens the Presets section upsell. Trash rows: Restore / Delete permanently. No Apply preset here. Edit is the same path as listing row actions Edit (including Open gallery editor choice). Duplicate is the same action as in the ⋮ menu (same status, stay on listing); the hover label is the short verb Duplicate. Clicks and their confirm dialogs do not change **listing selection**. Hover and the ⋮ menu both stay beside listing selection; they are not mutually exclusive.
_Avoid_: Listing row preview (that is content, not actions), listing row actions (that is the ⋮ menu), Rename (title changes only via Quick edit), Quick edit (listing) (that is the inline panel), Apply preset (listing)

**Listing row actions**:
The ⋮ menu on a listing row. Live rows: Edit / Try the new editor / Convert to new editor (classic galleries always; classic albums only when Albums editor takeover is available) / Restore classic editor (Beta galleries with a classic settings backup only) / View on site, then Copy shortcode / Duplicate, then Apply preset when Defaults-entitled (not on trash), then Move to trash (destructive). Try the new editor runs Try the beta. Convert to new editor switches the same post in place (shortcode unchanged) and writes classic settings backup for galleries. Restore classic editor confirms, restores the backup into flat settings, clears `_modula_beta`, and deletes `modula_settings_v2`. Duplicate creates a copy with the same status as the source and stays on the listing. Trash rows: Restore and Delete permanently only. Move to trash and Delete permanently each require a ConfirmDialog before the request; trash Restore does not. Restore classic editor requires a ConfirmDialog. Listing selection is separate (checkboxes). No Export.
_Avoid_: Listing bulk bar (that is multi-row), WP list-table row actions (when you mean this menu alone), listing row hover actions, Quick edit (listing), Bulk Editor (listing), Export gallery

**Apply preset (listing)**:
Applying a Preset’s settings (and gallery sorting) to one or many live listing rows of the same type — galleries get gallery presets, albums get album presets. Same overwrite semantics as Apply preset in the gallery editor / Albums editor (v2 replace of grouped settings; images / album members untouched). Single-row: listing row actions only. Multi-row: listing bulk bar when Defaults-entitled. Modal: pick an existing Preset, then overwrite confirm. Best-effort across the selection; always toast with applied / failed counts (including zero applied or host/REST errors — never silent); clear listing selection and soft-refresh when any apply succeeded. Not on trash rows. Lite owns selection chrome; Pro Defaults injects this action, modal, and apply APIs (including album apply).
_Avoid_: Classic list-table Apply preset (orphaned by listing redirect), classic flat merge apply, Bulk Editor (listing), Save as preset

**Listing destructive confirm**:
The ConfirmDialog that follows Move to trash or Delete permanently from listing row actions, listing row hover actions, or the listing bulk bar, and Clear trash from the listing toolbar. The menu closes first when the source was a menu. Soft trash asks a short type-aware question (bulk uses the selection count); permanent delete names the row or the count and warns it cannot be undone; Clear trash uses the trash count and warns it cannot be undone. Buttons are Cancel plus the same action verb as the control. The dialog stays open with confirm busy until the request finishes; Escape and outside click cancel. Restore never uses this dialog.
_Avoid_: Quick edit confirm, Apply preset overwrite confirm (that is the Preset apply step), Editor choice modal

**View on site (listing)**:
A listing row action (eye icon) for a published gallery or album. When Standalone is not entitled, it stays visible with a Pro badge and opens the Standalone upsell instead of the permalink. When Standalone is entitled, no Pro badge; it opens the public permalink.
_Avoid_: Standalone (that is the Pro product), preview Open gallery (that is Open gallery editor choice), editor permalink (that is the editable slug under the title)

**Quick edit (listing)**:
Inline panel that opens under a listing row for title, status (`publish` | `draft` | `private`), and slug. One at a time. Escape or Cancel closes it without asking and returns focus to Quick Edit; a save in flight keeps it open. No publication date. Galleries and albums. Not password. Not WordPress core Quick Edit on `edit.php`. Not a separate Rename action — title is edited here.
_Avoid_: Core Quick Edit, listing row actions, listing row hover actions, password hint (display-only under Status)

**Bulk Editor (listing)**:
A per-gallery hover (and entitled) action that opens the Pro classic Bulk Editor for that gallery’s images only (title, caption, alt, filters, delete). Classic and Beta galleries. Hidden when Pro Bulk Editor is not entitled. Never on albums. Not multi-select of listing rows. Distinct from gallery-editor bulk edit inside the takeover. The Bulk Editor is one admin-ui Dialog in its own `AdminUiRoot` on every screen that opens it (this action, the classic edit screen, the classic list row action): the images as an admin-ui Table with selection, filters as chips with “+ Add”, the caption in the classic editor only while edited, deletes behind a ConfirmDialog and results as a Toast.
_Avoid_: Bulk edit (gallery editor), multi-row listing bulk, Quick edit (listing), album Bulk Editor (there is none)

**Editor permalink**:
The classic-style slug control for a gallery or album in takeover: site prefix, editable `post_name`, and view when published. Same fields Quick edit (listing) can change. Not currently shown in the gallery editor or Albums editor; listing covers slug and view until remounted.
_Avoid_: View on site (listing), deeplink custom link name, standalone permalink shortcode row

**Editor document status**:
The publish status control in the gallery editor or Albums editor takeover topbar: `publish` | `draft` | `private`. Same statuses Quick edit (listing) can set. Shown once in topbar chrome, not in the settings panel and not repeated under every settings category (Layout, Lightbox, …).
_Avoid_: SHOW filter (that only filters the listing), password hint, save status (that is dirty/saving chrome)

**Album grouped settings**:
The v2 nested settings document for an album: what the albums editor form edits and PHP persists. The layout choice is **album type**. Not grouped settings (that is a gallery).
_Avoid_: Grouped settings (that is a gallery), album config, general.type (gallery type)

**Album type**:
The persisted layout choice on an album (`general.albumType`). `grid` is CSS/display-grid columns on the albums editor canvas; `custom-grid` is album member span plus album member cell on that canvas; `slider` is the slider layout. Not a gallery type — album `grid` is not masonry. Product names come from the albums schema option labels (Grid, Custom grid, Slider).
_Avoid_: Gallery type, general.type

**Gallery type**:
The persisted layout choice on a gallery (`general.type`). The product name is the gallery schema option label (`grid` is Masonry). Not listing row type (gallery vs album) and not album type.
_Avoid_: layout (when you mean this choice), Grid (as the name of masonry), masonry (as the stored slug — that is `grid`)

**Album members document**:
The v2 nested document for an album’s album members. The albums editor edits it; PHP syncs it to classic `modula-album-galleries` so the shortcode and listing keep working. Album member span and album member cell are part of that member shape; the visitor album does not read the cell. Stored documents carry a storage `version`; a document without one was written by an older version and yields to the classic list (ADR 0047).
_Avoid_: Grouped settings, album grouped settings, membership

**Settings-editor preview**:
The live gallery canvas inside the gallery editor. It mounts the same shared `Gallery` as the visitor gallery; visitor chrome is off. See ADR 0006. Not the albums editor canvas.
_Avoid_: Backend, admin gallery, metabox preview (when you mean this canvas), albums editor canvas, previewer

**Visitor gallery**:
The public gallery on the site, mounted from a shortcode (`frontend-gallery`).
_Avoid_: Frontend (ambiguous with CSS/JS bundles)

**Builder preview**:
A gallery shown inside a page builder's editing canvas (Divi Visual Builder, Gutenberg, Elementor) while the page is edited. Its layout matches the visitor gallery, so the author sees what visitors will get. Filter bar and pagination show for layout; lightbox and link clicks stay off so a click selects the builder module. The visitor edit gallery link is hidden. Not the settings-editor preview.
_Avoid_: Page builder preview, preview (alone), backend preview

**Divi module**:
The single "Modula Gallery" module an author adds in the Divi builder. On Divi 4 a page stores it as the `modula_gallery` shortcode; on Divi 5 as the native `modula/divi-gallery` module. Authors see one module on either Divi version and never redo a page when the site moves to Divi 5.
_Avoid_: Divi block, Divi 4 module / Divi 5 module (as two products), legacy module

**Divi conversion**:
Divi's own rewrite of a page's Divi 4 content into Divi 5 content. For a Modula page it turns the `modula_gallery` shortcode into the native Divi module with the same gallery and module settings, so the compatibility-mode notice never shows. Runs when Divi opens or migrates the page; the author does nothing. It also upgrades a Modula module that Divi 5 had kept in its legacy wrapper (a compatibility-mode save or a Migrator run before the native module existed).
_Avoid_: Migration (when you mean this rewrite), manual upgrade, compatibility mode (that is what conversion removes)

**Same-page classic and Beta**:
A visitor page that includes both a classic gallery shortcode and a Beta gallery shortcode. Allowed for gradual migration at layout-paint quality; lightbox and Compatible Pro visitor chrome on that page are best-effort (ADR 0033).
_Avoid_: Visitor mix error (retired shortcode gate), Mixed-stack listing notice (retired “cannot share a page” banner), mixed-stack as a product prohibition

**Visitor-readable gallery**:
A `modula-gallery` the current request is allowed to expose on the front end: `post_status` is `publish`, or the current user can `read_post` for that gallery. Governs the visitor shortcode and social share meta. Not REST bootstrap access (that stays `edit_post`). Not Password Protect. When the gallery exists but is not visitor-readable, shortcodes return a specific unpublished message (`This gallery is not published.`), not “Gallery not found.”
_Avoid_: Publicly viewable, publicly readable, can show gallery (ambiguous with REST / Pro password)

**Visitor chrome**:
Filter bar, pagination controls, lightbox, and Image Guardian on the visitor gallery. Hidden in the settings-editor preview.
_Avoid_: Frontend UI, backend extras, visitor edit gallery link (editors only; not chrome for visitors)

**Visitor edit gallery link**:
Logged-in admin affordance on the visitor gallery: the “Edit gallery” link (`post-edit-link`) to that gallery’s admin edit screen. Shown above and below the gallery when the viewer can edit it. Not visitor chrome. Hidden in the settings-editor preview. Not on albums.
_Avoid_: Edit Gallery button, Gutenberg Edit gallery control, visitor chrome

**Theme-inherited visitor controls**:
Beta setting: when on, Modula does not paint opinionated skins on pagination controls and filter-bar controls so the active theme can style them. Layout/position chrome and user-set control colors still apply. Default on for newly created Beta galleries; existing galleries keep plugin paint until enabled. Classic stack out of scope.
_Avoid_: Unstyled controls (implies no layout), remove all Modula CSS, classic Load more theme inherit

**Modula comment**:
A WordPress comment of type `modula_comment` on a gallery, tied to a gallery item. It shows in the visitor lightbox, not on the attachment page.
_Avoid_: comments through Modula, WordPress comment (core comments on posts, pages, or attachments)

**Guest comment**:
A Modula comment from a visitor who is not logged in. Allowed when WordPress does not require registration to comment.
_Avoid_: anonymous REST comment (that is the transport), unauthenticated spam

**Display context**:
Whether the shared runtime is the visitor gallery or the settings-editor preview (`settings-editor-preview`). See ADR 0006.
_Avoid_: Mode, environment, backend flag

**Grouped settings**:
The v2 nested settings document for a gallery: what the gallery editor form edits and PHP persists. Source of truth for that gallery’s settings.
_Avoid_: Config, flat settings, jsConfig (legacy Pro keys are an input to deriving gallery config)

**Gallery alignment**:
Horizontal placement of a Beta gallery when its width is less than the content area: Left, Center, or Right. Authored with gallery width in the Layout size group (Width on one row, Alignment on the row below in the same composite — not crushed onto one horizontal rail). Default Center (including when the key is missing on existing Beta galleries). Gutenberg / shortcode `align*` wins when set; otherwise gallery alignment applies. Classic (non-Beta) galleries are unchanged.
_Avoid_: Block alignment alone (that is the shortcode/block attribute), text alignment, image alignment (tile focal / last-row justify)

**Play icon**:
The mark on a gallery tile or Video player that tells visitors the media is a video (show, colour, size, icon choice, optional custom image). Author-facing name is Play icon — not badge. On Beta Video galleries these controls sit flat on the Video hub when show is on; other gallery types keep them in a Play icon drill.
_Avoid_: Play badge, badge (for this mark), video badge

**Video gallery max-height**:
A max-height **cap** on the Beta Video gallery wrap (main player + playlist), not a fixed height. Default `100vh`; author can use `vh` or `px`. Authored in Layout below the Width & alignment composite when the gallery type is Video — not on the Video hub and not inside that composite title. With playlist below, the main player stays ~16:9 under the cap; when the composition would exceed the cap the player shrinks so the playlist stays in the viewport without page scroll. Classic video gallery unchanged.
_Avoid_: general.height (Classic tiles / polaroid minimum height), fixed video height, lightbox size

**Video playlist chrome**:
Beta Video playlist overflow UX: scrollbar hidden by default; when hidden, drag-to-scroll is always on (no separate drag toggle); when the scrollbar is shown, drag is off. Classic video playlist unchanged.
_Avoid_: Lightbox scrollbar, slider drag

**Classic hover effect**:
A single named hover look on gallery items (`pufrobo`, `lily`, `none`, …). Classic visitor applies it as one effect; slot paint (title / caption / social) follows that name. Not the Hover Effect Builder.
_Avoid_: Hover preset (that is a Hover Effect Builder starting template), hover builder, effect CSS class name alone

**Hover Effect Builder**:
The composable Beta hover model: card treatment, overlay, and per-slot visibility, enter motion, timing, and position. Edited in the gallery editor; visitor chrome follows it when present. Not a pixel port of a classic hover effect.
_Avoid_: Classic hover effect, hover effect (ambiguous), effect slug

**Hover card treatment**:
How Hover Effect Builder paints the item media on hover: `none`, `zoom`, `lift`, or `grayscale`. Stored on the builder document; visitor chrome follows the class `modula-hover-card--{treatment}`.
_Avoid_: Zoom on hover (that is the product name for the zoom treatment control), enableZoom

**Hover graphic element**:
A shape Hover Effect Builder draws over the item media: `none`, Frame (`frame`), Diamond (`diamond`) or Corner frame (`corner-frame`). Corner frame is a solid frame that slides over the image edges from two opposite corners, thin along the top and left, thick along the right and bottom; it takes the Dim color while Darken on hover is on. Stored on the builder document as `graphicElement`, shown on hover or always (`graphicVisibility`); visitor chrome follows the class `modula-hover-graphic--{id}`. A graphic element has no colour or size option.
_Avoid_: Hover frame (ambiguous between Frame and Corner frame), border, overlay

**Zoom on hover**:
Soft scale of the gallery-item image on pointer hover — the Hover card treatment value `zoom`. Controlled from Interact → On Hover in the gallery editor (Lite core). Not lightbox magnify and not the Modula ZOOM add-on.
_Avoid_: enableZoom, Zoom options, lightbox zoom, Modula ZOOM

**Modula ZOOM**:
The optional add-on that magnifies inside the lightbox (window / lens / inner, tint, motion). Gated by `zoom.enableZoom` and edited under Lightbox when entitled. Not Zoom on hover on the gallery wall.
_Avoid_: Zoom on hover, Hover card treatment, lightbox.zoom (that is the built-in Fancybox toolbar zoom)

**Hover effect family**:
A bucket of classic hover effect names that share one approximate Hover Effect Builder starting point when a gallery moves to Beta. Approximate means editable starting point, not visual parity. Terry is the exception: its family (`corner-frame`) is the Corner frame hover choice itself, so a classic gallery with Terry moves to that choice and not to its own (`custom`) hover.
_Avoid_: Hover preset (UI templates inside the builder), 1:1 effect map

**Gallery config**:
The runtime projection layouts and visitor chrome read. Derived from grouped settings plus runtime extras (preview viewport, gallery id, licenses); not a second copy in the database. See ADR 0009.
_Avoid_: Flat config (as the name of the concept), dual-write, settings

**Grouped field write**:
Changing one field in grouped settings (gallery editor) or album grouped settings (albums editor): coerce the value, set it on the form, and apply any couplings that belong with that field’s path.
_Avoid_: Side effects (as the name of the write), settings mutation, setFieldValue (the form primitive alone)

**Layout registry**:
The single source of which React layout component belongs to each **gallery type** — lazy loaders for the visitor gallery, sync components for the settings-editor preview. Not the product-name map (that is schema option labels).
_Avoid_: Layout map, LAYOUT_LOADERS, eager layouts map (as the name of the concept)

**Layout policy**:
What a gallery type (from grouped settings) may offer in the gallery editor and the settings-editor preview: capabilities (filters, pagination, lightbox, hover, image focus, captions, guardian) plus a few derived values (width clamp, tile aspect, fit-grid align, polaroid defaults). Not which React layout to mount.
_Avoid_: Layout registry (that is the component map), type flags, layout map

**Dim images with overlay**:
The Parallax Masonry dimming layer over the photo wall. Its dim color is gated on this toggle. Not Hover Effect Builder dim overlay.
_Avoid_: Hover dim overlay, tile overlay

**Caption on the overlay**:
Optional gallery-level text centered on the Parallax Masonry photo wall. Independent of Dim images with overlay. Not a gallery item caption and not the Captions category.
_Avoid_: Center caption, photo-wall title, attachment caption

**Preview store factory**:
The settings-editor preview store entry: create from bootstrap + grouped settings + viewport, and update settings/viewport on an existing store without replacing the preview catalog.
_Avoid_: createGalleryStore as the preview entry (that is visitor/runtime), buildPreloadedState as a public preview operation, previewAdapter

**Preview catalog commit**:
Writing a core list of gallery items into the settings-editor preview store — preview catalog, originalItems, and pagination totals. Does not persist, patch the bootstrap query, or merge embedded rows from a refetch.
_Avoid_: setItems (the slice primitive), applyCoreItemsToPreviewStore as the public name, hydrate-from-bootstrap

**Lightbox open facade**:
The modern (beta) entry surface for binding, opening, closing, and querying a gallery lightbox, with first-use loading, retry of the selected action, and cancellation on close or destruction. Visitor galleries, Showcase, and the settings-editor lightbox preview share its settings and session behavior; legacy jQuery Fancybox is a separate stack.
_Avoid_: Fancybox, lightboxOpts, openModulaLightbox (as the name of the concept), Showcase clickBehavior (as the product path for click mode)

**Lightbox CSS host**:
The class that scopes modern Fancybox vendor CSS as an ancestor: `.modula-best-grid-gallery` on the front `body` (and on the settings-editor lightbox preview wrap). Same host idea as classic prefixed `fancybox.css`. Not the gallery root.
_Avoid_: Gallery root `.modula` as Fancybox ancestor, assuming the body class alone styles an unprefixed sheet

**Lightbox instance class**:
The Modula-owned class on the modern visitor lightbox container (`.modula-fancybox-container`), distinct from the shared Fancybox vendor container class. Used for open-state overrides when other plugins style `.fancybox__container` (e.g. opacity). Complements the lightbox CSS host; does not replace it.
_Avoid_: Nesting under `.modula` gallery root (lightbox mounts outside it), Fancybox 5 `aria-hidden` hide contract as the modern coexistence story, classic `fancybox.css` prefix alone as the modern fix

**Item-tile view model**:
The single data entry (`getItemTileViewModel` / `getGalleryItemViewModel`) that turns a raw gallery item + gallery config into a ready render model for thin hosts (GalleryItem, SliderItem, StoryItem) and for Showcase’s strip. Prep and image math stay behind it; Markup stays a separate presentational step.
_Avoid_: prepareItemData (as the layout-facing API), ready item, tile props bag

**Public gallery-shared interface**:
The three legal import entry points for apps outside `gallery-shared`: `gallery-shared/loader` (visitor detection and deeplink parsing), `gallery-shared/runtime` (visitor gallery bootstrap) and `gallery-shared/preview` (settings-editor preview: canvas mount, preview store factory, preview catalog commit, layout policy, custom-grid layout math). The albums editor may import `gallery-shared/preview` for layout policy and custom-grid layout math on the authoring canvas; it does not mount a settings-editor preview or the shared Gallery. Deep paths under the folder are internal. See ADR 0007 and ADR 0017.
_Avoid_: gallery-shared/utils/\* (as a public API), store slice actions as the preview interface, importing every file under the alias, mounting CustomGridLayout on album members

**Folder import**:
Path-based Add New that brings image files from a server directory into the Media Library and the gallery (From Folder in the gallery editor). Distinct from picking an existing attachment in the Media Library and from **ingest** (remote object → attachment).
_Avoid_: From Folder (UI label only), filesystem import (vague), Media folder (organizer), library offload

**Folder import browse root**:
The server directory the folder browser is allowed to list for Folder import. Default is a dedicated staging subdirectory under uploads (not the whole uploads tree); filter-overridable. Listing also omits paths that resolve to attachments the current user cannot edit or delete.
_Avoid_: uploads basedir (too wide), folderBrowseRoot (implementation), Media folder

**Delete after import**:
Optional Folder import behavior: after a successful Media Library sideload, remove the source filesystem file when the user requested it and is authorized (attachment-mapped paths need the matching attachment capability; unregistered orphans under uploads may still be removed).
_Avoid_: delete_files (request flag), media_handle_sideload tmp_name (implementation), trash attachment

**Media folder**:
A virtual folder that groups foldable objects. It has a **folder residence**: local, or on a storage connection (backed by a remote prefix). It does not create local filesystem directories. Attachment URLs still follow storage rewrite after ingest or library offload, not the folder row.
_Avoid_: Folder (that is Folder import / From Folder), category, directory, library folder, bucket (that is the storage connection)

**Folder residence**:
Where a media folder lives: local WordPress, or a storage connection as a remote prefix. Exclusive — one or the other. The organizer tree shows the row under the media-folder list or under that connection.
_Avoid_: Offload connection, location (that is media folder location: which folder an object belongs to), path, hybrid local+cloud folder

**Foldable object**:
An attachment or a registered post/CPT (or plugin row, when enabled) that can be assigned to media folders and collections.
_Avoid_: Media file (too narrow once CPTs are included), library item, gallery item (that is a tile in a gallery)

**Uncategorized**:
The empty membership state: a foldable object with no media folder assignment. Deleting a media folder returns its objects here; it does not delete the objects. Collections are unrelated.
_Avoid_: Trash, unassigned folder (as a real media folder row), Uncategorised (spelling)

**Collection**:
A coloured label on foldable objects for cross-cutting organization. An object has 0..1 media folder location and 0..N collections. A collection is not a media folder: no nesting, no folder residence, no storage prefix. Deleting a collection removes only that label.
_Avoid_: Multi-folder filing, tag (too generic), category, album (Modula CPT)

**Folders workspace**:
The dedicated wp-admin app for organizing foldable objects (own shell: views, grid/list, discovery). Distinct from the Media Library sidebar and media modal folder column, which stay available wherever WordPress picks media.
_Avoid_: Filorium clone, Media Library replacement, upload.php takeover only

**Folders entitlement**:
Host-gated unlock of paid folders features (Collections, colors, discovery, ZIP, etc.), passed into `wpchill-folders` the same way storage is — typically Compatible Pro. Not a separate Folders Pro plugin.
_Avoid_: Filorium Pro, wpchill-folders Pro, Lite lock inside the library without a host flag

**Favorite**:
A per-site star on a foldable object for quick access in the Folders workspace. Shared for everyone on the site (not a private per-user pin). Not a media folder and not a collection.
_Avoid_: Bookmark, pin, startup view

**Attachment usage**:
Known references to an attachment in post and page content and featured images, maintained as content is saved. Shown as a count before delete; Empty Trash must not permanently remove attachments that still have known usage. Not a guarantee for theme, widget, or third-party option references.
_Avoid_: Used-in panel (that is the Pro UI on top of this index), dependency scan, media health

**Folders importer**:
A one-way read of another media-folder plugin’s tree into media folders and memberships, without changing the source plugin’s data. Wave 1 targets FileBird, HappyFiles, and Real Media Library.
_Avoid_: Folder import (filesystem → Media Library), Folder offload, sync

**Startup view**:
The All, Uncategorized, or media folder restored when that user opens the Media Library (`upload.php`) in this browser. It is last selected, not a pinned default. If that media folder no longer exists, All. The media modal does not restore it.
_Avoid_: Startup folder (FileBird), default folder, pin

**Media folder count**:
How many foldable objects sit in that view: direct membership for a media folder, every foldable object for All, none assigned for Uncategorized. Not descendants.
_Avoid_: Folder counter, include children, file count (too narrow once CPTs exist)

**Tree search**:
Filtering the media folder tree by name in the sidebar. A match nested under a non-match still shows the ancestor media folders. Not the Media Library attachment search.
_Avoid_: Folder search, media search

**Media folder location**:
Which media folder a foldable object belongs to, shown and changeable from attachment details (media modal and attachment edit). Empty means Uncategorized. Exclusive — one media folder or none; collections are separate.
_Avoid_: File location (FileBird), path, directory, filesystem location, multi-folder filing

**Source group**:
A root in the organizer sidebar: All, Uncategorized, the media folder tree, and each storage connection.
_Avoid_: Cloud drive, bucket root (implementation), library section

**Storage connection**:
A configured external store (S3 or S3-compatible) that paints one source group. It is a container (bucket root), not a media folder. Bytes live on the provider; WordPress still has attachments after ingest.
_Avoid_: Offload plugin (the WP Offload Media product), CDN (that is SpeedUp), media folder, offload connection

**Remote prefix**:
An S3-style key prefix under a storage connection. A media folder with storage residence is backed by one. A prefix with no media folder is an **unmanaged prefix** and still appears in that connection’s live listing.
_Avoid_: Directory, bucket folder, media folder (that is the organizer row)

**Unmanaged prefix**:
A remote prefix listed live under a storage connection that has no media folder yet. Browsing it does not create a media folder or attachments.
_Avoid_: Imported folder, synced folder, media folder

**Folder offload**:
Moving a local media folder’s residence onto a storage connection, including descendant media folders, and copying those members onto the connection under matching nested prefixes.
_Avoid_: Offload this view as bytes-only (on a media folder that is the same action), Offload selection / Offload entire library (those copy attachments only), offload transfer (new upload into a prefix), ingest, cloud delete of a prefix

**Folder onload**:
Moving an offloaded media folder’s residence back to local WordPress, including descendant media folders, and downloading those members’ originals into WordPress uploads.
_Avoid_: Un-offload as a second concept, sync back, ingest, Offload this view

**Folder transfer**:
The in-progress stretch after a folder offload, folder onload, or entire-library offload is queued: residence (when it changes) is already the destination, members are still copying, the affected rows are locked. One transfer at a time; cancel stops the rest without rollback.
_Avoid_: Browser batch (that is Offload selection), sync, migration, Action Scheduler (how it runs)

**Add as media folder**:
An explicit action on an unmanaged prefix that creates a media folder with storage residence on that prefix. It does not ingest keys and does not run on browse.
_Avoid_: Sync, import folder, auto-create on list

**Ingest**:
Creating a WordPress attachment (metadata plus provider map, no local file required) from a remote object when it is used in WordPress.
_Avoid_: Folder import (filesystem path → Media Library), sideload, sync (ambiguous with bound gallery)

**Uningest**:
The inverse of ingest: the WordPress attachment and provider map go away; the remote object stays on the storage connection.
_Avoid_: Remove from WordPress (UI label), detach, un-offload, trash

**Cloud delete**:
Removing an ingested attachment’s remote object (including size keys) and the WordPress attachment together. Deleting a media folder never does this to a prefix.
_Avoid_: Uningest (that leaves the object), Delete from bucket (UI label), prefix wipe

**Bind target**:
A media folder (any folder residence) or an unmanaged prefix that a bound gallery is bound to.
_Avoid_: Source (that is the source group), location, folder

**Bound gallery**:
A Beta gallery whose image tiles follow a bind target. Title, alt, and caption stay on the attachment; order, spans, content blocks, and other tile chrome stay on the gallery. New objects on the bind target become tiles; removing a tile is a bound-gallery exclusion. In the gallery editor (Pro chrome): bound gallery badge; attachment add paths, canvas file drop, and Replace are off; primary Add new opens a content block; caret still offers content block, video, video playlist, Instagram, and Content Galleries. v1 does not change or clear the bind target from the editor; create stays on the Media Library organizer row action.
_Avoid_: FileBird Gallery (no Modula CPT), snapshot gallery, live folder (vague), classic gallery (bound gallery is Beta-only), synced gallery

**Bound gallery badge**:
Top-bar chrome on a bound gallery in the gallery editor: label Bound to {bind target name}, bind-target type, and Open in Media Library. Opens a popover that also hosts the hidden-from-gallery list. If the bind target is missing: Bound target missing, no Open link. Compatible Pro: live. Without Compatible Pro: locked + upsell; derive-merge and exclusions still apply.
_Avoid_: Bound banner, sync indicator, folder chip, unbind control (out of v1), listing row badge (out of v1)

**Bound-gallery exclusion**:
A per-gallery hide of an image that still exists on the bind target. It does not unassign a media folder or delete a remote object. In the gallery editor the action label is **Hide from this gallery** (not Remove). Hidden tiles are managed in a Pro **hidden-from-gallery** list with Restore.
_Avoid_: Remove from gallery (ambiguous with delete; unbound galleries still say Remove), unassign, trash, block sync

**Hidden-from-gallery list**:
Pro gallery-editor surface listing bound-gallery exclusions for this gallery, with Restore (clears that exclusion). Not the Media Library, not Uncategorized.
_Avoid_: Hidden folder, exclusion manager (jargon), trash

**Attachment text**:
Title, alt, and caption on the attachment. Shared by every gallery that uses that file. The caption is the Media Library Caption; a Beta gallery row keeps a cached copy that it shows only while Caption is empty (a **row-only caption**). Every Beta gallery editor save (settings, items, order) moves row-only captions into the empty Caption; a non-empty Caption is never overwritten and the Description is never written.
_Avoid_: Per-gallery caption, item description (the cached `modula-images` copy)

**Gallery item file URL**:
The public address of a gallery item's attachment bytes. It belongs to the attachment, same as attachment text: every gallery that uses that file sees the current address after library offload or folder offload.
_Avoid_: url on the gallery item, src as stored identity, cached attachment URL (the `modula-images` copy)

**Offload transfer**:
The first-party upload path from the browser to a storage connection. Not WordPress `media_handle_upload`. After upload, WordPress may use a temp file to generate and push image sizes, then delete the temp.
_Avoid_: WP upload, From Folder, SpeedUp

**Library offload**:
Copying attachments that already exist in the Media Library onto a storage connection (button in the organizer). Distinct from offload transfer (new files) and from ingest (remote key → attachment).
_Avoid_: Sync, migrate, import from bucket (that is ingest of keys not yet in WordPress)

**Modula Settings**:
The site-wide Modula admin settings screen (menu Settings / `page=modula`). Not per-gallery or per-album configuration.
_Avoid_: Settings panel (editor chrome), Grouped settings, Album grouped settings, troubleshooting options (legacy misc toggles)

**Settings group**:
A heading in the Modula Settings navigation that gathers settings sections (General; Pro may add Store). Not itself a destination.
_Avoid_: Main tab, tab

**Settings section**:
One destination in the Modula Settings navigation, with its own address (Galleries, Performance, Protection, AI, Roles, Connections, Email, Migrate, Diagnostics; License, which Compatible Pro adds). Belongs to exactly one settings group.
_Avoid_: Tab, subtab, page

**Settings card**:
A titled block of related settings inside a settings section (Standalone pages, Image licensing, Smart Captions…). Lite or Pro may own it; in Lite a Pro-owned card shows locked.
_Avoid_: Subtab, panel (that is editor chrome), box

**Modula AI**:
The feature that writes image text (alt text, titles, captions) with its own Modula AI API key. Its settings card in the AI settings section is labelled “Smart Captions”. Unrelated to AI Connect and to Direct MCP connections.
_Avoid_: Smart Captions (UI label only), ImageSEO, AI Connect

**Diagnostics**:
The Modula Settings section (labelled “Debug” in the navigation) that hosts Modula Debug Log controls: enable toggle, status (active until, size), Download, and Clear. Not the legacy troubleshooting misc toggles.
_Avoid_: Debug tab (unless used as synonym in UI copy), Troubleshooting, Site Health

**Modula Debug Log**:
A site-wide, support-facing record of instrumented Modula failures and errors, enabled from Diagnostics. Owned by Lite; Pro may add channels. Stored as a protected uploads file (JSON Lines), downloaded only via authenticated admin actions — not WordPress core `debug.log`, Site Health, or AI optimizer debug options. Default off; auto-disables after a fixed window but keeps the file until Clear; size-capped with truncate. No clipboard Copy in v1. Browser JS capture is out of v1.
_Avoid_: WP_DEBUG log, troubleshooting, Site Health, AI debug, console.log

**Debug log entry**:
One JSON Lines object in the Modula Debug Log: timestamp, level, channel, message, and optional technical context (ids, route, error code) — never raw request bodies, tokens, or passwords. v1 writes only failures on core channels (REST settings, gallery/album persist, shortcode/bootstrap PHP), not success breadcrumbs or full request traces. Album persist failures are written by Compatible Pro through the same Lite service (`album.persist`).
_Avoid_: Log line (vague), telemetry event, Site Health field
