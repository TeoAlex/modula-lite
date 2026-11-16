# Settings Editor — Overview

## What it is

**Settings Editor** is the React application that replaces the classic Modula metabox for configuring galleries. It runs in the WordPress admin on the gallery post type (`modula-gallery` or the configured equivalent).

Users configure:

- global gallery settings (`modula_settings_v2`);
- gallery items (images, content blocks, video);
- a live preview of the final appearance.

## Operating modes

### 1. Takeover (full-screen editor)

The only React editor: `GalleryTakeoverMount` loads `GalleryTakeoverShell`. The old metabox mode (`modula_gallery_takeover_ui` = false) was removed; the filter is ignored.

Key components:

| Component                    | Role                                                         |
| ---------------------------- | ------------------------------------------------------------ |
| `GalleryTakeoverShell`       | Main layout: top bar + sidebar + preview                     |
| `GalleryTakeoverTopBar`      | Back, save state + history, undo/redo, title, status, embed  |
| `GallerySidebarRail`         | Category rail + settings column (`SettingsPanel`)            |
| `GalleryTakeoverLivePreview` | React gallery preview using the same runtime as the frontend |
| `TakeoverAuxiliaryPanelHost` | Middle panel for Hover Builder, reorder, etc.                |
| `GallerySettingsSavePart`    | Registers the settings with the editor save (Save button)    |

### 2. Proofing manager

When client proofing is on and the gallery is locked, Pro's proofing manager opens as a modal over the normal editor: Summary (client selections) and Invitations. The proofing settings (min/max selections, messages) stay in the settings panel.

## Editor features (not JSON settings)

### Live preview

- Renders the gallery with `gallery-shared` (same layouts as on the site).
- **Viewport switcher:** desktop / tablet / mobile — affects preview only, not a saved setting.
- **Editor appearance:** Light / Dark / System menu for editor chrome around the preview (not a gallery setting). See [19](../contributors/19-appearance-light-dark.md).
- Each tile has a "Remove from gallery" trash button (hover or keyboard focus); an Undo toast and the editor history can put the image back.
- **Selection mode:** Select multiple shows a grid of checkbox thumbnails instead of the preview; Bulk edit acts on the selection.
- An empty gallery shows "No images yet" with an Add images button.

### Sidebar hub

Hierarchical navigation via `SettingsPanel`:

- **Embedded field** — large inline control (e.g. gallery type, filter list).
- **Drill** — sub-menu with multiple settings from a group.
- **Toggle + nested panel** — enable a feature + detailed options panel.

`visibleWhen` hides sections when the gallery type or another setting does not match.

### Hover Effect Builder

Dedicated auxiliary panel (`kind: hoverEffectBuilder`, opened via Customize under the Motion tab's Hover menu).

Visual configuration of the `hover.builder` object:

- card treatment (zoom, grayscale, lift);
- hover overlay;
- title / caption / social positions on the image;
- per-slot entrance animations.

### Image and item management

See [image-management.md](./image-management.md).

### Bulk Edit

`BulkEditModal` — bulk edit metadata for multiple selected images (Pro).

### Custom CSS AI

`CustomCssAiModal` — AI assistant for generating custom gallery CSS (`style.customCss`).

### Undo / Redo / Save

- Undo/redo for changes in the current session; history continues across a save.
- Changes are unsaved until Save in the top bar (or Cmd/Ctrl+S) stores them (ADR 0059). Unsaved changes are kept in this browser and offered back on reopen.

### Gallery type change

`GalleryTypeChangeConfirmModal` — confirmation when the user changes `general.type`; some layouts may need reconfiguration.

## Relevant files

| File                                            | Purpose                        |
| ----------------------------------------------- | ------------------------------ |
| `components/shell/GalleryTakeoverMount.jsx`     | Takeover providers + lazy shell |
| `components/GalleryTakeoverShell.jsx`           | Takeover shell                 |
| `form/GallerySettingsFormContext.js`            | TanStack Form context          |
| `constants/editorStructure.js`                  | Navigation structure re-export |
| `generated/modula-settings-editor-structure.js` | Categories + hub items         |
| `generated/modula-settings-form-schema.js`      | Fields + UI controls           |

## Useful customer-facing explanations

| Situation                               | Explanation                                                                                                                             |
| --------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| "I don't see the Lightbox tab"          | Gallery type is Slider, Story, or Video — lightbox does not apply to those layouts (saved click mode is kept for when you switch back). |
| "I don't see Filters"                   | Incompatible type (slider, story, showcase, template, Freeform, video, BnB, parallax-masonry).                                          |
| "Setting won't save"                    | Press Save (the editor does not save by itself); check the save state, user permissions, Network tab errors; the server sanitizes and may reset invalid values.                                |
| "Preview looks different from the site" | Theme may add CSS; check `style.customCss`, cache, and whether Pro add-ons are active on the frontend.                                  |
