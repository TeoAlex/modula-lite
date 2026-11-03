# Category hubs and visibility

Sidebar **categories** come from PHP `editorNavigation`. Some categories use flat **`groups[]`** lists; others use **`hubSections`** (group, drill, submenu, field, note) for denser navigation. Field and category visibility uses **`visibleWhen`** rules and **`form-rules.json`**.

## Purpose

Hub categories (Layout, Lightbox, Interaction, …) group many schema groups behind drill rows and submenus without flattening the entire sidebar. Visibility hides irrelevant fields per gallery type or toggle state.

## Takeover sidebar

| Concern             | Takeover                                                                                          |
| ------------------- | ------------------------------------------------------------------------------------------------- |
| Shell               | `GalleryTakeoverShell` → `GallerySidebarRail`                                                     |
| Category list       | `TakeoverSidebarNavV2` — left rail (icon, title, docs, appearance)                                |
| Settings column     | `settings-panel/SettingsPanel` — hub / nested drill / item-edit / reorder takeovers               |
| Nested Back + title | `SettingsPanelHeader` / nested frames via `TakeoverSidebarStackContext`                           |
| Hub / nav copy      | PHP `settings-v2-editor-sidebar-copy.php` → structure JS; resolvers in `sidebarV2Meta.js`         |
| Main SCSS           | `editor-shell/styles/_sidebar.scss` + settings-panel styles                                        |

**Takeover layout:** rail (nav) + settings column. The settings column shows the category hub until a drill, toggle-nested frame, image/content-block edit, or Sort takeover is open.

When adding hub UI or copy, implement under **`components/sidebar/settings-panel/`**.

Old two-column `GallerySidebar` + `CategoryHub*V2` / `CategoryPanelContentV2` files were removed. Quarantined modal leftovers live under [`legacy/`](../../legacy/README.md).

## Key files

| File                                                          | Role                                                                |
| ------------------------------------------------------------- | ------------------------------------------------------------------- |
| `includes/v2/settings/data/settings-v2-editor-navigation.php` | Categories, `hubSections`, `visibleWhen`, `auxiliaryPanel`          |
| `includes/v2/settings/data/settings-v2-editor-sidebar-copy.php` | **Single source** for V2 `navHelp` / `panelDescription` / `hubHelp` (the panel no longer shows `panelDescription`) |
| `constants/editorStructure.js`                                | Re-exports generated `SETTINGS_EDITOR_CATEGORIES`                   |
| `constants/sidebarV2Meta.js`                                  | Resolvers only — read copy from generated structure                 |
| `logic/editorCategoryHub.js`                                  | Parses hub sections; collects group keys                            |
| **Takeover**                                                  |                                                                     |
| `components/sidebar/GallerySidebarRail.jsx`                   | Rail + settings column host                                         |
| `components/sidebar/TakeoverSidebarNavV2.jsx`                 | Left nav list                                                       |
| `editor-shell/sidebar/SidebarRailFooter.jsx`                    | Appearance menu, the rail footer's only item                        |
| `components/sidebar/settings-panel/SettingsPanel.jsx`         | Category title and body, item-edit / reorder branches               |
| `components/sidebar/settings-panel/SettingsPanelBody.jsx`     | Hub submenus, then "More settings" accordion sections               |
| `components/sidebar/settings-panel/SettingsPanelItems.jsx`    | Field runs and nested sections; `SettingsPanelAccordionSection`     |
| `components/sidebar/settings-panel/SettingsPanelHubField.jsx` | One hub field row, any kind                                         |
| `components/sidebar/settings-panel/SettingsPanelFieldRows.jsx` | A field run: per-device rows, collapsible groups, single fields    |
| `context/SettingsPanelSectionsContext.js`                     | Open sections by key, kept across tab switches                      |
| `logic/settingsPanelSections.js`                              | Section key, default open state, lock, reset fields                 |
| **Shared**                                                    |                                                                     |
| `context/TakeoverSidebarStackContext.js`                      | Nested frames: `{ title, groupedPaths, hubHelp?, auxiliaryPanel? }` |
| `data/form-rules.json`                                        | Declarative field visibility (`pathPattern` + `when`)               |
| `logic/fieldVisibility.js`                                    | `evaluateWhen`, `isFieldVisible`                                    |
| `logic/categoryVisibility.js`                                 | `isCategoryVisible` for category `visibleWhen`                      |
| `utils/settingsCommandPaletteFilter.js`                       | Command palette visibility and search                               |
| `utils/getGroupedPathsForHubDrillSection.js`                  | Paths for a hub drill section                                       |

## Hub section types

