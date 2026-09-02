# Modula gallery

WordPress gallery product: one shared gallery runtime mounted from two hosts — the gallery editor in wp-admin, and the visitor gallery from a shortcode.

## Language

**Gallery item**:
A real tile in a gallery: image, video, content block, or shortcode.
_Avoid_: Photo (too narrow), row (ambiguous with store index)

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
A gallery opted into the modern stack for itself only: gallery editor in wp-admin and visitor gallery on its shortcode. Not a site-wide setting.
_Avoid_: v2 gallery (that is grouped settings), modern beta option (removed site-wide toggle), touched gallery (one-time migration probe, not the runtime gate)

**Try the beta**:
A listing action that duplicates a classic gallery, marks the copy as a Beta gallery, and opens the gallery editor on the copy. The original stays classic.
_Avoid_: Convert to beta (that is in-place), migrate, touch

**Convert to beta**:
A listing action that opts a classic gallery into being a Beta gallery in place. Same gallery, same shortcode; settings are unchanged — the adapter already projects them.
_Avoid_: Try the beta (that is a duplicate), migrate (the one-shot last-writer probe), touch, remake

**Gallery editor**:
The React app that loads in wp-admin when you open a Beta gallery (`gallery-editor`).
_Avoid_: Backend, WP backend (wp-admin is the host; this is the editor app)

**Classic gallery editor**:
The wp-admin gallery screen for a gallery that is not a Beta gallery: metaboxes and Backbone grid, no React takeover.
_Avoid_: Backend, old editor, v1 editor, gallery editor (that is the React app)

**Albums editor**:
The Pro React app that loads in wp-admin when you open an album. Milestone 1 is a settings shell plus a placeholder canvas; it is not a settings-editor preview.
_Avoid_: Gallery editor, album preview (when you mean the placeholder), gallery listing (that is the list of galleries and albums)

**Preset**:
A saved gallery or album settings template (CPT). Gallery presets and album presets are the product formerly called Defaults; the label is Presets. Persistence stays the CPT. There is no dedicated new presets editor — classic CPT list/edit is the presets admin. Until a later product decision removes them, the Modula sidebar shows temporary **Gallery presets (legacy)** / **Album presets (legacy)** entries (CPT when Defaults is installed; Lite upsells otherwise). “(legacy)” is menu discovery only, not the list screen title. Proofing is not a sidebar item.
_Avoid_: Defaults (old product name; fine as internal/code names), default gallery (ambiguous with create defaults)

**Editor appearance preference**:
The stored choice for gallery editor and albums editor chrome: light, dark, or system. One preference, shared by both editors. System is the OS color scheme at load. Not a gallery setting, not the visitor gallery, not a WordPress admin color scheme.
_Avoid_: Mode, theme, color scheme (that is WP admin), dark mode (that is resolved editor appearance)

**Resolved editor appearance**:
Light or dark — what the gallery editor and albums editor paint. Derived from the editor appearance preference; system becomes the OS scheme at load. If the OS changes while the editor is open, the next load picks it up.
_Avoid_: Preference (that is the stored choice), system (system is never painted), mode

**Gallery listing**:
The React app that replaces the wp-admin posts list for Modula. Lite owns all of it: mount, REST index, DataViews UI. It is not a Pro-gated product. A listing row is a gallery or an album; **listing row badges** on the title (Beta, proofing, in an album) and a **password hint** under Status are visual of data that already exists, not listing features to unlock. Classic and Beta galleries both appear. The WordPress list table is not kept as a fallback.
_Avoid_: WP list table, All galleries screen, dashboard, library, gallery editor (that is the edit takeover), gallery-listing-ai (that is the AI column widget on the old list), Pro listing app (there is none)

**Listing row badge**:
A pill beside the gallery or album title on a listing row: Beta, Proofing (green, with icon), or In Album. Rendered only when the listing document flag is true. Not a table column.
_Avoid_: Status badge (status is its own column), password badge (password is a hint under Status)

**Password hint**:
The second line under Status on a listing row when the post has a password: lock icon + label “Password”. Aligns under the status dot, not beside the title.
_Avoid_: Password protected (UI copy), password badge, Password protected column

**Listing row**:
One gallery or one album as it appears on the gallery listing. The **Items** column shows photo, video, or nested-gallery counts (`12 photos`, `12 photos 2 videos`, `3 galleries`) — not a separate Videos column.
_Avoid_: Collection, library item, photo (a row is not a gallery item)

**Listing header**:
The page chrome above the listing toolbar: title “Galleries”, library counts, and New gallery / New album. Uses WordPress `@wordpress/components` buttons (primary + secondary), not shared-ui chrome on wp-admin links.
_Avoid_: Table header (that is thead), DataViews toolbar

**Listing toolbar**:
The search, status, and sort controls above the table (custom chrome over DataViews). Not the table column header row.
_Avoid_: Table header, listing header (that is title + New buttons)

**Shortcode cell**:
The Shortcodes column control on a listing row: the primary embed shortcode with a copy affordance, and when more variants exist for that row, a menu to copy them. Same shortcode strings as the gallery editor; not a Pro-gated listing feature.
_Avoid_: Shortcode picker, ways to show this gallery, takeover shortcodes chrome (that is the gallery editor top bar)

