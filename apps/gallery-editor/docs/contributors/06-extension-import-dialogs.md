# Extension import dialogs (takeover)

Contributor guide for Pro extension import flows opened from **Add new** in takeover preview (Instagram, Content Galleries, Video). Deep tables, Phase C spec, and checklists live in [`../../components/import-dialog/SKILL.md`](../../components/import-dialog/SKILL.md).

Non-extension imports (folder browser, ZIP upload) are documented in **[16-folder-and-zip-import.md](./16-folder-and-zip-import.md)**. They share **`useTakeoverPreviewImportFlows`** and **`TakeoverPreviewImportModals`** with extension flows.

## Architecture (3 layers)

| Layer        | Location                                                                                                         | Responsibility                                                                           |
| ------------ | ---------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| **Host**     | `platform/ExtensionImportHostContext.js`, `GalleryPreviewCanvasToolbar.jsx`, `window.modula.settingsEditorHost` | `galleryId`, `uploadPosition`, `invalidateBootstrap`, `runPersistTask`, `form`, `config` |
| **Shell**    | `components/import-dialog/TakeoverImportDialogShell.jsx`                                                         | WP `Modal`, compact/fullscreen frame, `busy` dismiss guard, toolbar/footer slots         |
| **Workflow** | Pro per-extension `settings-editor-*` apps                                                                       | Queries, mutations, feature UI (registered via `extensionImport.register`)               |

**Do not** unify workflows into one mega-component. They share infrastructure, not business logic.

**Cross-bundle rule:** Pro must not import Lite React modules. Use `window.modula.settingsEditorHost` for shared hooks/components. The host does not hand out controls: Pro builds its UI from `admin-ui` (aliased to the Lite checkout by Pro's `webpack.config.settings-editor.js`) and wraps content portalled into a host modal in the host's `AdminUiScope`.

## Phase C (implemented): Pro runtime registration

- Lite `extensionImportRegistry.js` keeps **metadata stubs only** (no `load`).
- Pro apps call `window.modula.extensionImport.register({ id, extensionSlug, reactFlow, load, source: 'pro' })`.
- `TakeoverExtensionImportModals` mounts a modal only when `load` is present and the flow is entitled.
- Folder / ZIP live in `window.modula.proCore` (`settings-editor-pro-core`), not extensionImport.

## Adding a new extension import flow

1. **Lite registry stub** — `platform/extensionImportRegistry.js`: metadata (`id`, `extensionSlug`, `reactFlow`) without `load`.
2. **Add New menu** — `utils/takeoverAddNewMenuModel.js`: row with matching `reactFlow` + `extensionSlug`.
3. **Gating** — `extensionSlug` on registry entry; host uses `isExtensionImportEntitled`.
4. **Pro app** — under the extension: Workflow + `createTakeoverImportModal` via host; `register({ …, load })`.
5. **PHP** — enqueue built assets on `modula_gallery_settings_editor_enqueue` with dep on `modula-gallery-settings-editor`.
6. **Styles** — shared shell SCSS may stay in Lite; feature-specific styles in the Pro app when practical.

## Host context contract

Workflows read services via `useExtensionImportHost()`:

- `galleryId`, `uploadPosition` (`start` \| `end`)
- `invalidateBootstrap()` — after successful import
- `runPersistTask(task)` — coordinated save + bootstrap refresh
- `form` — TanStack Form (e.g. Instagram sync toggle)
- `config` — localized `modulaSettingsEditor` object

Provider wraps modals in `GalleryPreviewCanvasToolbar` (inside `form.Subscribe`).

`invalidateBootstrap` and `runPersistTask` are kept for an older Pro. Since Lite 3.0.21 the editor saves only on Save (ADR 0059), so a flow brings its result in as unsaved changes instead (next section) and neither stores nor refetches.

## Adding results as unsaved changes (Lite 3.0.21)

`window.modula.settingsEditorHost.useGalleryEditorChanges()` (hook; call it inside the gallery editor) returns:

| Function | Use | Result |
| --- | --- | --- |
| `addItems(rows, { label?, position? })` | Rows built in the browser (video template rows), in the stored row shape | Number added. Inserted at `position` (else the form's "New images go to"), one `add` history step named `label`; a video row gets its poster as the tile image; an image already in the gallery is skipped |
| `addAttachments(ids, { position? })` | Media Library attachments (imported, downloaded, uploaded files) | Promise of the number added. The `item-rows` route builds the rows (stores nothing), then as above with the label "Add image(s)". Rejects without changing anything when the read fails |
| `applySettings(grouped, { label, sorting? })` | Grouped settings computed for the gallery (Apply preset) | Number of fields changed. One settings history step named `label`; fields left out keep their values; Undo restores the previous values. A valid `sorting` becomes the working sort mode without re-sorting (not an undo step, like choosing a mode) |

Nothing is sent: the items and settings parts of the editor save store them on Save. Files a flow must create (imported files, posters) are still created at once, like an upload; folder and ZIP import create theirs with `importFoldersToMediaLibrary(galleryId, paths, { deleteFiles, onImportProgress, onPhase })` and `importZipToMediaLibrary(galleryId, zipAttachmentId, opts)`, which return the attachment ids for `addAttachments`. The older `runFoldersToGalleryPipeline` / `runZipAttachmentPipeline` still store the rows (`add-images`) for an older Pro.

The Video gallery's Media Library picker is opened by Lite (`openTakeoverVideoMediaLibrary`), outside React: its options carry `addItems` as well.

Open state: **`useTakeoverPreviewImportFlows()`** (folder, zip, and extension flows share one `openFlow`). Mount: **`TakeoverPreviewImportModals`** (folder/ZIP + delegates extensions to **`TakeoverExtensionImportModals`**). Add New: **`onOpenPreviewImport(reactFlow)`**.

## Runtime API (Phase C hook)

```js
window.modula.extensionImport.register({
	id: 'my-feature',
	extensionSlug: 'modula-my-feature',
	reactFlow: 'my-feature',
	source: 'pro',
	load: () => import('./MyImportModal'),
});
```

Exposed from `platform/exposeExtensionImportPlatform.js` on settings-editor bootstrap.

## Factory (`createTakeoverImportModal`)

Handles `isOpen` guard, remount key, passes `onClose` + extra props into `Workflow`.
