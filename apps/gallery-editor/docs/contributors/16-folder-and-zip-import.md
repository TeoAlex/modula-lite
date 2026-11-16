# Folder and ZIP import

Non-extension **Add New** flows: browse server folders (Pro) and upload ZIP archives. Shares open-state with extension imports via **`useTakeoverPreviewImportFlows`**.

## Purpose

Let users add many images from disk without the media library picker. Success adds items through the v2 upload pipeline and refreshes bootstrap.

## Key files

| File | Role |
|------|------|
| `hooks/useTakeoverPreviewImportFlows.js` | `openFlow`: `'folder'`, `'zip'`, extension `reactFlow` ids |
| `components/import-dialog/TakeoverPreviewImportModals.jsx` | Mounts folder, ZIP, delegates extensions |
| `components/FolderImportModal.jsx` | Pro folder browser UI |
| `components/TakeoverZipImportModal.jsx` | ZIP picker, delete-after option |
| `hooks/useTakeoverZipImportSession.js` | ZIP session state + success handler |
| `api/galleryUploadApi.js` | `check-paths`, `check-files`, `unzip`, `import-file`, pipelines |
| `utils/takeoverAddNewMenuModel.js` | Add New menu entries for folder/ZIP |
| `components/preview/GalleryPreviewCanvasToolbar.jsx` | `onOpenPreviewImport('folder'|'zip')` |

## Data flow

```text
Add New → openFlow = 'folder' | 'zip'
  → modal UI selects paths/files
  → importFoldersToMediaLibrary / importZipToMediaLibrary (check → unzip → import-file):
    the attachments are created at once, like an upload
  → useGalleryEditorChanges().addAttachments(ids): item-rows route, rows into the
    preview store as an unsaved change (one history step)
  → close modal; the editor Save stores the rows (ADR 0059)
```

`import-file` still runs `ensure_persistable` (a never-saved gallery is promoted by its first imported file) and records failed files in the gallery's upload-error meta. An older Pro calls `runFoldersToGalleryPipeline` / `runZipAttachmentPipeline`, which also store the rows with `add-images`; the host still refetches the bootstrap after an import for it.

Upload position (`start` | `end`) comes from **`ExtensionImportHostProvider`** / preview chrome context.

Folder import browse root is a staging subdirectory under uploads (`modula_folder_import`), not the whole uploads tree. The editor localizes that path as `folderBrowseRoot`; `list-folders` refuses paths outside it so Authors cannot browse typical `YYYY/MM` media trees unless a site widens the root via `modula_gallery_upload_default_dir`. `check-files` is shared with ZIP extract dirs (orphans under uploads, often outside the staging root), so it stays uploads-bound: it omits attachment-backed files the current user cannot edit, but does not require the browse root. `import-file` still allows any path under uploads, but attachment-mapped files need `edit_post` to copy and `delete_post` to Delete after import (`403` / `modula_cannot_import_file`). Sideload always copies to a temp file first.

## Pro gating

Folder import typically requires Pro; menu model and entitlements hide or disable entries in Lite. ZIP availability may differ — check `takeoverAddNewMenuModel.js` and localized config.

## How to extend

1. **New built-in import type:** add `openFlow` value in `useTakeoverPreviewImportFlows`, mount modal in `TakeoverPreviewImportModals`, add menu row in `takeoverAddNewMenuModel.js`.
2. **New upload step:** extend `galleryUploadApi.js`; keep progress/error UI in modal component.
3. For **extension** imports use [06-extension-import-dialogs.md](./06-extension-import-dialogs.md) registry instead.

## Related docs

- [06-extension-import-dialogs.md](./06-extension-import-dialogs.md)
- [09-live-preview-and-takeover.md](./09-live-preview-and-takeover.md)
- [15-rest-query-and-cache.md](./15-rest-query-and-cache.md)

## Manual test checklist

- [ ] Folder import: browse, select, images appear in preview
- [ ] ZIP import: upload, optional delete archive, images imported
- [ ] Errors surface in modal without breaking preview
- [ ] Import at start vs end respects upload position
- [ ] Only one import modal open at a time
