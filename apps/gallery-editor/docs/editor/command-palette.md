# Command Palette

## Access

- **Shortcut:** `Cmd+K` (macOS) / `Ctrl+K` (Windows/Linux)
- **Search button** in top bar (Takeover mode)
- Component: `SettingsCommandPalette` (lazy loaded)

## What users can search

The index (`buildSettingsCommandPaletteIndex`) includes:

| Entry type   | Example                                    |
| ------------ | ------------------------------------------ |
| **category** | "Layout", "Lightbox"                       |
| **group**    | "Captions & titles", "Slider"              |
| **field**    | Any field with `editorLabel` in the schema |

Search is fuzzy on text blobs (title, category, description).

## Behavior on selection

1. Switches the active tab/category in the sidebar.
2. Opens drill-down if needed (hub navigation).
3. Scrolls to the field row (`scrollSettingsEditorTargetIntoView`).
4. Closes the palette.

## Support scenarios

| Issue                              | Response                                                                                                                     |
| ---------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| "Can't find setting X"             | Suggest Command Palette; some settings are hidden when `visibleWhen` is not met (e.g. slider settings when type is Masonry). |
| "Palette won't open"               | Check focus in input/textarea — hotkey is disabled in certain fields (`isModulaSettingsCommandPaletteKeyScope`).             |
| "Finds setting but I can't see it" | Wrong gallery type or parent toggle disabled; navigate manually to the indicated category.                                   |

## Files

- `components/SettingsCommandPalette.jsx`
- `utils/buildSettingsCommandPaletteIndex.js`
- `utils/settingsCommandPaletteFilter.js`
- `utils/commandPaletteHubNavigation.js`
- `hooks/useCommandPaletteHotkey.js`
