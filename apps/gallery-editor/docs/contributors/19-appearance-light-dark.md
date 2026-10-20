# Editor appearance (light / dark / system)

The gallery editor paints **resolved editor appearance** (`light` or `dark`) across **takeover**, **metabox**, and the **command palette**. The stored **editor appearance preference** is `light`, `dark`, or `system`. Preference lives in the browser only (`localStorage`). Why storage can be `system` while the DOM never is: [ADR 0014](../../../../docs/adr/0014-editor-appearance-preference.md).

Glossary: **Editor appearance preference**, **Resolved editor appearance** in root [`CONTEXT.md`](../../../../CONTEXT.md).

## Runtime

| Piece                  | Location                                                                                                                                           |
| ---------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| Storage key            | `modula-settings-editor-appearance` — values `light` \| `dark` \| `system`                                                                         |
| Document attribute     | `data-modula-se-appearance` on `<html>` — **resolved** `light` \| `dark` only                                                                      |
| Constants / read/write | [`editor-shell/appearance/settingsEditorAppearance.js`](../../../editor-shell/appearance/settingsEditorAppearance.js)                                                             |
| React state            | [`editor-shell/appearance/SettingsEditorAppearanceContext.js`](../../../editor-shell/appearance/SettingsEditorAppearanceContext.js) — `preference` (stored) + `appearance` (resolved) |
| Root attribute         | `data-appearance` on [`.modula-settings-editor__app`](../../SettingsEditorApp.jsx) (shell tokens key on its `.modula-takeover__app` class) — resolved only                                                 |
| Switcher UI            | [`editor-shell/appearance/AppearanceToggle.jsx`](../../../editor-shell/appearance/AppearanceToggle.jsx)                                                             |
| Menu chrome            | [`styles/shared/_appearance-menu.scss`](../../styles/shared/_appearance-menu.scss)                                                                 |

**Default:** `system` when storage is missing or invalid. Stored `light` or `dark` is left alone.

**Resolve:** `system` → dark if `matchMedia('(prefers-color-scheme: dark)')` matches, else light. If `matchMedia` is missing, system resolves to light. `light` / `dark` preferences resolve to themselves. Changing the OS scheme while the editor is open does nothing until reload.

Albums editor (Pro) copies this contract and the same storage key. Its html boot attribute is `data-modula-ae-appearance`. When the shared key is empty or invalid, a leftover `modula-albums-editor-appearance` `light`/`dark` is copied once into the shared key.

## Takeover pre-React boot

On slow networks the settings-editor JS chunk can take seconds. Takeover avoids a blank white flash:

1. **`admin_head`** — tiny inline script reads the preference, treats missing/invalid as `system`, resolves with `matchMedia` once, and sets **resolved** `data-modula-se-appearance` on `<html>` ([`Takeover_Boot_Shell::print_appearance_script`](../../../../includes/v2/admin/class-takeover-boot-shell.php), shared with the Albums editor). The catch path resolves the same way.
2. **`takeover-boot.css`** — paints the fixed mount with stage light/dark tokens (not hardcoded `#fff`).
3. **Mount HTML** — spinner + “Loading editor…” boot shell inside `#modula-gallery-takeover-root` until React `createRoot` replaces it. A follow-up script copies the resolved html attribute onto the mount’s `data-appearance`.

After mount, React owns appearance via resolved `data-appearance` on `.modula-settings-editor__app` and keeps the document attribute in sync through `writeStoredPreference` / `syncResolvedDocumentAppearance`. Command palette, gallery modal, and `SettingsEditorApp` keep reading context `appearance` (resolved).

**Switcher placement** (icon is sun when resolved light, moon when resolved dark; click opens Light / Dark / System; the check marks the **preference**):

- Takeover rail footer, its only item (admin-ui `Menu`, opens upward): [`SidebarRailFooter.jsx`](../../../editor-shell/sidebar/SidebarRailFooter.jsx)
- Metabox header (`AppearanceToggle`): [`AppHeader.jsx`](../../components/shell/AppHeader.jsx)

The takeover stage behind the gallery stays dark in both appearances (canvas "1 · Editor").

Do not import listing `ListingDropdown`. The metabox flyout chrome lives in `_appearance-menu.scss`.

## Command palette (portal caveat)

The palette renders via `createPortal(..., document.body)`, so it is **not** a descendant of `.modula-settings-editor__app`. [`SettingsCommandPalette.jsx`](../../components/schema/SettingsCommandPalette.jsx) adds `modula-cmd-palette--light` or `modula-cmd-palette--dark` on the portal root from **resolved** appearance; tokens are duplicated on those classes in [`styles/_command-palette.scss`](../../styles/_command-palette.scss).

## CSS tokens

