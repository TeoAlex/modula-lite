# Modula Settings Editor — Documentation

Customer-friendly documentation for the Modula gallery editor, organized **the same way as the editor sidebar**.

## How to use

1. Open a gallery in the Modula editor.
2. Find the matching **sidebar tab** below (Layout, Interaction, Protection, Advanced, …).
3. Inside each file, sections match the **accordion rows** you see (Gallery type, Story, Captions & titles, Performance, …).
4. Each option uses the **exact label** from the UI.

## Sidebar tabs

| Tab             | Documentation                                        | What it covers                                                           |
| --------------- | ---------------------------------------------------- | ------------------------------------------------------------------------ |
| **Layout**      | [settings/layout.md](./settings/layout.md)           | Gallery type, layout, Story, captions, hover, loading, responsive, style |
| **Lightbox**    | [settings/lightbox.md](./settings/lightbox.md)       | Click behavior, navigation, toolbar, captions in lightbox                |
| **Filters**     | [settings/filters.md](./settings/filters.md)         | Filter tags, appearance, behavior, mobile                                |
| **Interaction** | [settings/interaction.md](./settings/interaction.md) | Download, social sharing, comments                                       |
| **Protection**  | [settings/protection.md](./settings/protection.md)   | Watermark, password, licensing, Image Guardian                           |
| **Advanced**    | [settings/advanced.md](./settings/advanced.md)       | EXIF, zoom, deeplink, Instagram, performance, proofing                   |
| **Video**       | [settings/video.md](./settings/video.md)             | Video-only settings (when Gallery type is Video)                         |

## Other guides

- [Editor features](./editor/overview.md) — preview, upload, bulk edit, command palette
- [Gallery types](./gallery-types/overview.md) — which settings apply to each layout type
- [Pro & add-ons](./addons/pro-and-extensions.md) — license requirements

## Contributor / AI guides

Architecture, schema, preview, and agent playbooks live in **[contributors/](./contributors/README.md)** (and [`../SKILL.md`](../SKILL.md)).

Unused post-refactor code is quarantined under **[`../legacy/`](../legacy/README.md)** for review before deletion.

## Maintaining docs

```bash
php scripts/generate-settings-editor-user-docs.php
```

To improve explanations, edit `includes/v2/settings/data/settings-v2-docs-enrichment.php` (section intros, field text, option meanings) and regenerate.
