# Settings editor style guide

**Canonical design system for the Modula v2 settings editor (takeover first).** Agents MUST follow this document for any visual or UI styling work. Values are taken from the redesign style kit, not invented.

| Source             | Role                                                    |
| ------------------ | ------------------------------------------------------- |
| Style kit artifact | Tokens, scales, component contracts                     |
| Redesign mockup    | Layout, IA, behaviour (see progressive migration notes) |
| This file          | What to use in code (`--mod-se-*` only)                 |

Runtime editor appearance preference: [19-appearance-light-dark.md](./19-appearance-light-dark.md). Token CSS: [`editor-shell/styles/_appearance-vars.scss`](../../../editor-shell/styles/_appearance-vars.scss).

---

## Locked decisions

- **Prefix:** only `--mod-se-*` on `.modula-settings-editor__app`. Never publish bare `--stage` / `--ink` on `:root` or `body`.
- **Accent: retired.** The style-kit blue accent (`--mod-se-accent`, `--mod-se-accent-ink`, `--mod-se-accent-soft`, `--modula-takeover-accent*`) is no longer defined in the gallery editor. admin-ui (`--modula-admin-*`, inside `AdminUiScope`) uses ink instead ([ADR 0050](../../../../docs/adr/0050-admin-ui-is-the-one-design-system.md)); still **not** `--wp-admin-theme-color`. Historical values, for reference only:
    - Light fill `#2E4FE8`, dark fill `#6B85FF`
    - Accent as text: light `#2E4FE8`, dark `#93A6FF`
    - Accent ground: light `#EDF0FE`, dark `#21243A`
- **Radius:** `0` everywhere except switch track/knob and slider thumb (round affordances).
- **Borders:** `1px` structural, `2px` only for small 16px boxes, selection ring, focus outline.

---

## Four scales (no exceptions)

Every number in new or redesigned UI comes from one of these lists. If a value is missing, use the **nearest** listed value — do not invent.

| Scale  | Values                   | Rule                                                                   |
| ------ | ------------------------ | ---------------------------------------------------------------------- |
| type   | 11 12 13 14 16 20        | Whole pixels only                                                      |
| weight | 400 500 600 700          | System fonts cannot render more                                        |
| space  | 4 8 12 16 20 24 28 32 40 | Multiples of 4. **One** exception: `2px` inset inside segmented tracks |
| size   | 20 24 28 32 40 48 52 56  | Control and bar heights. Nothing pressable under 28                    |

### Space jobs

| Value | Job                                                        |
| ----- | ---------------------------------------------------------- |
| 2px   | Segmented track inset only                                 |
| 4px   | Icon↔label, switch↔value, chip↔count                    |
| 8px   | Field label ↔ control                                     |
| 12px  | Between buttons in a row, inside menu items                |
| 16px  | Panel gutter (`--mod-se-gut`), between cards, page gutters |
| 20px  | Vertical padding of a field / above a section heading      |
| 24px  | Above a group heading                                      |
| 28px  | Legacy large section gap (prefer 20px in compact panel)    |
| 40px  | Below the last field so a pane never ends flush            |

### Size jobs

| Height | Component                                                         |
| ------ | ----------------------------------------------------------------- |
| 50px   | Top bar                                                           |
| 52px   | Settings row (min)                                                |
| 60px   | Canvas toolbar row (plus its 1px border)                          |
| 34px   | Input, select, number box                                         |
| 32px   | Buttons, icon buttons, segmented buttons, colour picker, tile trash |
| 28px   | Chips, tokens, mini buttons                                       |
| 24px   | Undo/redo                                                         |
| 20px   | Switch height (40×20), pills, pins, selection tick, colour swatch |

**Do not** use `$mod-space-5`, `$mod-space-6`, `$mod-space-7`, `$mod-space-9`, `$mod-space-10`, `$mod-space-11`, `$mod-space-14`, or `$mod-space-15` in **new** settings-editor UI. Prefer `$mod-space-4` / `8` / `12` / `16` / `20` / `24` / `28` / `32` / `40`.

---

## Colour tokens

Nineteen semantic colours. Components reference **only** `--mod-se-*`. Style-kit names in the left column are documentation aliases.

### Surfaces

