# Light / dark appearance

The settings editor supports **light** (default) and **dark** appearance across **takeover**, **metabox**, and the **command palette**. Preference is stored in the browser only (`localStorage`).

## Runtime

| Piece                  | Location                                                                                     |
| ---------------------- | -------------------------------------------------------------------------------------------- |
| Storage key            | `modula-settings-editor-appearance` — values `light` \| `dark`                               |
| Constants / read/write | [`constants/settingsEditorAppearance.js`](../../constants/settingsEditorAppearance.js)           |
| React state            | [`context/SettingsEditorAppearanceContext.js`](../../context/SettingsEditorAppearanceContext.js) |
| Root attribute         | `data-appearance` on [`.modula-settings-editor__app`](../../SettingsEditorApp.jsx)               |
| Toggle UI              | [`components/AppearanceToggle.jsx`](../../components/shell/AppearanceToggle.jsx)                       |

**Default:** `light` when no valid stored value.

**Toggle placement:**

- Takeover: [`GalleryTakeoverTopBar.jsx`](../../components/shell/GalleryTakeoverTopBar.jsx) (icon button)
- Metabox: [`AppHeader.jsx`](../../components/shell/AppHeader.jsx) (labeled button)
- Proofing takeover reuses `GalleryTakeoverTopBar` — inherits the same toggle

## Command palette (portal caveat)

The palette renders via `createPortal(..., document.body)`, so it is **not** a descendant of `.modula-settings-editor__app`. [`SettingsCommandPalette.jsx`](../../components/schema/SettingsCommandPalette.jsx) adds `modula-cmd-palette--light` or `modula-cmd-palette--dark` on the portal root; tokens are duplicated on those classes in [`styles/_command-palette.scss`](../../styles/_command-palette.scss).

## CSS tokens

Semantic variables are defined per appearance on the app root in [`styles/shared/_appearance-vars.scss`](../../styles/shared/_appearance-vars.scss) (imported from [`styles/core.scss`](../../styles/core.scss)).

Common prefixes:

- `--mod-se-canvas-bg`, `--mod-se-sidebar-bg`, `--mod-se-chrome-*` — takeover shell
- `--mod-se-sidebar-settings-*` — settings column background and ink
- `--mod-se-sidebar-v2-*` — V2 nav hover, hub row hover, featured card chrome
- `--mod-se-flyout-*` — top bar menus
- `--mod-se-metabox-*` — metabox dark overrides
- `--mod-se-palette-*` — command palette (also on `.modula-cmd-palette--*`)

Takeover chrome partials consume `var(--mod-se-*, #{$sass-fallback})` so Sass defaults still compile when vars are missing.

| Partial                                                                                   | Notes                                                                    |
| ----------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| [`takeover/_workspace-sidebar.scss`](../../styles/takeover/_workspace-sidebar.scss)           | Canvas, sidebar shell, save footer                                       |
| [`takeover/_topbar.scss`](../../styles/takeover/_topbar.scss)                                 | Top bar + flyouts; `color-scheme` scoped per appearance                  |
| [`takeover/_sidebar-v2.scss`](../../styles/takeover/_sidebar-v2.scss)                         | Takeover two-column nav + hub rows + context header                      |
| [`takeover/_sidebar-settings-light.scss`](../../styles/takeover/_sidebar-settings-light.scss) | Light settings panel body                                                |
| [`takeover/_sidebar-settings-dark.scss`](../../styles/takeover/_sidebar-settings-dark.scss)   | Dark-only WP component overrides (wrapped in `[data-appearance='dark']`) |
| [`metabox/_appearance-dark.scss`](../../styles/metabox/_appearance-dark.scss)                 | Metabox tabs/sections when dark                                          |

**Accent** (`--modula-takeover-accent`) still follows WP admin color scheme via [`styles/shared/_app-accent-vars.scss`](../../styles/shared/_app-accent-vars.scss).

## Adding UI in a new surface

1. Read appearance with `useSettingsEditorAppearance()` (must be under `SettingsEditorAppearanceProvider`).
2. For styles under `__app`, use `var(--mod-se-*)` or scope with `[data-appearance='dark']` / `[data-appearance='light']`.
3. For portaled UI, mirror palette pattern: modifier class + local token block.
4. Do not add PHP config for appearance in v1.

## PR checklist

- [ ] Fresh session (no localStorage): takeover + metabox default to **light**
- [ ] Toggle switches shell + command palette; reload restores preference
- [ ] Nested sidebar fields, hub rows, SelectControl/RangeControl readable in both modes
- [ ] `npm run build:settings-editor` passes
