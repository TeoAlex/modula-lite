# Takeover mode

The primary full-screen editing mode for Modula v2 galleries.

## Activation

The takeover is the only React gallery editor: when the modern editor is on, `GalleryTakeoverMount` loads `GalleryTakeoverShell` (`config.takeover` is always `true`). The `modula_gallery_takeover_ui` filter and the tab metabox mode were removed (ticket 60).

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

## Saving

- Editor save (ADR 0059) — settings, items (layout, order, metadata, added and removed images), title and status are stored only by the top bar's Save or Cmd/Ctrl+S (`EditorSaveSessionProvider`); leaving with unsaved changes asks first, and a recovery copy in the browser offers them back on reopen.
- `TakeoverSaveStatusContext` — the write queue the parts' requests run through (and writes an older Pro still queues); the top bar merges its status with the editor save (`useEditorSaveStatus`).
- Post publish status — editor document status in the takeover topbar (`publish` | `draft` | `private`).
- Editor permalink — deferred; not currently shown in takeover (slug/view via listing Quick edit / View on site until remounted).

## Undo / Redo

Undo/Redo in the top bar (`TopBarHistory`) — current session history on form state; does not replace WordPress revisions.

## Setting search

"Find a setting…" in the settings panel searches every setting the panel can show (`logic/settingSearch.js`).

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