| Style kit     | `--mod-se-*`                                    | Light     | Dark      | Where                                   |
| ------------- | ----------------------------------------------- | --------- | --------- | --------------------------------------- |
| `--stage`     | `--mod-se-stage` (alias: `--mod-se-canvas-bg`)  | `#E9E9E5` | `#101114` | Page behind app, canvas floor           |
| `--chrome`    | `--mod-se-chrome` (alias: `--mod-se-chrome-bg`) | `#F6F6F4` | `#17181B` | Bars and rail — furniture               |
| `--chrome-2`  | `--mod-se-chrome-2`                             | `#F0F0ED` | `#1D1E22` | Settings panel, hover, segmented tracks |
| `--surface`   | `--mod-se-surface`                              | `#FFFFFF` | `#202126` | Rows, fields, menus, artboard           |
| `--line`      | `--mod-se-line`                                 | `#E3E3DE` | `#2C2E34` | Structural edges                        |
| `--line-soft` | `--mod-se-line-soft`                            | `#EDEDE8` | `#26282D` | Sibling dividers in lists               |

### Ink

| Style kit | `--mod-se-*`     | Light     | Dark      | Where                                    |
| --------- | ---------------- | --------- | --------- | ---------------------------------------- |
| `--ink`   | `--mod-se-ink`   | `#16161A` | `#ECECEF` | Labels, headings, set values             |
| `--ink-2` | `--mod-se-ink-2` | `#56565E` | `#A2A2AC` | Body, secondary, current values          |
| `--ink-3` | `--mod-se-ink-3` | `#8B8B93` | `#74747E` | Section headings, help, off, chevrons    |
| `--off`   | `--mod-se-off`   | `#C8C8CD` | `#45464E` | Off switch track, slider rail, empty box |

### Accent (retired — historical table)

These tokens are no longer defined; admin-ui uses ink (ADR 0050). Kept to read older tickets and mockups.

| Style kit       | `--mod-se-*` (retired) | Light     | Dark      | Where                                               |
| --------------- | ---------------------- | --------- | --------- | --------------------------------------------------- |
| `--accent`      | `--mod-se-accent`      | `#2E4FE8` | `#6B85FF` | Primary button, switch on, slider bead, selection   |
| `--accent-ink`  | `--mod-se-accent-ink`  | `#2E4FE8` | `#93A6FF` | Accent as text                                      |
| `--accent-soft` | `--mod-se-accent-soft` | `#EDF0FE` | `#21243A` | Current rail item, selection bar, focus ring ground |

### Canvas selection (drawn on photos — same in both themes)

| Token                    | Light     | Dark      | Where                                                         |
| ------------------------ | --------- | --------- | ------------------------------------------------------------- |
| `--mod-se-selection`     | `#14937C` | `#14937C` | Selection outline, resize handle border, size badge fill, grid guide, lock badge, locked/hover rings, watermark pick |
| `--mod-se-selection-ink` | `#FFFFFF` | `#FFFFFF` | Resize handle fill, size badge and lock badge text            |

`--mod-se-selection-outline` (`2px solid var(--mod-se-selection)`) is the one "selected" look: the tile open in the Image panel in every gallery type (drawn inside the tile, `outline-offset: -2px`), and the Freeform selection frame (outside it). No dim. Selection mode keeps its own ink ring, as on the canvas.

Retired legacy aliases (the `_app-accent-vars.scss` file that defined them is deleted): `--modula-takeover-accent`, `--modula-takeover-accent-strong`, `--modula-takeover-accent-hover`. The Sass `$modula-takeover-accent*` variables in `editor-shell/styles/_variables.scss` remain only for the Pro Albums editor.

### Meaning (never decorative)

| Style kit     | `--mod-se-*`         | Light     | Dark      | Where                           |
| ------------- | -------------------- | --------- | --------- | ------------------------------- |
| `--note`      | `--mod-se-note`      | `#B4530A` | `#E9A25C` | Live caveat (e.g. iOS autoplay) |
| `--note-soft` | `--mod-se-note-soft` | `#FDF2E6` | `#2E2418` | Caveat ground                   |
| `--danger`    | `--mod-se-danger`    | `#B4362B` | `#F08A7E` | Remove only                     |
| `--good`      | `--mod-se-good`      | `#1E9E62` | `#43C489` | Saved / confirmation            |

### Compatibility aliases (existing consumers)

Older shell tokens still exist and are **wired to the new palette** in `_appearance-vars.scss`:

