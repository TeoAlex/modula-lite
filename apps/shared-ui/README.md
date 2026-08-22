# Modula shared UI

Design-system primitives for Modula admin React apps (settings editor, future albums editor).

## Import

```js
import {
	Button,
	Switch,
	Slider,
	Segmented,
	Tabs,
	TextInput,
	Textarea,
	Select,
	MenuSelect,
	Chip,
	FiltersTokenField,
	SectionHeading,
	DirtyMark,
	ResetToDefaultButton,
	SettingsRow,
	StatePill,
	FieldStack,
	ActionRow,
	MetaSummary,
	AuxiliaryPanel,
	AuxiliaryPanelHead,
	PageHeader,
	PageNav,
	adminPageTabs,
} from 'shared-ui';
```

| Primitive              | Role                                                                                  |
| ---------------------- | ------------------------------------------------------------------------------------- |
| `MenuSelect`           | Custom select flyout (groups, icons, badges; optional `menuHeader` for future search) |
| `StatePill`            | 20px status (Applied / Not applied) — not a Chip                                      |
| `DirtyMark`            | 6×6px accent square — value differs from schema default                               |
| `ResetToDefaultButton` | Icon-only reset (clockwise arrow) — restore schema default                            |
| `FieldStack`           | Label above control + optional help / label-end / dirty+reset chrome                  |
| `ActionRow`            | Flex row (12px gap) for paired ghost buttons                                          |
| `MetaSummary`          | Thumb + title + meta line (attachment card)                                           |
| `FiltersTokenField`    | Chip tags + “+ Add” with optional autocomplete suggestions                            |
| `PageHeader`           | WP admin page logo bar (extensions, insights, general settings)                       |
| `PageNav`              | WP admin page tab strip; pass `items` + `activeTab`                                   |
| `adminPageTabs`        | Default Extensions / Insights tab list (Getting Started, …)                           |

`Button` variants: `primary`, `ghost`, `plain`, and `panel` (full-width outlined CTA for media pick / watermark / Instagram connect). Pass `mini` with `panel` for a 32px-tall compact CTA (same colours). Pass `href` to render an `<a>`.

Two-step confirm: pass `confirm` (label shown after the first click). First click arms the button; second click fires `onClick`. Blur or Escape cancels the armed state.

Webpack alias: `shared-ui` → `apps/shared-ui` ([`webpack.config.react-apps.js`](../../webpack.config.react-apps.js)).

Styles: import once from the host app:

```scss
@use '../../shared-ui/styles';
```

## Token contract (`--mod-ui-*`)

Primitives read **only** `--mod-ui-*`. The host root must set them (light/dark).

Required roles (same semantics as the settings-editor style kit):

| Token                                                                           | Role                        |
| ------------------------------------------------------------------------------- | --------------------------- |
| `--mod-ui-stage`                                                                | Canvas / page behind chrome |
| `--mod-ui-chrome`                                                               | Bars / rail                 |
| `--mod-ui-chrome-2`                                                             | Nested panel, tracks        |
| `--mod-ui-surface`                                                              | Fields, menus, artboard     |
| `--mod-ui-line` / `--mod-ui-line-soft`                                          | Borders                     |
| `--mod-ui-ink` / `--mod-ui-ink-2` / `--mod-ui-ink-3`                            | Text                        |
| `--mod-ui-off`                                                                  | Off tracks / empty          |
| `--mod-ui-accent` / `--mod-ui-accent-ink` / `--mod-ui-accent-soft`              | Accent                      |
| `--mod-ui-note` / `--mod-ui-note-soft` / `--mod-ui-danger` / `--mod-ui-good`    | Meaning                     |
| `--mod-ui-shadow-sm` / `--mod-ui-shadow-md`                                     | Elevation                   |
| `--mod-ui-menu-bg` / `border` / `shadow` / `row-hover` / `ink` / `ink-disabled` | MenuSelect / flyout menus   |
| `--mod-ui-font-ui` / `--mod-ui-font-mono`                                       | Fonts                       |
| `--mod-ui-ease-space`                                                           | Motion curve                |
| `--mod-ui-duration-row` / `fast` / `switch` / `pane`                            | Durations                   |

Settings editor mirrors `--mod-se-*` → `--mod-ui-*` on `.modula-settings-editor__app`. Albums (or any new host) must set the same `--mod-ui-*` set on its root.

## Class prefix

BEM: `modula-ui-*` (e.g. `modula-ui-button`, `modula-ui-auxiliary-panel`).

## Auxiliary panel shell

`AuxiliaryPanel` + `AuxiliaryPanelHead` are **layout chrome only** (middle column + title/close). Domain bodies (gallery reorder, hover builder, album tools) stay in the host app.

```jsx
<AuxiliaryPanel aria-label={__('Additional tools', '…')}>
	{/* onClose optional — omit for category-driven panels that reopen via nest sync */}
	<AuxiliaryPanelHead title="…" description="…" />
	{/* host content */}
</AuxiliaryPanel>
```

## Dirty mark + reset

`DirtyMark` is a **6×6px** accent square (`aria-hidden`). `ResetToDefaultButton` is an `IconButton` with a clockwise-arrow SVG; default `aria-label` / `title` is “Reset to default”.

**`SettingsRow`**

- `dirty` — square in the left 20px gutter (`position: absolute; left: 7px`). Padding stays 20px so the row does not jump.
- `onReset` — when `dirty` and `onReset` are set, the reset icon sits in the label cluster.
- Interactive drills use an overlay hit button (`.modula-ui-settings-row__hit`). Reset is a **sibling** of that hit target (not a nested button) and calls `stopPropagation`.

**`FieldStack`**

- `dirty` — square in the 20px gutter (`position: absolute; left: -13px` from the label row). The label, control, and help stay flush; no reserved slot.
- `onReset` — when `dirty` and `onReset` are set, the reset icon sits immediately after the label. `labelEnd` stays trailing.

Schema compare/reset lives in the host (`isSettingsValueAtDefault` / `resetSettingsFieldValue`).

`PageHeader` / `PageNav` are WP admin page chrome (not settings-editor primitives). They import their own SCSS and read `--theme-*` tokens injected on those screens.

## Rules

- Follow [settings-editor 23-style-guide.md](../gallery-editor/docs/contributors/23-style-guide.md) for scales and contracts.
- No hardcoded hex in component SCSS — only `var(--mod-ui-*)` (exception: `PageHeader` / `PageNav` use `--theme-*`).
- Radius `0` except switch track/knob (slider bead is square).
- Schema binding stays in the host app (`field/kinds`); this package is visual only.
