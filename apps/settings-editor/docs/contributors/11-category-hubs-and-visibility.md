# Category hubs and visibility

Sidebar **categories** come from PHP `editorNavigation`. Some categories use flat **`groups[]`** lists; others use **`hubSections`** (group, drill, submenu) for denser navigation. Field and category visibility uses **`visibleWhen`** rules and **`form-rules.json`**.

## Purpose

Hub categories (Layout, Lightbox, Interaction, …) group many schema groups behind drill rows and submenus without flattening the entire sidebar. Visibility hides irrelevant fields per gallery type or toggle state.

## Takeover sidebar layout V2 vs metabox

Takeover and metabox share the same PHP navigation structure and stack context, but **different React shells** for category navigation and hub rows.

| Concern             | Takeover (V2)                                                                                     | Metabox (legacy panel)                                |
| ------------------- | ------------------------------------------------------------------------------------------------- | ----------------------------------------------------- |
| Shell               | `GalleryTakeoverShell` → `GallerySidebar`                                                         | `SettingsEditorShell` → WordPress `TabPanel`          |
| Category list       | `TakeoverSidebarNavV2` — persistent left column (icon, title, nav helper, docs link, save footer) | `TabPanel` tabs from `getVisibleCategories`           |
| Category body       | `CategoryPanelContentV2`                                                                          | `CategoryPanelContent`                                |
| Hub panel           | `CategoryHubPanelV2` — setting rows with helper text, featured embedded fields                    | `CategoryHubPanel` — classic group cards + drill rows |
| Hub drill           | `CategoryHubDrillRowV2`                                                                           | `CategoryHubDrillRow`                                 |
| Nested Back + title | `GallerySidebar` context header (`sidebar-v2-context-*`)                                          | Inside `CategoryPanelContent` nested branch           |
| Hub / nav copy      | `constants/sidebarV2Meta.js`                                                                      | Category `description` from PHP only                  |
| Main SCSS           | `styles/takeover/_sidebar-v2.scss`                                                                | `styles/metabox/*` + shared `core.scss` field rows    |

**V2 layout:** two always-visible columns inside `GallerySidebar` — nav column + settings column. The settings column shows an **“Editing”** header (category title + optional panel description from `sidebarV2Meta`) until a hub drill or toggle-nested frame is pushed; then the header switches to **Back** + parent label + nested frame title while `CategoryPanelContentV2` renders only the nested fields.

When adding hub UI or copy, implement **V2 components under `components/sidebar/`** for takeover; keep metabox on the legacy `CategoryHub*` / `CategoryPanelContent` paths unless you intentionally port both shells.

## Key files

| File                                                                  | Role                                                        |
| --------------------------------------------------------------------- | ----------------------------------------------------------- |
| `includes/v2/settings/data/settings-v2-editor-navigation.php`         | Categories, `hubSections`, `visibleWhen`, `auxiliaryPanel`  |
| `constants/editorStructure.js`                                        | Re-exports generated `SETTINGS_EDITOR_CATEGORIES`           |
| `constants/sidebarV2Meta.js`                                          | Takeover V2 nav helpers, panel intros, hub row helper lines |
| `constants/takeoverCategoryIcons.js`                                  | Category icons for `TakeoverSidebarNavV2`                   |
| `logic/editorCategoryHub.js`                                          | Parses hub sections; collects group keys                    |
| **Takeover V2**                                                       |                                                             |
| `components/sidebar/GallerySidebar.jsx`                               | Two-column sidebar orchestrator                             |
| `components/sidebar/TakeoverSidebarNavV2.jsx`                         | Left nav list + help footer                                 |
| `components/sidebar/CategoryPanelContentV2.jsx`                       | Category body, nested stack fields                          |
| `components/sidebar/CategoryHubPanelV2.jsx`                           | Hub rows (embedded field, toggle, drill, submenu)           |
| `components/sidebar/CategoryHubDrillRowV2.jsx`                        | Drill row → `pushFrame`                                     |
| `components/sidebar/CategoryHubToggleNestedRowV2.jsx`                 | Hub `toggleWithNested` — whole row opens nested panel       |
| `components/sidebar/CategoryHubSettingRowV2.jsx`                      | Shared hub row chrome (label, helper, trailing control)     |
| `components/sidebar/HubV2FieldControl.jsx` / `HubV2ToggleControl.jsx` | Compact controls inside hub rows                            |
| **Metabox (legacy)**                                                  |                                                             |
| `components/CategoryHubPanel.jsx`                                     | Hub: inline groups, drill rows, submenus                    |
| `components/CategoryHubDrillRow.jsx`                                  | Drill row → `pushFrame`                                     |
| `components/CategoryPanelContent.jsx`                                 | Flat category body + nested stack (includes Back UI)        |
| **Shared**                                                            |                                                             |
| `context/TakeoverSidebarStackContext.js`                              | Nested frames: `{ title, groupedPaths, auxiliaryPanel? }`   |
| `data/form-rules.json`                                                | Declarative field visibility (`pathPattern` + `when`)       |
| `logic/fieldVisibility.js`                                            | `evaluateWhen`, `isFieldVisible`                            |
| `logic/categoryVisibility.js`                                         | `isCategoryVisible` for category `visibleWhen`              |
| `utils/settingsCommandPaletteFilter.js`                               | Palette index aligned with visibility                       |
| `utils/getGroupedPathsForHubDrillSection.js`                          | Paths for a hub drill section                               |
| `utils/commandPaletteHubNavigation.js`                                | Palette → hub drill targets                                 |