| Legacy token                                               | Maps to role                               |
| ---------------------------------------------------------- | ------------------------------------------ |
| `--mod-se-canvas-bg`                                       | stage                                      |
| `--mod-se-sidebar-bg` / `--mod-se-sidebar-settings-bg`     | chrome / chrome-2 / surface as appropriate |
| `--mod-se-chrome-border`                                   | line                                       |
| `--mod-se-sidebar-ink` / `--mod-se-chrome-ink`             | ink                                        |
| `--mod-se-sidebar-ink-muted` / `--mod-se-chrome-ink-muted` | ink-2 / ink-3                              |
| `--mod-se-control-border`                                  | line                                       |
| `--mod-se-control-bg`                                      | surface                                    |
| `--mod-se-range-rail-bg`                                   | off                                        |
| `--mod-se-range-track-bg` / `--mod-se-range-thumb-bg`      | accent                                     |
| `--mod-se-preview-bg`                                      | surface (artboard)                         |

Prefer the **semantic** names (`--mod-se-stage`, `--mod-se-ink`, …) in new CSS.

---

## Typography

### Families

| Role      | Token / stack                                                                                                           |
| --------- | ----------------------------------------------------------------------------------------------------------------------- |
| Interface | `--mod-se-font-ui`: `-apple-system, BlinkMacSystemFont, "Segoe UI", Inter, Roboto, "Helvetica Neue", Arial, sans-serif` |
| Machine   | `--mod-se-font-mono`: `ui-monospace, "SF Mono", SFMono-Regular, "JetBrains Mono", Menlo, Consolas, monospace`           |

Use mono for shortcodes, file names, tokens, resolved URLs.

### Sizes and jobs

| Size | Job                                                                    | Weight / tracking / leading |
| ---- | ---------------------------------------------------------------------- | --------------------------- |
| 20px | Pane title (wide chrome)                                               | 600 · `-0.02em` · 1.2       |
| 16px | Gallery name in top bar; compact pane title                            | 600 · `-0.01em`             |
| 14px | Row label / field label outside compact panel                          | 400 or 500 · 1.5            |
| 13px | Values, buttons, inputs, chips, menu items; compact panel field labels | 500 · tabular on numbers    |
| 12px | Help, second lines; compact pane description                           | 400 · 1.5                   |
| 11px | Section headings and counts                                            | 600 · `0.1em` · uppercase   |

### Letter spacing

| Value     | Use                                      |
| --------- | ---------------------------------------- |
| `0.1em`   | All uppercase headings                   |
| `0`       | Default for 11–14px body/UI              |
| `-0.01em` | Gallery name / compact pane title (16px) |
| `-0.02em` | Wide pane titles (20px)                  |

---

## Layout tokens

| Token / value                     | What it sets                                                                                                                                                                        |
| --------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `--mod-se-gut: 16px`              | Panel horizontal gutter                                                                                                                                                             |
| `--mod-se-rail-w: 112px`          | Fixed sidebar rail width; also the header's first column                                                                                                                            |
| `--mod-se-panel-w: 400px`         | Settings panel width (fixed); also the header's second column                                                                                                                       |
| `--mod-se-canvas-gap: 12px`       | Gap between aux + preview. The stage itself has a `32px` inset and the canvas's dark background (`#1c1b19`) in both appearances; the device pill floats `20px` above its foot      |
| `RAIL_LAYOUT_FALLBACKS.railWidth` | Measurement fallback for the fixed rail (`apps/gallery-editor/utils/resolveRailDensity.js`). Not a CSS var.                                                                         |
| `min-width: 1060px`               | App scrolls sideways below this instead of crushing the canvas                                                                                                                      |
| Artboard max-width                | Redesign: full stage width + `18px` inset. Device frames (`960` / `768` / `390`) are for viewport preview modes only — not `general.width` (gallery width sits inside the artboard) |
| `max-width: 64ch`                 | Running prose                                                                                                                                                                       |
| Canvas CQ steps                   | `720` / `600` / `560px` — bars shed detail                                                                                                                                          |

---

## Component contracts

### Buttons

- Height **32px** (mini **28px**).
- Primary: weight 600, accent fill. **One primary per surface.**
- Ghost / plain: weight 500.
- Radius 0. Shadow only when elevated (see Depth).

### Switch