Semantic variables are defined per **resolved** appearance on the app root in [`editor-shell/styles/_appearance-vars.scss`](../../../editor-shell/styles/_appearance-vars.scss) (imported from [`styles/core.scss`](../../styles/core.scss)).

**Design system (scales, colour roles, component contracts):** [23-style-guide.md](./23-style-guide.md). Appearance (this doc) is the runtime preference and resolve; 23 is what values and rules to use. Primitives: [`apps/admin-ui`](../../../admin-ui/README.md) inside `AdminUiScope`, which passes the resolved appearance to `AdminUiRoot`. The editor's own chrome reads `--mod-ui-*`, bridged from `--mod-se-*` via [`_mod-ui-bridge.scss`](../../styles/shared/_mod-ui-bridge.scss).

Common prefixes:

- `--mod-se-stage`, `--mod-se-chrome`, `--mod-se-chrome-2`, `--mod-se-surface`, `--mod-se-line`, `--mod-se-line-soft` — surfaces
- `--mod-se-ink`, `--mod-se-ink-2`, `--mod-se-ink-3`, `--mod-se-off` — text / off states
- `--mod-se-accent`, `--mod-se-accent-ink`, `--mod-se-accent-soft` — fixed Modula accent (not WP admin)
- `--mod-se-note`, `--mod-se-note-soft`, `--mod-se-danger`, `--mod-se-good` — meaning colours
- `--mod-se-canvas-bg`, `--mod-se-sidebar-bg`, `--mod-se-chrome-*` — legacy shell aliases (still set)
- `--mod-se-sidebar-settings-*` — settings column background and ink
- `--mod-se-sidebar-v2-*` — V2 nav hover, hub row hover, featured card chrome
- `--mod-se-flyout-*` — top bar menus
- `--mod-se-metabox-*` — metabox dark overrides
- `--mod-se-palette-*` — command palette (also on `.modula-cmd-palette--*`)

Takeover chrome partials consume `var(--mod-se-*, #{$sass-fallback})` so Sass defaults still compile when vars are missing.

| Partial                                                                                       | Notes                                                                    |
| --------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| [`takeover/_workspace-sidebar.scss`](../../styles/takeover/_workspace-sidebar.scss)           | Canvas, sidebar shell, save footer                                       |
| [`editor-shell/styles/_topbar.scss`](../../../editor-shell/styles/_topbar.scss)                                 | Top bar + flyouts; `color-scheme` scoped per appearance                  |
| [`editor-shell/styles/_sidebar.scss`](../../../editor-shell/styles/_sidebar.scss)                         | Takeover two-column nav + hub rows + context header                      |
| [`takeover/_sidebar-settings-light.scss`](../../styles/takeover/_sidebar-settings-light.scss) | Light settings panel body                                                |
| [`takeover/_sidebar-settings-dark.scss`](../../styles/takeover/_sidebar-settings-dark.scss)   | Dark-only WP component overrides (wrapped in `[data-appearance='dark']`) |
| [`metabox/_appearance-dark.scss`](../../styles/metabox/_appearance-dark.scss)                 | Metabox tabs/sections when dark                                          |

**Accent** is fixed from the style kit (`--mod-se-accent` / `--mod-se-accent-ink` / `--mod-se-accent-soft`). Legacy `--modula-takeover-accent*` aliases point at those tokens via [`styles/shared/_app-accent-vars.scss`](../../styles/shared/_app-accent-vars.scss) — they no longer follow `--wp-admin-theme-color`.

## Adding UI in a new surface

1. Read appearance with `useSettingsEditorAppearance()` (must be under `SettingsEditorAppearanceProvider`). Paint from `appearance` (resolved). Persist with `setPreference`.
2. For styles under `__app`, use `var(--mod-se-*)` or scope with `[data-appearance='dark']` / `[data-appearance='light']`. Those attributes are never `system`.
3. For portaled UI, mirror palette pattern: modifier class `--light` / `--dark` + local token block.
4. Do not add a PHP option for appearance. Do not duplicate tokens under `@media (prefers-color-scheme)`.

## PR checklist

- [ ] Fresh session (no localStorage): takeover + metabox follow the **OS** (preference `system`)
- [ ] Stored `light` or `dark` still that preference after reload
- [ ] Menu offers Light / Dark / System; icon is sun/moon from **resolved** appearance; the check marks the **preference**
- [ ] Command palette follows resolved appearance; reload restores preference
- [ ] Slow / throttled network: takeover boot shell is **resolved** (OS dark + empty storage → dark) — no blank white page, no `system` on `data-appearance`
- [ ] Nested sidebar fields, hub rows, SelectControl/RangeControl readable in both resolved appearances
- [ ] `npm run test:editor-appearance` and `npm run build:gallery-editor` pass
