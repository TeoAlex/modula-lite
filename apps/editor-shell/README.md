# Editor shell

The takeover chrome shared by the gallery editor (Lite) and the Albums editor
(Pro). It exists once, here. The gallery editor imports it through the
`editor-shell` webpack alias. The Albums editor compiles it from the Lite
checkout through the same alias in `webpack.config.albums-editor.js`. There is
no runtime dependency on the gallery editor bundle.

The shell never inspects the document kind. Each editor passes its own copy,
URLs, shortcodes, statuses, save state, toolbar actions, Add split menu, canvas
body, status-bar facts and history wording as inputs.

## Entry points

| Import                | Contents                                                                                  |
| --------------------- | ----------------------------------------------------------------------------------------- |
| `editor-shell`        | Components, the appearance provider/hook, `useModalEscapeKey`, plus everything in `logic` |
| `editor-shell/logic`  | Pure rules for node tests: hub section visibility, post status contract, appearance storage, desktop breakpoint |
| `editor-shell/styles` | SCSS partials (import individually, see below)                                            |

Deep paths are internal.

## Components and their inputs

| Component                   | Document-specific inputs                                                                 |
| --------------------------- | ---------------------------------------------------------------------------------------- |
| `TakeoverLayout`            | top bar, sidebar, toolbar, optional auxiliary panel, canvas body, status bar, viewport, editor root classes |
| `TakeoverTopBar`            | labels, listing URL, title + commit, save state, extras after the save status, shortcodes, status menu |
| `TakeoverSidebar`           | rail and settings panel                                                                  |
| `SidebarRailNav`            | visible categories, icons, rail labels, Help URL                                         |
| `SettingsPanelHeader`, `SettingsPanelExitRow`, `HubDrillRow` | titles, actions, unavailable copy                   |
| `CanvasToolbar`             | actions, busy message, error notice, Add split (optional; its divider renders only with it), non-visual helpers |
| `CanvasToolbarActionButton` | icon, label, handler                                                                     |
| `AddSplit`                  | primary label/action, caret label, menu groups, row handler; without a primary action, one trigger that always opens the menu |
| `CanvasEmptyState`          | message + hint (centered text column), or a custom body (for example an upload drop zone) |
| `InsertPositionSegment`     | value + change handler, caption, group name (Start/End labels are shared)                 |
| `StatusBar`                 | facts, history stack, save state, history wording                                        |
| `DesktopOnlyNotice`         | listing URL, message                                                                     |
| `AppearanceToggle`          | variant                                                                                  |
| `GalleryModal` (+ `GalleryModalHeader`/`Body`/`Footer`) | open state, close handler, size, title, header/footer slots; portals to `document.body` with the current appearance (light/dark tokens) |
| `SettingsEditorErrorBoundary` | `classBlock` (the editor's content class block; default `modula-settings-editor`)     |
| `SettingsEditorShellFallback`  | loading `className`, message                                                          |
| `getSidebarRailNavLabel`    | category (shared short rail labels: Interact, Protect)                                   |
| `TakeoverSaveStatusProvider`, `useTakeoverSaveStatus` | write owners (`runPersistTask(fn, owner)`, `setDirty(owner, dirty)`); the status, messages and dismissal are shared |

Save status follows one contract in both editors (`save-status/saveStatusModel.js`):
each write reports under an owner, a failure stays until a later write of the
same owner succeeds with no newer edits for it, other owners never clear it, and
`clearError` dismisses notices (`errorMessage`) while the save indicator keeps
`saveErrorMessage` until recovery.

`createHubSectionVisibility` binds the shared hub rules to an editor schema
(`evaluateWhen`, `isFieldVisible`, `getFieldByGroupedPath`, `getDrillPaths`).

## Styles

Partials live in `styles/` and use the neutral `modula-takeover__*` block.
Editor-specific roots and modifiers (for example `modula-gallery-takeover__mount`)
stay with the owning editor. The gallery editor imports each partial where its
predecessor sat in `styles/takeover.scss` and `styles/takeover/_preview-critical.scss`,
so cascade order is unchanged. `_variables.scss` forwards spacing, radii and
`_theme.scss` tokens. The Albums editor uses these partials, tokens and mixins
directly and keeps no copies.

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
paint the same mount, loading spinner and desktop-only notice for both editors
before their bundles load. The appearance script resolves the shared preference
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