- Size **40×20px**, knob **16px**, travel **20px** (2px inset).
- Optional **On/Off** status text (13px, `--mod-se-ink-2`) beside the track — same ink as settings-row values.
- Motion: `0.16s cubic-bezier(0.32, 0.72, 0, 1)`.
- Phrasing: **on means the thing happens** (no double negatives).
- Round shape allowed (one of two exceptions).
- Implementation: admin-ui [`Toggle`](../../../admin-ui/toggle/) (`modula-admin-toggle`); legacy WP FormToggle sized via `modula-takeover-toggle-appearance`.

### Slider

- Rail **4px**, colour `--mod-se-off` for the **full** track (no accent progress fill).
- Bead **20px** round: accent fill with **3px** surface frame (blue circle inside white/surface ring) + `--mod-se-shadow-sm`.
- Always full width with number box (**34px**) at the end. Never a short slider.

### Segmented

- Buttons **32px** in a **2px** track (`--mod-se-chrome-2`).
- Two to four named options; five+ → select.

### Tabs

- Horizontal **text** tabs (not chrome-track Segmented) — e.g. Desktop / Tablet / Mobile.
- Active only: **1px** `--mod-se-line` border box, **`--mod-se-ink`** label, **6px** accent square.
- Inactive: no border, no square, `--mod-se-ink-3` (dirty may set `is-dirty` class only).
- Hover (inactive): `--mod-se-ink-2`.

### Auxiliary panel (middle column)

Tool column between settings and preview (the hover builder). Same story as the settings panel, on admin-ui tokens; differentiate by **placement + elevation**, not by a second visual language. Its body uses the image panel's `ItemEditCard` cards and admin-ui rows.

**Sort** is an admin-ui `Popover` under the canvas toolbar button: `ChoiceList` (sort by), admin-ui `Segmented` (new images) and a primary `Button` (editor-shell's `CanvasSortPopover`, `editor-shell/styles/_sort-popover.scss`, shared with the Albums editor). **Reorder** is an admin-ui `Dialog` (editor-shell's `CanvasReorderDialog`, shared with the Albums editor), not this middle column: a thumbnail grid on the sunken surface, then Cancel (link) and Save order (primary) in its footer (`editor-shell/styles/_reorder-dialog.scss`).

Implementation: editor-shell [`AuxiliaryPanel`](../../../editor-shell/layout/AuxiliaryPanel.jsx) (`styles/_auxiliary-panel.scss`), `styles/takeover/preview/_reorder-panel.scss` (the tools-column body), `_hover-effect-builder.scss`.

### Text / select / number

- Height **34px** (select / text / number fields).
- Focus: border + **3px** ring (style kit: accent and `--mod-se-accent-soft`; both retired, admin-ui draws it in ink).

### Chips / tokens

- Height **28px**. Chip carries its own count when relevant.

### State pills

- Height **20px**. Accent ground when true; neutral when not. Semantic colour never decorates.
- Primitive: admin-ui `PlanBadge` for the PRO pill — do not reuse `Chip` (28px) for status.

### Field stack

- Label above control + optional 12px help (`FieldStack`). Used by Image edit sidebar and any stacked panel fields.
- When the host opts in (`dirty` / `onReset`): `DirtyMark` in the **20px** gutter (out of flow, same as Settings row) plus a reset-to-default icon immediately after the label. Label, control, and help stay flush.

### Action row

- Flex row, **12px** gap (`ActionRow`) for paired ghost buttons (e.g. Replace / Remove).

### Meta summary

- Thumb **48px** + title + meta line (`MetaSummary`) for attachment cards.

### Three-state box

- **16px**, **2px** border. Mixed selection gets its own mark + count.

### Settings row (signature of the panel)

- Min height **52px**.
- Columns: **label · value · end cell**.
- End cell is **32px** for chevron-only rows. In the compact 300px panel, status toggles use an **auto** end track so Off/On + switch never collide with the label.
- Dirty/default-diff **square**: **6×6px**, radius **0**, accent in the style kit (retired; ink in admin-ui) (`DirtyMark`), in the **20px** gutter — layout must not shift when it appears.
- When the value is off default, a reset-to-default icon (`ResetToDefaultButton`) sits beside the label. On interactive drill rows the reset is a **sibling** of the row hit target (never a nested button) and must not navigate.
- **One target per row:** chevron = navigate; switch = toggle here. Never both.
- Value column on hub drill rows is currently hidden (`shouldShowDrillRowValueSummary`); summary resolvers remain available. Other settings rows still show the current value when present.
- Compact panel ⓘ tip: stays on the **first line** of the label column (`flex-shrink: 0`); label text wraps; tip does not wrap onto its own row.

