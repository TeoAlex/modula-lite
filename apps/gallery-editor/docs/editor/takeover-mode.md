# Takeover mode

The primary full-screen editing mode for Modula v2 galleries.

## Activation

Takeover is enabled from PHP/JS config (`useModulaSettingsEditorConfig().takeover === true`). When active, `GallerySettingsShellRouter` loads `GalleryTakeoverShell` instead of the tab metabox.

## Screen layout

```
┌─────────────────────────────────────────────────────────────┐
│ Top bar: ← WP | Undo/Redo | Gallery title | Shortcodes | 🔍 │
├──────────────┬──────────────────────────┬───────────────────┤
│   Sidebar    │  Auxiliary panel (opt.)  │   Live preview    │
│   categories │  Hover builder, reorder  │   + upload drop   │
│   + settings │                          │   + item toolbars │
├──────────────┴──────────────────────────┴───────────────────┤
│ Save footer: viewport, appearance, save status              │
└─────────────────────────────────────────────────────────────┘
```

## Sidebar

- **Categories** = tabs from `SETTINGS_EDITOR_CATEGORIES` (Layout, Lightbox, …) in `TakeoverSidebarNavV2`.
- **Settings column** — `SettingsPanel` hub rows with toggle, drill, or nested stack.
- **Navigation stack** — `TakeoverSidebarStackContext` keeps breadcrumb state in drill-down; Back returns to the previous level.

### Auxiliary panel (middle column)

Opens when:

- you enter **Hover** (Hover Effect Builder);
- you open **Reorder** from the preview chrome;
- a field has `auxiliaryPanel` in the navigation schema.

`TakeoverAuxiliaryPanelHost` routes by `descriptor.kind`.

## Live preview

`GalleryTakeoverLivePreview` mounts the React gallery with:

- the same Redux/store selectors as the frontend;
- admin toolbar on items (edit, "Remove from gallery" with Undo);
- lightbox preview when the Lightbox category is active;
- custom grid zoom controls when type is `custom-grid`;
- empty state when there are no images.

### Preview viewport

Controlled from the footer (not a saved setting):

| Viewport | Typical preview width |
| -------- | --------------------- |
| Desktop  | 100% container        |
| Tablet   | ~768px                |
| Mobile   | ~375px                |

## Autosave and saving

- `TakeoverSettingsAutosave` — persists `modula_settings_v2` on interval / blur.
- `TakeoverSaveStatusContext` — status indicator (saving, saved, error).
- Post publish status — editor document status in the takeover topbar (`publish` | `draft` | `private`).
- Editor permalink — deferred; not currently shown in takeover (slug/view via listing Quick edit / View on site until remounted).

## Undo / Redo

`SettingsUndoRedoControls` in the top bar — current session history on form state; does not replace WordPress revisions.

## Command Palette in Takeover

Same as tab mode: `Cmd/Ctrl+K` opens global settings search.

## Proofing lock

The shell stays when a gallery is locked for proofing. While `ProofingModeContext.isLocked` and `isManagerOpen` hold and the user has proofing capabilities, `ProofingManagerSlot` mounts Pro's proofing manager modal (Summary and Invitations) over it. A gallery that opens locked opens with the manager on top; "Open proofing" under Proofing → Client proofing reopens it. See [14-proofing-manager.md](../contributors/14-proofing-manager.md).

## URL hash

`getTakeoverStateFromLocationHash` — the active category can be restored from the URL hash on reload.

## Support debugging

| Symptom                             | Check                                                          |
| ----------------------------------- | -------------------------------------------------------------- |
| Empty preview                       | Items in store? `hasGalleryPreviewImageRows`                   |
| Sidebar not updating on type change | `visibleWhen` on categories                                    |
| Auxiliary panel not appearing       | `useTakeoverAuxiliarySync` + `stackDepth`                      |
| Hover builder without preview       | `hoverEffectBuilderActive` + at least one image row in gallery |

## Key files

- `components/shell/GalleryTakeoverShell.jsx`
- `components/sidebar/GallerySidebarRail.jsx`
- `components/sidebar/settings-panel/SettingsPanel.jsx`
- `context/TakeoverSidebarStackContext.js`
- `context/TakeoverAuxiliaryPanelContext.js`
