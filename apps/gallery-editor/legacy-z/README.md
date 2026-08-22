# Settings editor — legacy quarantine

Code moved here after the **sidebar rail + settings-panel** and **gallery-item-edit-panel** refactors. Nothing under `legacy/` is imported by the live app or by modula-pro. Review, then delete.

## Why it was moved

| Cluster | Replaced by |
| ------- | ----------- |
| Full-screen / modal image + content-block editors | `components/gallery-item-edit-panel/` (sidebar column via `SettingsPanel`) |
| Deprecated SCSS aggregators `_preview.scss` / `_preview-features.scss` | Direct `@use` from `takeover.scss` (`preview-critical`) + lazy SCSS imports from feature JSX |
| `scripts/reorg-components.js` | One-shot folder move; already applied |

## Contents

```text
legacy/
├── README.md                          (this file)
├── components/
│   ├── gallery-item-edit-modal/       (modal shell + content-block modal chrome)
│   ├── image-metadata-modal/          (modal footer / sidebar nav; sparkle icon stayed live)
│   └── modals/ContentBlockEditModal.jsx
├── styles/takeover/
│   ├── _preview.scss
│   └── _preview-features.scss
└── scripts/reorg-components.js
```

### Still live (do not delete with this folder)

| Path | Role |
| ---- | ---- |
| `components/gallery-item-edit-modal/ContentBlockEditSectionContent.jsx` | Shared field bodies for content-block **panel** |
| `components/gallery-item-edit-modal/ContentBlockBackgroundFields.jsx` | Background controls for content-block panel |
| `components/image-metadata-modal/ImageMetadataAiSparkleIcon.jsx` | AI sparkle icon (edit panel + Custom CSS AI) |
| `styles/takeover/preview/_image-metadata-modal.scss` | Class names still used by content-block section UI |
| `styles/takeover/preview/_content-block-edit.scss` | Same — imported from `ContentBlockEditSectionContent.jsx` |

## Takeover sidebar (already deleted, not quarantined)

These were removed from the tree earlier (not present under `legacy/`):

- `GallerySidebar.jsx`
- `CategoryHubPanelV2.jsx`, `CategoryPanelContentV2.jsx`, `CategoryHubDrillRowV2.jsx`, …
- `TakeoverSidebarSaveFooter.jsx`

Live path: `GallerySidebarRail` → `TakeoverSidebarNavV2` + `settings-panel/SettingsPanel`.

## Follow-up cleanup (still in live tree)

Dead **API surface** still exported from hooks / schema (safe to remove in a later PR):

- `getImageMetadataModalSchema()` in `data/formSchema.js`
- `metaModalStoreIndex` / `closeMetaModal` / `contentBlockEdit` / `handleSaveContentBlock` plumbing in `usePreviewItemModals` → `useGalleryTakeoverLivePreviewController` (preview no longer opens those modals)

## Rules

1. Do **not** import from `legacy/` in new code.
2. Prefer deleting a file here over “fixing” it back into `components/`.
3. After delete, run `npm run build:settings-editor` and grep for the old basename.
