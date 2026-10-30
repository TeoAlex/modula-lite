# Modula admin UI

Modula's one design system ([ADR 0050](../../docs/adr/0050-admin-ui-is-the-one-design-system.md)): the redesigned admin screens (Modula Settings, Extensions, Getting Started, Insights) and both editors, the gallery editor and the Pro Albums editor. The public gallery takes nothing from it; `apps/frontend-gallery` keeps its own spacing and radius tokens.

In the editors, render admin-ui controls inside editor-shell's `AdminUiScope`, which supplies `AdminUiRoot` with the editor's light or dark appearance and takes no part in layout.

Source of truth: the "Modula Layout Panel Redesign" canvas. The Settings artboard is the reference for the site-wide screens and "1 · Editor" for the editor primitives; extend this library when other artboards are redesigned instead of styling screens locally.

## Use

```js
import { AdminUiRoot, SettingsCard, SettingsRow, Toggle } from 'admin-ui';
```

```scss
@use '../../admin-ui/styles';
```

The styles bundle the Figtree font (SIL OFL 1.1, `fonts/figtree/OFL.txt`) as a variable woff2 with the Latin and Latin Extended subsets. wp-scripts emits the font files next to the app's bundle, so wp-admin makes no Google Fonts request. A single-line control that puts an icon beside its label includes the `control-label` mixin (`styles/_mixins.scss`), which drops the label's leading so the icon centres on the text and not up to a pixel below it.

Render everything inside `AdminUiRoot`. Tokens (`--modula-admin-*`) exist only on its container, and component rules are scoped under it so they outrank wp-admin form styles without `!important`.

`AdminUiRoot` is light unless the page passes `appearance="dark"`, which applies the dark token set (`.modula-admin-ui.is-dark` in `styles/_tokens.scss`). admin-ui keeps no preference: the page resolves light, dark or system first. Editor screens use the editor's appearance preference (`apps/editor-shell/appearance/`); Modula Settings stays light. A new color token needs a dark value, and `styles/tokens.test.js` checks that text pairs reach 4.5:1 in both themes.