## Hub section types

| `type`    | Behaviour                                                                                                                  |
| --------- | -------------------------------------------------------------------------------------------------------------------------- |
| `group`   | Renders `SettingsGroupCard` for one schema group inline                                                                    |
| `drill`   | Row opens nested sidebar with `groupedPaths` or whole `group`                                                              |
| `submenu` | Container of nested `group` / `drill` / `field` items                                                                      |
| `field`   | Single field row in hub (rare); in takeover V2 use `fieldPresentation: 'embedded'` for a featured card with inline control |

Hub **`visibleWhen`** uses the same shape as form-rules (`path`, `eq`, `in`, `truthy`, `all`, …).

### Hub field presentation (takeover V2)

`CategoryHubPanelV2` branches on `section.type === 'field'`:

| Field control                                             | V2 row component                                                     | Notes                                                   |
| --------------------------------------------------------- | -------------------------------------------------------------------- | ------------------------------------------------------- |
| `embedded` (`fieldPresentation` / `hubFieldPresentation`) | `CategoryHubSettingRowV2` `variant="featured"` + `HubV2FieldControl` | Large inline control (e.g. gallery type select)         |
| `toggleWithNested`                                        | `CategoryHubToggleNestedRowV2`                                       | Whole row opens nested stack; toggle on row             |
| `toggle`                                                  | `CategoryHubSettingRowV2` + `HubV2ToggleControl` trailing            | Label + helper left, switch right                       |
| other                                                     | `CategoryHubSettingRowV2` + compact `HubV2FieldControl`              | Trailing control; upsell blurb omitted on trailing cell |

Helper text resolves via **`getSidebarV2HubRowHelp`** (`sidebarV2Meta.js`): keyed by `groupedPath`, `drill:${label}`, or `group:${group}`, then falls back to `field.editorDescription`.

## Form rules (`form-rules.json`)

Each entry:

```json
{
	"pathPattern": "^slider\\.autoplaySpeed$",
	"when": {
		"all": [
			{ "path": "general.type", "eq": "slider" },
			{ "path": "slider.autoplay", "truthy": true }
		]
	}
}
```

`fieldVisibility.js` matches `groupedPath` against `pathPattern` (regex) and evaluates `when` against current form values.

Category-level rules live on **`editorNavigation.categories[].visibleWhen`** (codegen → structure JS).

## Data flow

```text
form.values + SETTINGS_EDITOR_CATEGORIES
  → isCategoryVisible(category) → takeover nav (V2) or metabox TabPanel
  → isFieldVisible(field, values, editor) → field rows + palette
  → hub: CategoryHubPanelV2 (takeover) | CategoryHubPanel (metabox)
        → drill → TakeoverSidebarStackContext → nested fields in panel content V2/V1
```

## How to extend

### New hub drill section

1. Add section to `settings-v2-editor-navigation.php` under category `hubSections`.
2. Set `groupedPaths` or `group`; optional `visibleWhen`, `icon`, `label`.
3. Regenerate editor structure. Icons map via `constants/takeoverHubSectionIcons.js`.
4. For takeover helper copy under the drill row label, add an entry to **`SIDEBAR_V2_HUB_ROW_HELP`** in `constants/sidebarV2Meta.js` (`drill:${label}` or `group:${group}`).

### New takeover category nav helper / panel intro

Add keys to **`SIDEBAR_V2_CATEGORY_NAV_HELP`** and **`SIDEBAR_V2_CATEGORY_PANEL_DESC`** in `constants/sidebarV2Meta.js` (category `name` slug). Falls back to PHP `description` when omitted.

### New field visibility rule

1. Prefer **`visibleWhen`** on the field in `settings-v2-document.php` if single-field.
2. For cross-field patterns, add entry to **`data/form-rules.json`**.
3. Verify command palette still finds the field when visible (`buildSettingsCommandPaletteIndex.js`).

### Omit field from hub drill list

Set **`omitFromSchemaGroupDrill: true`** in `editorFieldUi.js` for that `groupedPath`.

## Related docs

- [03-form-pipeline-and-rendering.md](./03-form-pipeline-and-rendering.md) § nested sidebar
- [04-adding-fields-and-features.md](./04-adding-fields-and-features.md)
- [08-form-state-save-and-undo.md](./08-form-state-save-and-undo.md) — validation skips hidden fields

## Manual test checklist

- [ ] Category hidden when `visibleWhen` false (e.g. Video category)
- [ ] Takeover: left nav shows icon + helper; active category persists while drilling
- [ ] Hub drill opens correct fields; Back in V2 context header returns to hub
- [ ] Embedded hub fields (e.g. gallery type) render in featured card on takeover
- [ ] Metabox: hub drill Back still works via `CategoryPanelContent`
- [ ] Form rule hides field when dependency toggle off
- [ ] Command palette does not list hidden fields
- [ ] Changing gallery type updates visible categories and fields
