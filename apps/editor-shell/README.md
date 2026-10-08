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
| `AddSplit`                  | primary label/action, caret label, menu groups, row handler                              |
| `CanvasEmptyState`          | message + hint (centered text column), or a custom body (for example an upload drop zone) |
| `StatusBar`                 | facts, history stack, save state, history wording                                        |
| `DesktopOnlyNotice`         | listing URL, message                                                                     |
| `AppearanceToggle`          | variant                                                                                  |

`createHubSectionVisibility` binds the shared hub rules to an editor schema
(`evaluateWhen`, `isFieldVisible`, `getFieldByGroupedPath`, `getDrillPaths`).

## Styles

Partials live in `styles/` and use the neutral `modula-takeover__*` block.
Editor-specific roots and modifiers (for example `modula-gallery-takeover__mount`)
stay with the owning editor. The gallery editor imports each partial where its
predecessor sat in `styles/takeover.scss` and `styles/takeover/_preview-critical.scss`,
so cascade order is unchanged. `_variables.scss` forwards spacing, radii and
`_theme.scss` tokens.

## Strings

Shell strings use the Lite text domain (`modula-best-grid-gallery`). Copy
passed in as inputs uses the owning plugin's domain.

## Tests

- `npm run test:editor-appearance` and the `*.test.js` files next to the logic.
- Real WordPress parity: `apps/frontend-gallery/e2e/editor-shell-parity.spec.cjs`
  (see that suite's README).