| Export | Role |
| --- | --- |
| `AdminUiRoot` | Page container that scopes the tokens; `appearance` (`light` or `dark`, resolved) picks the token set |
| `Toggle` | Switch (`role="switch"`), 44px hit target |
| `Checkbox` | Native checkbox; `bordered` for the chip style; `indeterminate` draws a dash (a select-all with some rows chosen) |
| `Segmented` | One-of-several pressed buttons; name the group. An option's `count` follows its label, as "(24)"; an option with an `icon` shows only the icon, named by its label (device switch: `DesktopIcon`, `TabletIcon`, `PhoneIcon`) |
| `TextInput`, `Select`, `Textarea` | Fields with an `error` message wired to `aria-describedby` |
| `UnitInput` | Typed number and its unit in one field (gallery width). The unit is fixed muted text that also describes the number; there is no unit menu |
| `Button` | `primary`, `secondary`, `ghost` (plain text action), `danger`, `link` (underlined text action); `href` renders a link |
| `CopyField` | Read-only value with Copy / Copied / Copy failed |
| `SettingsCard`, `SettingsRow`, `SettingsGroup` | Card, label-and-control row, nested group |
| `LockedCard`, `PlanBadge` | Pro card in Lite: disabled fieldset, plan badge, Upgrade. `PlanBadge` is also the editor's PRO pill: `tone="outline"` (section header) or `"solid"` (locked setting), `lock` adds the lock icon, and with `onClick` it is a button (the upsell). Pass the plain pill (no `onClick`) as the `badge` of `AccordionSection`, `MenuItem` or `PresetTiles`, which sit inside buttons |
| `AdminPage`, `PageHeader` | Page with header, nav column and content; without `nav` the content is the single column; `lead` goes above the section title; `tabs` goes under the header. The header shows the save state and Save when given a `saveState`; without one (controls that save at once) it shows only the title and its children |
| `PageTabs` | Tab row under the header; `current` names the tab shown, marked `aria-current="page"`. By default, links to Getting Started, About us, Partners and Extensions (its own list of the four pages; full page loads). A page with its own sections (the Content page) passes `tabs` and names the row with `label`: a tab with `href` is a link, one without is a button that calls `onSelect(slug)`; `count` follows the label as "(24)" and `badge` (a `PlanBadge` without `onClick`) sits beside it. Not the in-page `Tabs`, which own their panels. Pass it as `AdminPage`'s `tabs`, or under a `PageHeader` |
| `Nav`, `NavHeading`, `NavItem` | Section navigation; the current item has `aria-current="page"` |
| `SearchField`, `SearchResults` | Nav search and its results (name and path, "No setting matches") |
| `Toast` | Polite message at the bottom of the viewport, `success` or `error`; asks the parent to clear it (3.5s, errors 8s). An `action` (`{ label, onClick }`, Undo) adds a button; the toast then stays 8s, waits while hovered or focused, and goes when the action is used |
| `ConfirmDialog` | Modal `<dialog>` before a destructive action or a choice with wide effect: title, consequence, Cancel and the action. Focus starts on Cancel and returns where it was; Escape cancels. A choice that removes nothing takes `confirmVariant="primary"`; `secondaryLabel` / `onSecondary` add a narrower answer between Cancel and the action. While `busy` the buttons are disabled and Escape does nothing; `cancelOnOutsideClick` makes a backdrop click cancel too (the Content page's destructive confirms), never while busy |
| `UpsellPopover` | Small upsell a locked row or option opens: a non-modal `<dialog open>` placed next to its `anchor`, with no dim: lock, title, plan `line`, "Not now" and the call to action (`ctaLabel`, `ctaHref`, a link in a new tab). Focus starts on Close once it is placed; Escape, Close and "Not now" return it to the anchor, a click outside (the anchor included) or Tab out leaves it; each calls `onClose` |
| `Dialog` | Large modal `<dialog>` (the editor's Add media dialog): title, `headerContent` (a `TabList`) and Close (`closeLabel` names it, "Close" by default), then a body that fills the rest. The page behind is inert, so focus stays inside; it starts on `[data-autofocus="true"]` or Close, and returns to the opener; Escape and Close call `onClose`. The body renders only while open. `size="small"` fits its content (the Content page's select-all chooser, Apply preset); `closeOnOutsideClick` makes a backdrop click call `onClose`, unless `closeDisabled` |
| `Tabs` | Tabs inside a section (WAI-ARIA tabs, arrow keys) on the segmented track; `aside` puts a note at the end of the tab line. A tab's `badge` follows its label (a `PlanBadge` without `onClick`) |
| `TabList`, `TabPanel` | The two halves of `Tabs`, joined by one `id`, for a tab list that sits apart from its panel (a `Dialog` header) |
| `ExpandableRow` | Card row whose button (`aria-expanded`) reveals more settings |
| `IconNote` | Help or status line led by an info icon, for row help and card notes |
| `Matrix` | Checkbox grid with row and column headers, disabled and not-applicable cells and "Show N more" |
| `ImagePicker` | Thumbnail (or empty frame) with Choose / Replace and Remove; the caller opens the media library |
| `Range` | Slider with its value and unit read out after it; the unit is its own `.modula-admin-range__unit` span, unstyled, for a host to restyle. `readout` reads out in place of the value ("All" for 0, or a stored value past the slider's end). With `units` the readout is the editor's unit box (value and a unit menu); the caller converts the value when the unit changes |
| `TokenPicker` | Removable chips plus a search combobox whose results add one; the caller searches |
| `Chip` | Pill with a label and, with `onRemove`, a remove button named by `removeLabel` |
| `ColorField` | Swatch button (`aria-expanded`) that opens preset swatches, a hex field, "+ Custom" (the browser's picker) and opacity (its value on the caption line, a checkerboard-to-colour bar, then the slider) under it; the value is the stored CSS colour (hex, or `rgba()` when translucent). Escape closes the panel. The caller owns `open` and passes `presets`; `opacity={false}` keeps a hex-only setting hex, and `clearLabel` adds a button that empties the value |
| `PresetTiles` | One-of-several tiles (pressed buttons) in 2–4 columns, each with an optional preview, description line and badge; name the group |
| `ChoiceList` | One-of-several full-width rows as a radio group (the editor's Sort by popover): a ring before each label, filled on the chosen row, and an optional badge; `disabled` turns every row off; name the group. Only the chosen row is a tab stop; the arrow keys, Home and End move focus, and Space, Enter or a click chooses (focus alone never chooses). In a `Popover`, focus starts on the chosen row |
| `ResetButton` | The reset dot: marks a change and becomes a cross on hover or focus; `label` names it ("Reset Lightbox to defaults") |
| `Popover` | Panel anchored under its trigger (`trigger` receives the props to spread on the button), or above it with `side="top"` (a trigger at the window's foot). Focus moves in; Escape closes and returns focus; a click outside or Tab closes. `usePopoverClose` closes it from inside. A panel that opens on hover (the Content page's row preview) passes `focusOnOpen={false}` and leaves focus where it is |
| `Menu`, `MenuGroup`, `MenuItem` | Menu button's menu on `Popover` (passes `align` and `side`): arrow keys, Home and End; an item with `checked` is a `menuitemradio`, and with `checked` and `toggle` a `menuitemcheckbox`; choosing closes and returns focus, unless the item has `keepOpen` (several picks in a row). An item's `description` is a muted line under its label; `onHighlight` runs when the pointer or focus reaches it (a preview); `destructive` draws it in the danger colour. A `MenuGroup` without `label` is set apart by its divider alone (the Content page's ⋮ menu) |
| `Accordion`, `AccordionSection` | "More settings" sections that expand in place: heading button (`aria-expanded`) with title, `badge` and chevron; `onReset` adds the reset dot beside it; `icon` puts a decorative icon first in the header (`SubgroupIcon`, the ↳ of a box of dependent settings) |
| `Table` | Data table (the Content page's list) that knows nothing about its rows: `columns` render each cell under a capitalised head. `selection` adds row checkboxes and a select-all head, indeterminate while some shown rows are chosen; it selects every shown row from none and clears otherwise. `onChange` also receives `{ selectAll }`, true when the head made the change (a page with its own select-all rule, the listing chooser); `isSelectable` leaves a row without a checkbox and out of select-all. A column's `filter` makes its head a column filter: a `Menu` of checkbox items that stays open while picking, marked with the count while active, with Clear. `expandedRowId` and `renderExpansion` put an expansion row (Quick Edit) under that row: it traps nothing, takes focus on open, asks to close on Escape (`onExpansionClose`; not the Escape that ends an IME composition) and returns focus to the opener. `loading` shows `Skeleton` rows; no rows shows `emptyMessage` |
| `TableHoverLine` | A cell's reserved second line: its children rest there and `hover` takes their place while the row is hovered or has focus, in the same slot, so the row keeps its height. The hover content stays focusable and focusing it shows it |
| `StatusDot` | Status as a decorative dot and its label: `publish` green, `draft` hollow ring, `private` dark grey, `trash` pale grey (any other status: the pale grey dot). `hint` adds a muted line that starts under the dot (the password hint); without `label`, only the dot (a filter option's icon) |
| `Pagination` | The content table's footer, controlled: range text ("1–20 of 33", or the count and `noun` on one page, "33 galleries"), "Show N per page" as a menu select (10, 20, 30, 50, 100 by default) and page buttons, the current one filled, between Previous and Next. Past seven pages the run collapses to first, last and the current page's neighbours around an ellipsis, always seven slots. The arrows are `aria-disabled` at the ends, so they keep focus. A per-page change calls `onPerPageChange` and then `onPageChange(1)` unless already on page 1; the caller saves rows per page |
| `UpsellPanel` | The section upsell (a Pro-only Content section without Pro): the PRO pill, `title`, `text`, `benefits` with checks, "Included in" the `plan` and "Get" the plan, a link that opens `upgradeUrl` in a new tab, beside three decorative example `images` (`caption`, and `picked` for a green check). No prices. `licenseUrl` adds "I already have a license key"; `note` a muted line under the actions (the money-back guarantee). The page supplies the padding around it |
| `LicenseExpiredBanner` | `role="status"` banner while the PRO license is `expired` or in `renewal_grace` (any other `licenseState` renders nothing; the caller decides whether a license exists), with Renew PRO opening `renewHref` in a new tab. `variant="canvas"` (default) is the gallery editor's strip under the canvas toolbar with its wording; `"page"` is the Content page's box with `count` galleries that use PRO features, worded for expiry or grace. `className` places it in the host layout |
| `PositionPad` | Nine places on an image (watermark position) as a radio group; arrow keys move and choose, the `mark` sits in the chosen place; an unknown value checks no place |
| `Skeleton`, `SkeletonCard`, `NavSkeleton` | Decorative (`aria-hidden`) placeholders while a page loads: one bar, a settings card of rows, the nav column (render it inside `Nav`). The page announces the loading state itself |
| `CheckIcon`, `CloseIcon`, `ExternalIcon`, `InfoIcon`, `LockIcon`, `WarningIcon` | Decorative icons, alongside the device and `SubgroupIcon` ones above |
| `Notice` | Tinted message inside a card: `warning` (amber) or `error`. `onDismiss` adds a close button (named by `dismissLabel`); the caller removes the notice |
| `Tooltip` | Short help beside a control (the editor's ⓘ): `trigger` receives the props to spread on the button. Opens on hover and focus, Escape hides it; it describes the trigger (`aria-describedby`, kept in the page while hidden), ignores the pointer and takes no focus. Fixed to the window next to the trigger, so a scrolling panel does not clip it |
| `Spinner` | Decorative (`aria-hidden`) turning ring while something loads; put it in a `role="status"` region that says what loads. Still with reduced motion |
| `BrandLoader` | The Modula logo as a loader (the editors' shell fallback and settings load): the mark's six blades slide out and back in turn while it turns, and the "Modula" wordmark beside it (cut from `assets/images/modula-logo-black.webp` by a mask) fills from faint to the text colour, left to right, on a loop; `size` in px (40), the wordmark half as tall. Both are decorative; `label` is visually hidden text, so put the loader in a `role="status"` region. With reduced motion the mark is still and the wordmark filled. The pre-React boot shell (`Takeover_Boot_Shell`, PHP) draws the same logo, and `BrandLoader.test.js` keeps the two in step |
| `Steps` | Numbered instructions; each child is one step |
| `Disclosure` | Text button with a chevron that shows or hides the content under it (`aria-expanded`) |
| `NotificationCenter` | Header bell (avatar and count) with an off-canvas dialog of notifications: open one for its message and actions, Dismiss, Dismiss all, "You’re all caught up"; focus stays inside, Escape closes. The caller owns the data |
| `NotificationsBell` | `NotificationCenter` connected to the WPChill notification center: polls `route` (`WPCHILL_NOTIFICATIONS_ROUTE`), dismisses through it and runs the notifications' actions. The page passes `iconSrc` (the WPChill bear) and `route`; no `iconSrc`, no bell and no request. Needs the page's `QueryClientProvider` |

`CopyField` takes `multiline` for commands and config files.

At 782px and below (the wp-admin mobile breakpoint) `AdminPage` stacks the nav above the content; a single-column page keeps its one column with the narrower gutter.

`SettingsRow` renders `<label for={controlId}>`. Give the control that id. For a `Segmented` group, which a label cannot name, pass `labelElement="span"` to the row and `aria-labelledby={rowLabelId(controlId)}` to the group. `CopyField` names its button through `copyLabel`, so its row also uses `labelElement="span"`. `ImagePicker` is a group named the same way, since its buttons keep their own names. Row help has the id `rowHelpId(controlId)`. A row's `description` is a short line under its label (a status, or a link such as "Get a key"), with the id `rowDescriptionId(controlId)`.

Disabled state comes from the native element (`:disabled`), so a `<fieldset disabled>` such as `LockedCard` disables and dims every control inside it.

## Demo page

With `SCRIPT_DEBUG` on, wp-admin has a hidden page at `admin.php?page=modula-admin-ui-demo` that shows every control in every state. Build it with `npm run build:admin-ui-demo`.
