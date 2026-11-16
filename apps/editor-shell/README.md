# Editor shell

The takeover chrome shared by the gallery editor (Lite) and the Albums editor
(Pro). It exists once, here. The gallery editor imports it through the
`editor-shell` webpack alias. The Albums editor compiles it from the Lite
checkout through the same alias in `webpack.config.albums-editor.js`. There is
no runtime dependency on the gallery editor bundle.

The shell never inspects the document kind. Each editor passes its own copy,
URLs, embed rows, statuses, save state, undo stack and history wording, toolbar
actions, Add split menu, canvas body and preview viewport as inputs. There is no
status bar.

## Entry points

| Import                | Contents                                                                                  |
| --------------------- | ----------------------------------------------------------------------------------------- |
| `editor-shell`        | Components, the appearance provider/hook, `useModalEscapeKey`, plus everything in `logic` |
| `editor-shell/logic`  | Pure rules for node tests: hub section visibility, setting homes, the panel row layout, headless and single-row dependents, section keys, Setting search (index, matching, row anchors, control ids), the item edit pager, the editor history stack, the Embed rows (`buildEmbedRows`, `isPhpEmbedRow`), post status contract, the editor save session and its merged save state (`createEditorSaveSession`, `mergeEditorSaveStatus`), appearance storage, desktop breakpoint |
| `editor-shell/styles` | SCSS partials (import individually, see below)                                            |

Deep paths are internal. JSDoc may name a component's typedefs by its file
(`import('editor-shell/fields/SelectMenuControl').SelectMenuGroup`); code imports
only the entries above.

## Components and their inputs