### Supporting / dependency text

- Help: **12px**, `--mod-se-ink-3`. In the compact 300px settings panel, supplementary `editorDescription` copy lives in the existing ⓘ tip (with `editorTooltip`, without duplication). Do not use ⓘ for copy that should be a clearer control label; keep validation, warnings and action-critical guidance inline.
- Dependency / unlock line: **12px**, same ink, under the control.
- Disabled/dependent: opacity **0.45**, `pointer-events: none`, plus a line naming the setting that unlocks it.

---

## Depth, motion, edges

### Elevation

| Token                | Use                                |
| -------------------- | ---------------------------------- |
| `--mod-se-shadow-sm` | Pressed segment, primary button    |
| `--mod-se-shadow-md` | App frame, menus, artboard         |
| none                 | Rows, fields, cards inside a panel |

### Motion

| Duration                         | Where                         |
| -------------------------------- | ----------------------------- |
| `0.10s`                          | Row hover (instant)           |
| `0.12s`                          | Most hover / colour / opacity |
| `0.16s`                          | Switch knob                   |
| `0.22s`                          | Pane entering from the right  |
| `cubic-bezier(0.32, 0.72, 0, 1)` | Anything that moves in space  |

Respect `prefers-reduced-motion: reduce` — disable motion.

---

## UX rules that outrank taste

1. **Every interactive control row shows its value when one exists** — hub drill rows currently omit the secondary value summary (`shouldShowDrillRowValueSummary`); resolvers remain. Other rows still read as a gallery spec sheet where a value is shown.
2. **One target per row** — chevron XOR switch.
3. **Eyebrow is always the parent** — same slot = way back at every depth.
4. **A setting lives in exactly one place** — cross-links use an exit arrow, not a chevron.
5. **Dead controls look dead** — dimmed + explanatory line.
6. **Labels from the visitor’s side** — “Space between images”, not “Gutter”.
7. **Canvas is the preview** — no separate Preview button for the same truth.
8. **Square vs undo** — accent square = distance from default + reset; history = what you just did.
9. **Destructive acts, then offers undo** — no confirm dialogs for remove.
10. **Bars shed detail rather than wrap** as the canvas narrows.
11. **Every number comes from a scale** (see Four scales).

---

## Agent do / don’t

### Do

- Read this file before any visual change to settings-editor UI.
- Use `admin-ui` primitives for buttons, toggles, ranges, segmented, text, chips, settings rows, and the menu select for selects.
- Inside `AdminUiScope` use `var(--modula-admin-*)`; use `var(--mod-se-*)` for colour, gut, rail, panel, shadows only where the UI renders outside a scope (canvas/artboard, stage, shell chrome). There is no `--mod-ui-*` bridge any more.
- Round unknown sizes to the nearest scale step.
- Verify light and dark (`data-appearance`).
- Keep radius at 0 except switch and slider thumb (round).

### Don't

- Hardcode hex in component SCSS (except when defining tokens in `_appearance-vars.scss` / theme Sass).
- Use WP admin theme colour for Modula chrome accent.
- Invent type sizes, weights, spaces, or heights off-scale.
- Put toggle + chevron on the same row.
- Add ⓘ info tips for copy that should be a clearer label.
- Use shared-scale leftovers (`$mod-space-5` … `$mod-space-14`) in new UI.
- Publish unprefixed CSS variables outside `.modula-settings-editor__app`.
- Add new style-kit controls via `@wordpress/components` when an `admin-ui` primitive exists.

---

## Progressive migration map

| Phase | Zone                      | Notes                                           |
| ----- | ------------------------- | ----------------------------------------------- |
| 0     | This guide + skill wiring | Done when agents can style from docs alone      |
| 1     | Token foundation          | `_appearance-vars.scss`, accent fix             |
| 2     | Shell                     | Stage, top bar, rail, settings panel chrome     |
| 3     | Settings row              | Value summaries, one target, eyebrow            |
| 4     | Controls                  | Button, switch, slider, segmented, input, chips |
| 5     | Canvas chrome             | Toolbar, selection grid, tile trash, toast      |
| 6     | Category panels           | IA/copy from redesign mockup, incremental       |