**Listing row actions**:
The ⋮ menu on a listing row. Live rows: Edit / Quick edit / View on site, then Copy shortcode / Duplicate / Export, then Move to trash (destructive). Trash rows: Restore and Delete permanently only. No checkbox selection or bulk actions. Quick edit and Export may appear as visible stubs (click no-op) until those products exist.
_Avoid_: Bulk actions, WP list-table row actions, DataViews default plain menu (when you mean the mockup chrome)

**Quick edit (listing)**:
A listing row actions item for inline name / status / password. Stub IA on the gallery listing until a real editor ships; not WordPress core Quick Edit on `edit.php`.
_Avoid_: Core Quick Edit, DataForm (until that is the implementation)

**Album grouped settings**:
The v2 nested settings document for an album: what the albums editor form edits and PHP persists. The layout choice is `general.albumType` (`grid` or `custom-grid`), not a gallery type.
_Avoid_: Grouped settings (that is a gallery), album config, general.type (gallery type)

**Settings-editor preview**:
The live gallery canvas inside the gallery editor. It mounts the same shared `Gallery` as the visitor gallery; visitor chrome is off. See ADR 0006.
_Avoid_: Backend, admin gallery, metabox preview (when you mean this canvas), albums-editor placeholder

**Visitor gallery**:
The public gallery on the site, mounted from a shortcode (`frontend-gallery`).
_Avoid_: Frontend (ambiguous with CSS/JS bundles)

**Visitor chrome**:
Filter bar, pagination controls, lightbox, and Image Guardian on the visitor gallery. Hidden in the settings-editor preview.
_Avoid_: Frontend UI, backend extras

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

**Gallery config**:
The runtime projection layouts and visitor chrome read. Derived from grouped settings plus runtime extras (preview viewport, gallery id, licenses); not a second copy in the database. See ADR 0009.
_Avoid_: Flat config (as the name of the concept), dual-write, settings

**Grouped field write**:
Changing one field in grouped settings (gallery editor) or album grouped settings (albums editor): coerce the value, set it on the form, and apply any couplings that belong with that field’s path.
_Avoid_: Side effects (as the name of the write), settings mutation, setFieldValue (the form primitive alone)

**Layout registry**:
The single source of which React layout component belongs to each gallery type — lazy loaders for the visitor gallery, sync components for the settings-editor preview.
_Avoid_: Layout map, LAYOUT_LOADERS, eager layouts map (as the name of the concept)

**Layout policy**:
What a gallery type (from grouped settings) may offer in the gallery editor and the settings-editor preview: capabilities (filters, pagination, lightbox, hover, image focus, captions, guardian) plus a few derived values (width clamp, tile aspect, fit-grid align, polaroid defaults). Not which React layout to mount.
_Avoid_: Layout registry (that is the component map), type flags, layout map

**Preview store factory**:
The settings-editor preview store entry: create from bootstrap + grouped settings + viewport, and update settings/viewport on an existing store without replacing the preview catalog.
_Avoid_: createGalleryStore as the preview entry (that is visitor/runtime), buildPreloadedState as a public preview operation, previewAdapter

**Preview catalog commit**:
Writing a core list of gallery items into the settings-editor preview store — preview catalog, originalItems, and pagination totals. Does not persist, patch the bootstrap query, or merge embedded rows from a refetch.
_Avoid_: setItems (the slice primitive), applyCoreItemsToPreviewStore as the public name, hydrate-from-bootstrap

**Lightbox open facade**:
The modern (beta) Fancybox entry surface: bind on a gallery host, open at an index or root, close, and ask whether that gallery has an active lightbox. Bind/open-at-root live on `lightboxOpenFacade.js`; open/close/patch for hosts that load Fancybox live on `lightboxOpenFacade.session.js`. Settings map to Fancybox opts behind open; legacy jQuery Fancybox is a separate stack. Showcase uses this same facade and the shared lightbox settings (not a Showcase-only click-behavior path).
_Avoid_: Fancybox, lightboxOpts, openModulaLightbox (as the name of the concept), Showcase clickBehavior (as the product path for click mode)

**Item-tile view model**:
The single data entry (`getItemTileViewModel` / `getGalleryItemViewModel`) that turns a raw gallery item + gallery config into a ready render model for thin hosts (GalleryItem, SliderItem, StoryItem) and for Showcase’s strip. Prep and image math stay behind it; Markup stays a separate presentational step.
_Avoid_: prepareItemData (as the layout-facing API), ready item, tile props bag

**Public gallery-shared interface**:
The two legal import entry points for apps outside `gallery-shared`: `gallery-shared/runtime` (visitor gallery bootstrap) and `gallery-shared/preview` (settings-editor preview: canvas mount, preview store factory, preview catalog commit, layout policy). The albums editor may import `gallery-shared/preview` for layout policy; it does not mount a settings-editor preview. Deep paths under the folder are internal; ESLint enforces the boundary in editor and frontend apps. See ADR 0007.
_Avoid_: gallery-shared/utils/\* (as a public API), store slice actions as the preview interface, importing every file under the alias