| Component                   | Document-specific inputs                                                                 |
| --------------------------- | ---------------------------------------------------------------------------------------- |
| `TakeoverLayout`            | top bar, sidebar, toolbar, optional auxiliary panel, canvas body, viewport and its change handler (shows the device pill), editor root classes; it also hosts the toast below and the primary Add action (`AddSplit` registers it, `CanvasEmptyState` runs it) |
| `useTakeoverToast`          | `show({ message, action?, tone? })` returns an id, `dismiss(id)`; one admin-ui Toast at the canvas's bottom right (an Undo toast passes `action`); null outside `TakeoverLayout` || `TakeoverTopBar`            | labels (incl. the Rename button name), listing URL, title + commit, save state, undo stack (`history`) + `historyLabels`, `embed` (heading + rows of label, code, copy label), status menu, `addNew` (href + label of the "+" link; omitted without the create capability); the Save control beside the save state comes from `EditorSaveSessionProvider`, not an input |
| `TakeoverSidebar`           | rail and settings panel                                                                  |
| `SidebarRailNav`            | visible categories, rail labels (the footer is the appearance menu)                      |
| `SettingsPanelHeader`       | titles, optional help (nested screens, Sort panel), actions, unavailable copy |
| `ItemEditPanelHeader` | item edit panels (image, content block, album member): "Back to settings", the item's place, previous/next; `getItemEditPager(items, open)` gives the place and the wrapping neighbours in canvas order |
| `ItemEditCard`              | one bordered card of an item edit panel: optional title, rows; styled by `_item-edit-panel.scss` with the file card (thumbnail, name, meta, button grid) and the stacked field |
| `CanvasToolbar`             | actions, busy message, error notice, Add split (optional), non-visual helpers; `focusCanvasToolbarFirstAction(control)` moves focus to the first action (Done selecting) before a control that goes with the selection disappears or turns disabled; short of room, Sort narrows to "Sort ⌄" first, then the actions wrap to a second line, and the Add split keeps its width |
| `CanvasToolbarActionButton` | icon, label, handler; other props go to the button (a `Popover` trigger's props)         |
| `AddSplit`                  | primary label/action (registered as the canvas's primary Add), caret label, menu groups, row handler; without a primary action, one trigger that always opens the menu. The menu is admin-ui's `Menu`; a disabled row's `pro` badge is the PRO pill |
| `CanvasToolbarSelectionCount` | Selection mode's "N … selected · Clear": the count line in the editor's words, clear handler; Clear moves focus to Done selecting first |
| `SelectionGrid`             | Selection mode's checkbox thumbnails in place of the canvas body: thumbs (`key`, `src`, accessible `name`), group label, `isSelected(key)`, `onToggle(key, { shiftKey })`; styled by `_selection-grid.scss` (4 columns, tablet 3, mobile 2; scrolls in its own region, which needs a flex-column canvas body, with no scrollbar in device frames) |
| `CanvasEmptyState`          | message + hint (centered text column) and an optional `actionLabel` that runs the primary Add ("Add images"), or `onAction` where the Add split is menu-only ("Add galleries"); or a custom body |
| `MediaPickerToolbar`, `MediaPickerSearch`, `MediaPickerGrid`, `MediaPickerFooter` | the Add media dialog's picker, composed in an admin-ui `Dialog`: count + search (+ filters), items (`id`, `thumbUrl`, `name`, optional `note` "· In gallery", `detail`, `disabled`) with the selected ids and toggle, the status line, "Load more", and "N selected · Clear" + the Add label; styled by `_media-picker.scss` (imported by the component) |
| `useDebouncedValue`         | value + delay; the pickers' search                                                        |
| `InsertPositionSegment`     | value + change handler, caption, group name (Start/End labels are shared)                 |
| `CanvasSortPopover`, `useCanvasSortPopover` | the toolbar's "Sort · <order> ⌄" and its popover: sort modes (`id`, `label` in Sort by, `toolbarLabel` after "Sort ·"), current mode, choose handler, the editor's Start/End row, whether "Open drag-and-drop reorder" shows, the save's error, the reorder view as children; `useCanvasSortPopover(onOpenReorder)` holds the open state and closes it, returning focus to Sort, before the reorder view opens (`openReorderIfStillOpen` after a manual sort's save); styled by `_sort-popover.scss` |
| `CanvasReorderDialog`       | the Reorder dialog ("Reorder · <title>"): title, subtitle and empty message in the editor's words, items in draft order (`id`, `label` as tooltip and arrow names, `thumb`, optional `blockBg`, optional `edit: { label, onClick }` for a pencil), drop and arrow handlers, save and close handlers; Cancel, Close ("Close reorder") and Escape drop the draft, Save order saves then closes; styled by `_reorder-dialog.scss` (imported by the component) |
| `useReorderDraft`           | the editor's rows (`sortKey` each, in document order): the rows in draft order, `onDragEnd` and `moveOrderKey(sortKey, -1\|1)`; the draft restarts from the document when an item comes or goes |
| `SelectMenuControl`         | the settings panel's menu select: setting label, value, option groups (icon, lock badge, description), change handler, help id; `classBlock` (default `modula-settings-editor`) names its classes, styled by the `select-menu` mixin |
| `SettingSearch`             | "Find a setting…" over the settings panel: query + change handler, choose handler, `listShown` (the settings the panel shows now, from the editor's `createSettingSearch` binding), the category's settings as children; styled by `_setting-search.scss` |
| `useRevealSettingRow`       | the panel's scroll area and the chosen result's anchor: scrolls to the row, highlights it and focuses its control (`fieldControlId`) |
| `DependentRowIcon`, `DependentRowContext` | the panel provides the context around a host's single dependent row; the row's label line draws the ↳ icon (nothing outside the context) |
| `DesktopOnlyNotice`         | listing URL, message                                                                     |
| `AdminUiScope`, `AdminUiScopeBoundary` | children; see "admin-ui scopes" below                                         |
| `GalleryModal` (+ `GalleryModalHeader`/`Body`/`Footer`) | open state, close handler, size, title, header/footer slots; portals to `document.body` with the current appearance (light/dark tokens) |
| `SettingsEditorErrorBoundary` | `classBlock` (the editor's content class block; default `modula-settings-editor`)     |
| `SettingsEditorShellFallback`  | loading `className`, message                                                          |
| `getSidebarRailNavLabel`    | category (shared short rail labels: Interact, Protect)                                   |
| `TakeoverSaveStatusProvider`, `useTakeoverSaveStatus` | the write queue (`runPersistTask(fn, owner)`): serializes the session parts' requests and writes a Pro extension still queues; owner-keyed failures, messages and dismissal; `registerPersistTaskGuard`, `registerPostStatusSync`, `subscribeWriteResults` |
| `EditorSaveSessionProvider` | the editor save (ADR 0059): part keys in save order, the first-save order, `isFirstSave()` (asked when a save or Retry starts). Mounting it opts the editor in: the top bar shows Save (and Retry after a failure), Cmd/Ctrl+S saves, and leaving with unsaved session parts asks first |
| `useEditorSavePart`         | registers one part while mounted: `key`, `hasUnsavedChanges()`, `save()` (rejects on failure; a success makes the state it sent the baseline), optional `saveOnFirstSave` (saved in every first save even without changes of its own, e.g. post fields that take a new document out of auto-draft; it alone never starts a save). Returns `notifyChange`, to call whenever the part's unsaved changes may have changed |
| `useEditorSaveSession`      | the session's `status`, `hasUnsavedChanges`, `errorMessage`, `save()`, `retry()`; null outside the provider |
| `createEditorPostFields` (`logic`) | the title and status model of a `post-fields` part (rename, status menu, first save of an auto-draft, recovery snapshot); the gallery editor and the Albums editor share it |
| `useEditorSaveStatus`       | what the save state shows: the session merged with the write queue (`mergeEditorSaveStatus`): a failure first (the session's offers Retry), then Saving if any write runs, then Unsaved changes if either has any |
| `EditorSaveSessionProvider` `recovery` | opts in to the recovery copy (ADR 0059): `{ identity: { site, user, documentType, documentId }, savedState }` (the server's saved-state marker on open; null for a never-saved document). Parts registered with `getRecoverySnapshot()` / `restoreRecoverySnapshot(snapshot)` (both on `useEditorSavePart`) are kept in `localStorage` after edits pause, the copy is removed after a save that stored everything, and a copy found on open is offered |
| `EditorRecoveryNotice`      | the Restore / Discard offer (with the saved-elsewhere warning); editors place it under their canvas toolbar; renders nothing without an offer |
| `useEditorSavedStateSync`   | returns `(response) => void`: reports the `savedState` of a write that does not run through the write queue (queued writes are read automatically) |

The editor save session (`save-status/editorSaveSession.js`,
`createEditorSaveSession` in `logic`) owns one explicit save: it saves the
parts with unsaved changes one after another in the registered order (or the
first-save order), stops at a failure and keeps that part and the ones after it
for Retry, and never runs two saves at once. A part whose `save()` rejects, or
whose `hasUnsavedChanges()` throws during a save, is the failed part. The
write queue stays for the parts' own requests and for writes a Pro extension
still queues through the host (an older Pro's flows).

The recovery copy (`recovery/`) follows the session: `recoveryCopyStore` hides
the storage key and failures, `recoveryCopyController` writes the session's
recovery snapshot one second after the last change, when the browser is idle
(never inside a gesture), writes or removes it as soon as a save run ends, and
holds an offered copy untouched until Restore or Discard. Restore calls each
part's `restoreRecoverySnapshot`; a part that registers later receives its state
when it registers.

Save status follows one contract in both editors (`save-status/saveStatusModel.js`):
each write reports under an owner, a failure stays until a later write of the
same owner succeeds with no newer edits for it, other owners never clear it, and
`clearError` dismisses notices (`errorMessage`) while the save indicator keeps
`saveErrorMessage` until recovery.

`createHubSectionVisibility` binds the shared hub rules to an editor schema
(`evaluateWhen`, `isFieldVisible`, `getFieldByGroupedPath`, `getDrillPaths`).
`collectSettingHomes` maps each stored setting to where the structure places it
(`getDrillPaths`, `isStoredPath`, optional `storedPathsOf`); each editor's
structure test checks that every stored key has one home.

`fieldRowLayout` is the settings panel's one row rule: each control kind is a
row (label left, control right), a slider (label, device switch and value box
on one line, slider under them) or a column (label above). `DEVICE_ROW_LAYOUT`
is the per-device row's. Each editor's kind mapping test checks that its
control kinds all name a layout. `findHeadlessDependents` and `hostRowReset`
draw a `headless` dependents drill (no header) under its host field, whose
row reset covers the box; `isDependentsSection` tells a `nestedUnder` drill.
Dependents that come down to one row draw as that row, with no box
(`isSingleRowDependents`, canvas `buildFields`): each editor counts what a drill
shows with `countShownBlocks` (its blocks, and its own rows per field run),
wraps the row in `.modula-settings-panel__dependent-row` under
`DependentRowContext`, and its row's label line draws `DependentRowIcon` (↳).
The `dependent-row($block)` mixin insets that row to 28px and styles the icon.
A locked section keeps its box.

`buildSectionKey` and `isMoreSettingsSubmenu` key the panel's sections; the
panel's open state and Setting search share them. `createSettingSearch` binds
Setting search to an editor's schema and panel rules (field lookups and labels,
section titles, category, section and field gates, locks, whether a locked
section draws its upsell row, and rows without a schema field). It returns
`buildSettingSearchIndex` (build it once per structure; a per-device row is
indexed under its `editorUi.compositeStackTitle`) and `listShownSettings` (the
form state applied). `matchSettings` ranks label matches before description
matches and lists each row once. Panel rows carry their grouped paths through
`settingAnchorProps`, where `useRevealSettingRow` finds them. Each editor's
Setting search test checks that every row its panel renders is findable.

`createEditorHistory` is the editors' one undo stack: settings and layout steps
are snapshots, an item step (images removed from a gallery, members removed
from an album) is a change the editor applies itself, in the direction undo,
redo or a History jump hands back. Each editor wraps it in its own undo hook.
A removal shows its toast through `useUndoToastOffer({ undo, currentStepId })`,
called once inside `TakeoverLayout`: the toast's Undo undoes that step only,
and the toast goes once another step is current.

## Styles

Partials live in `styles/` and use the neutral `modula-takeover__*` block.
Editor-specific roots and modifiers (for example `modula-gallery-takeover__mount`)
stay with the owning editor. The gallery editor imports each partial where its
predecessor sat in `styles/takeover.scss` and `styles/takeover/_preview-critical.scss`,
so cascade order is unchanged. `_variables.scss` forwards spacing, radii and
`_theme.scss` tokens. The Albums editor uses these partials, tokens and mixins
directly and keeps no copies. Mixin-only partials (`_settings-panel-rows.scss`,
`_select-menu.scss`, `_takeover-segmented.scss`, `_tile-trash.scss`) emit no
CSS; each editor includes them under its own class block. `takeover-segmented`
makes a settings segmented control fill its row in equal columns, except the
editor's device switch. `dependent-row` insets a host's single dependent row
and draws its ↳. `text-row` lets a text row's 150px box give up the room of
the ⓘ and the reset dot (down to 96px) before its label wraps, holding the
dot's room while the value is at its default; it applies to the rows whose
control is a plain `TextInput` (text and number kinds). `tile-trash` is a
canvas tile's "Remove from …" button; each editor shows it on tile hover or
focus. The button is `gallery-shared/preview`'s
`TileTrashButton`: the gallery's tile chrome lives in `gallery-shared`, which
the visitor bundle builds without this package.
`_setting-search.scss` styles the `modula-setting-search*` classes of
`SettingSearch` and the row highlight (`[data-setting-search-hit]`) in both
editors. `_media-picker.scss` styles the `modula-media-picker*` classes of the
media picker parts; `MediaPicker.jsx` imports it (as `GalleryModal` imports
`_gallery-modal.scss`), so its rules may load before admin-ui's and must not
rely on outranking them by order. `_selection-grid.scss` styles `SelectionGrid`
on the canvas stage, outside the admin-ui scope, so its colours are the
stage's own values, the same in both appearances; each editor imports it with
its preview chrome. `_item-edit-panel.scss` styles the item edit panels
(`ItemEditCard`, the file card, the stacked field, the panel's 3px buttons)
under the gallery's `modula-gallery-item-edit-panel` block, where the classes
started; the Albums member panel adds that class to its root. Its side column
rows are `column-admin-rows` (`_settings-panel-rows.scss`).
`_sort-popover.scss` styles `CanvasSortPopover` (`modula-takeover__sort*`) on
admin-ui tokens; each editor imports it with its preview chrome. The popover
closes on the key's bubble phase, after window capture handlers, so a window
Escape handler of a panel behind it must skip events from inside it
(`isEventInPopover`), as it does for a dialog (`isEventInOpenDialog`). Both
editors' handlers do (gallery: Select multiple and the image panel).
`_reorder-dialog.scss` styles `CanvasReorderDialog` (`modula-takeover__reorder*`)
under `.modula-admin-ui`, on admin-ui tokens; the component imports it.

The top bar is built on `admin-ui` (ADR 0050). `TakeoverTopBar` renders inside
`AdminUiRoot` with the resolved editor appearance, and `_topbar.scss` loads the
`admin-ui` styles, so any editor that uses the partial gets the primitives and
dark tokens it needs (the bundle needs the `admin-ui` webpack alias). Its grid
uses `--mod-se-rail-w` and `--mod-se-panel-w`, so the header columns stay over
the rail and the settings panel.

The rail, the settings panel chrome, the canvas toolbar and the device pill
are on `admin-ui` tokens too. The stage behind the artboard is the canvas's
dark background in both appearances (`$mod-takeover-stage-*` in `_theme.scss`,
exposed as `--modula-takeover-stage-*` on the stage for text drawn on it).

### admin-ui scopes

admin-ui tokens exist only under `AdminUiRoot`. `AdminUiScope` adds one root in
the editor appearance unless it is already inside one; its root has
`display: contents`, so it never changes layout. `TakeoverLayout` scopes the
sidebar, the toolbar and the device pill, so fields inside the settings panel
add no DOM. The artboard is not scoped: the frontend gallery render inherits
nothing from admin-ui. `GalleryModal` portals to `document.body`, outside those
roots, so it opens an `AdminUiScopeBoundary`: scopes inside it add their own
root again.

Mixins that style editor field content take that content's class block as
`$block` (default `modula-settings-editor`; the Albums editor passes
`modula-albums-editor`), for example
`range-layout.modula-settings-range-control-inline-layout($block: 'modula-albums-editor')`.

Appearance tokens and theme-scoped rules key on the app root class
`modula-takeover__app` with its resolved `data-appearance`. Each editor puts that
class on its app root next to its own (`modula-settings-editor__app`,
`modula-albums-editor__app`).

## Pre-React boot shell

`Modula\V2\Admin\Takeover_Boot_Shell` (PHP) and `assets/css/admin/takeover-boot.css`
paint the same mount, loader and desktop-only notice for both editors
before their bundles load. The loader is the Modula logo: the mark animated
as an aperture and the wordmark filling in beside it, with "Loading editor…"
kept for screen readers only. It is the same one admin-ui's `BrandLoader`
draws in `SettingsEditorShellFallback` and while each editor's settings load;
PHP cannot render the component, so
`apps/admin-ui/brand-loader/BrandLoader.test.js` checks that the two share
geometry, wordmark and timing. The appearance script resolves the shared preference
(including the one-time copy of the former albums key) to `data-modula-se-appearance`
on `<html>`. Each editor passes its root id and classes, listing URL and notice copy.

## Strings

Shell strings use the Lite text domain (`modula-best-grid-gallery`). Copy
passed in as inputs uses the owning plugin's domain. A bundle that compiles the
shell but registers another text domain (the Albums editor, `modula-pro`) calls
`Modula\V2\Admin\Takeover_Shell_Translations::attach( $handle )` after
enqueueing, which attaches the gallery editor bundle's Lite translations
(ADR 0042).

## Tests

- `npm run test:editor-appearance` and the `*.test.js` files next to the logic.
- Real WordPress parity: `apps/frontend-gallery/e2e/editor-shell-parity.spec.cjs`
  (see that suite's README).