| `type`    | Behaviour                                                                                                                  |
| --------- | -------------------------------------------------------------------------------------------------------------------------- |
| `group`   | One schema group inline                                                                                                    |
| `drill`   | A section that expands in place. Fields from `groupedPaths`, a whole `group`, or `items`                                   |
| `submenu` | Container of nested `group` / `drill` / `field` / `note` items                                                             |
| `field`   | Single field row                                                                                                           |
| `note`    | Static section: heading (`label`) + caption (`text`); no chevron                                                           |

Hub **`visibleWhen`** uses the same shape as form-rules (`path`, `eq`, `in`, `truthy`, `all`, …).

A condition can test editor state outside the settings with **`fact`** in place of `path`; the facts are listed in `EDITOR_FACTS` (`logic/fieldVisibility.js`) and an unknown one hides the field. `galleryPhotoCount` is the number of photos on the live canvas (content blocks and shortcodes excluded), e.g. `{ "fact": "galleryPhotoCount", "eq": 1 }`; no rule uses it since Showcase's Active photo position was removed. A view that shows fact-gated rows calls the fact's hook (`useLiveGalleryPhotoCount`) so it re-renders when the fact changes; the settings panel and Setting search do.

### Canvas grouping

Categories follow the editor redesign canvas: Layout, Lightbox, Filters, Motion, Interact (`interaction`), Protect (`protection`), Instagram, Proofing, Video and CSS. Custom CSS is the CSS category; Speed Up and Presets sit under Layout → More settings. A category with `requiresExtension` (Video: `modula-video`) shows only when that extension is available and enabled (`logic/categoryVisibility.js`).

| Key           | On                | Meaning                                                                                                   |
| ------------- | ----------------- | --------------------------------------------------------------------------------------------------------- |
| `id`          | `submenu`, `drill` | Stable section id, unique in its category (type variants of one section repeat it)                       |
| `role`        | `submenu`         | `hub`: the hub fields, shown first (a labelled hub submenu is a heading in the hub). `more`: "More settings"; each drill in it is one section |
| `items`       | `drill`           | Nested `field` / `drill` entries. The exporter derives `groupedPaths` from them in order                  |
| `nestedUnder` | `drill`           | Host field listed just before the drill; the drill holds that field's dependent settings and starts open  |
| `defaultOpen` | `drill`           | Overrides the default open state (Layout's pagination section starts closed: opening it switches the preview) |
| `headless`    | `drill`           | Set by `$modula_nav_kids` for the hosts in `$modula_nav_headless_hosts` (canvas `HF_NOHEAD`): the box has no header, is always open while the host is on, and the host row's reset covers it. Interact › Share's networks set it directly: they have no host toggle, so the box is always open and each row keeps its own reset |
`logic/settingsStructureHomes.test.js` checks that every stored setting has exactly one home in this structure.

### Settings panel (takeover)

`SettingsPanelBody` renders the `hub` submenus, then the `more` submenu's drills as one admin-ui `Accordion` under "More settings". Inside the hub and inside a section, `SettingsPanelItems` walks `items` in order:

- consecutive `field` entries form one run (`groupSectionItems`). A field's own navigation `visibleWhen` applies first, then the schema rules. Per-device fields share a row through `editorUi.row`;
- a `drill` is a nested section in its own bordered box; a `headless` one is a plain box, and its host row (`hostRowReset`) resets the host and the box;
- `zoomOnHoverToggle` is the Zoom on hover row (not placed since Motion ticket 05: owners only select Motion presets) and `note` a line of text.

A section's open state is keyed `category/submenu id/drill id/…` (`logic/settingsPanelSections.js`) and lives in `SettingsPanelSectionsContext`, above the shell, so it survives tab switches. Its header resets every field of `groupedPaths` (headings excluded), shows the reset dot only while one differs from its default, and shows the PRO pill while its `nestedUpsellGroupedPath` field shows the upsell.

Hub fields (`SettingsPanelHubField`):

| Field control                                       | Row                          |
| --------------------------------------------------- | ---------------------------- |
| `general.type`                                      | `SettingsPanelGalleryTypeRow` (type-change confirm, type help in ⓘ) |
| `toggle`, `toggleWithNested`                        | `SettingsPanelToggleRow`     |
| `select`, `templateLayoutSelect`                    | `SettingsPanelSelectRow`     |
| `segmentedEnum`                                     | `SettingsPanelSegmentedRow`  |
| `color`, `parallaxOverlayColor`                     | `SettingsPanelColorRow`      |
| `positionGrid`                                      | `SettingsPanelPositionGridRow` |
| any other kind                                      | stacked `SchemaFieldRow`     |

Section fields use the stacked `SchemaFieldRow`.

## Visibility

See `data/form-rules.json` and `logic/fieldVisibility.js`. Category-level `visibleWhen` uses `logic/categoryVisibility.js`.