**admin-ui (ADR 0050):** settings field controls and their row chrome (`components/field/`, `components/schema/`, the hub rows in `components/sidebar/settings-panel/`) are on [`admin-ui`](../../../admin-ui/README.md), mapped by kind in `fieldControlKinds.js` ([03](./03-form-pipeline-and-rendering.md) §6). The rest of the editor (Sort, the hover effect builder, the canvas toolbar, the modals) uses the same `admin-ui` primitives inside `AdminUiScope`; `shared-ui` was removed in editor redesign ticket 17. The control specs above (switch, slider, …) predate the redesign; where they differ, admin-ui and the canvas win.

The former `--mod-se-*` → `--mod-ui-*` bridge (`_mod-ui-bridge.scss`) is deleted: inside `AdminUiScope` read `--modula-admin-*`. Do not use `@wordpress/components` ToggleControl / RangeControl / SelectControl / TextControl / Button for new style-kit controls.

When migrating a zone: match this guide first; then behaviour from the redesign mockup for that zone.

### Phase 6 — remaining IA (incremental)

Structural moves still to do in follow-up PRs (do not invent UI; follow the redesign mockup):

- Settings row **value summaries** for every drill row (resolvers remain; hub presentation currently gated off).
- Positive toggle phrasing (no “Hide …” double negatives).
- Dependency dimming + unlock line on every gated control.
- Filters as chips with live counts; selection bar actions; undo-named status.
- Visitor-facing labels (“Space between images”, not “Gutter”) in PHP docs / enrichment.
- **Lightbox hub:** always starts with **What happens when an image is clicked**. Opening / Controls / Appearance / Text bands are gated on **Open in lightbox** (`lightbox.lightbox === fancybox`). Redesign mockups that skip the master select are incorrect for product. **Enable slideshow** hub toggle + gated **Slideshow options** drill (Pagination / Zoom pattern).
- **Filters hub:** Filter Bar (Filters drill + alignment + position) / Behavior / Appearance / Mobile. No Order section yet. Level-2 tagging is a static callout until the canvas selection bar ships.
- **Interaction hub:** On Hover — Hover effect opens **aux column** builder (editor-shell column); nested = Overlay → Cursor; **Zoom on hover** hub toggle + gated **Zoom options** drill (Pagination pattern); Change the cursor. On Load unchanged. What visitors can do — **Enable download** hub toggle + gated **Download options** drill; Share submenu: **Enable sharing** (`social.enableSocial`, stored) hub toggle + gated headless **Sharing** box (networks + style; Email options in More settings, also gated). Off keeps the network choices; on with none chosen selects X, Facebook, WhatsApp, Pinterest and Email; **Enable comments** hub toggle + gated **Comments options** drill; Motion unchanged. Click open rules stay on Lightbox.
- **Protection hub:** Access (Password hub toggle + gated Password drill) / The image files (Image Guardian + Watermark drills) / Credit (License drill: visual license picker + gallery author/company + Where it shows — no aux panel; `summaryKind: imageLicensing`) / Honesty (`type: note`). Watermark nested = settings + Apply/Remove actions (no master toggle; `enableWatermark` auto-set on Apply); drill summary Applied / Not applied from attachment meta.

Rail one-line helpers, panel intros, and hub/drill help live in [`settings-v2-editor-sidebar-copy.php`](../../../../includes/v2/settings/data/settings-v2-editor-sidebar-copy.php) (codegen → structure JS). [`sidebarV2Meta.js`](../../constants/sidebarV2Meta.js) is resolvers only — see [11-category-hubs-and-visibility.md](./11-category-hubs-and-visibility.md) § Sidebar V2 copy.

---

## Related files

| File                                                                               | Role                             |
| ---------------------------------------------------------------------------------- | -------------------------------- |
| [`editor-shell/styles/_appearance-vars.scss`](../../../editor-shell/styles/_appearance-vars.scss) | Light/dark CSS custom properties |
| [`editor-shell/styles/_theme.scss`](../../../editor-shell/styles/_theme.scss)                 | Sass fallbacks                   |
| [`19-appearance-light-dark.md`](./19-appearance-light-dark.md)                     | Appearance runtime               |
| [`SKILL.md`](../../SKILL.md)                                                       | Cursor skill index               |
