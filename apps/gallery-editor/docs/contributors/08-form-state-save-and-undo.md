# Form state, save, and undo

The editor never writes by itself: every change is an **unsaved change** in memory until the **editor save** (Save button or Cmd/Ctrl+S, ADR 0059) stores it. TanStack Form holds **grouped v2 settings**; their save sends a **minimal PATCH diff** against the last server baseline. A value derived from the stored state on open (Freeform placements reconciled with the catalog) goes through `reconcileDerivedSettings` and is not an unsaved change.

## The editor save session and its parts

`EditorSaveSessionProvider` (editor shell, mounted in `GalleryTakeoverMount.jsx`) owns one session per editor: its status (`saved` | `unsaved` | `saving` | `error`), `save()` and `retry()`. It knows nothing about galleries. Each part registers with `useEditorSavePart({ key, hasUnsavedChanges, save, getRecoverySnapshot, restoreRecoverySnapshot })` and calls `notifyChange()` when its unsaved changes may have changed. A part's `save()` rejects on failure; on success it makes the state it **sent** its baseline, so an edit made during the request stays unsaved.

The gallery's parts (`constants/gallerySaveParts.js`):

| Part | Holds | Saves with |
| --- | --- | --- |
| `items` (`hooks/takeover-live-preview/useGalleryItemsSavePart.js`) | The preview store's catalog and sort mode: layout, order, content blocks, removals, bulk edits, focus, item metadata (title, alt, caption, …), added and replaced images (rows from the read-only `item-rows` route), and Pro's video rows, imports and preset sort mode | `save-merged-items` (whole catalog), then `set-gallery-sorting` if the mode changed; see [09](./09-live-preview-and-takeover.md) |
| `settings` (`form/useGallerySettingsSavePart.js`) | The settings form, Freeform placements and Apply preset included | `PATCH modula/v2/gallery/{id}/settings` |
| `post-fields` (`hooks/useGalleryPostFieldsPart.js`) | Title and editor document status (the shell's `createEditorPostFields`, shared with the Albums editor) | core REST `PUT /wp/v2/modula-gallery/{id}` |

Order: items → settings → post fields; a never-saved gallery's first save writes post fields → items → settings (below). Parts without unsaved changes are skipped. On a failure the session stops: the failed part and those after it stay unsaved, the save state reads Error with Retry, and Retry sends only what is left. A second Save during a save waits for the running one. The leave confirmation follows the session's unsaved changes.

The items and post-fields parts run their requests through the takeover write queue (`TakeoverSaveStatusProvider`), which still serializes writes a Pro extension queues through the host's `runPersistTask` (an older Pro's Apply preset, video, folder/ZIP import, watermark settings). The items part registers a queue guard (`registerPersistTaskGuard`) that stores unsaved items before such a write; with this Lite and Pro 3.0.24 nothing else comes through the queue. The top bar's save state merges the session and the queue (`useEditorSaveStatus`).

Some Pro actions stay immediate by decision: the Instagram and content galleries imports (blocked behind "Save and continue" while there are unsaved changes), the proofing lock, a watermark burn (it sends the editor's working watermark settings), and writes to attachments only (AI text report, Move to Caption). A folder or ZIP import creates its attachments at once, like an upload; their place in the gallery is an unsaved change.

## Recovery copy

The session's `recovery` option (`{ identity, savedState }` from the config's `recoveryIdentity` and `savedState`) turns on the recovery copy (`editor-shell/recovery/`). After a change it writes the parts' `getRecoverySnapshot()` to `localStorage` (one copy per site, user and gallery; after 1 s without a change, in an idle callback, flushed on `pagehide`), never during a save. A save in which every part succeeded with no edit meanwhile removes it; otherwise it is rewritten with what is still unsaved. A failed write (quota, blocked storage) is silent. On open, `<EditorRecoveryNotice />` (under the canvas toolbar) offers a copy with Restore or Discard, and warns when the gallery's saved-state marker (`savedState`, computed by `Gallery_Post::saved_state_marker()` and returned by every write) differs from the copy's: the gallery was saved elsewhere. Restore applies each part's snapshot as unsaved changes, one undoable "Restore unsaved changes" step per part with history; Discard removes the copy. Payloads: `items` `{ catalog, sortingMode }`, `settings` the pending patch, `post-fields` `{ title, status }`. Whether the gallery was ever saved comes from the server, never from the copy.

## Purpose

Form state shape: `Record<groupId, Record<camelKey, value>>` — e.g. `general.type`, `lightbox.enabled`. Fields bind as `` `${groupKey}.${groupedKey}` `` in `SchemaFieldRow`.

## Key files

| File                                                     | Role                                                                                                                  |
| -------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `form/useGallerySettingsForm.js`                         | TanStack `useForm`, baseline ref, `saveSettings` → PATCH, `acknowledgeSettingsSave`                                   |
| `form/useGallerySettingsSavePart.js`                     | Registers the settings as the `settings` part of the editor save session                                             |
| `constants/gallerySaveParts.js`                          | The gallery's part keys, save order and first-save order                                                              |
| `form/GallerySettingsFormContext.js`                     | Provider exposing form bundle                                                                                         |
| `form/useGallerySettingsUndoRedo.js`                     | Debounced settings commits into gallery editor history (400ms); layout steps via `commitLayoutStep` / preview applier; item steps via `commitItemsStep` / `registerItemsApplier` |
| `editor-shell` `createEditorHistory`                     | Typed client-side stack (`settings` \| `layout` \| `items`), max 50 steps, drop layout, history jump, history clear; shared with the Albums editor |
| `utils/galleryItemRemovalHistory.js`                     | Item removal as an item step: build the change, apply its undo (re-insert at its position) or redo, history/toast copy |
| `utils/galleryItemAddReplace.js`, `utils/galleryItemHistory.js` | Added and replaced images as item steps; `applyGalleryItemHistoryOp` dispatches an item step by its change kind |
| `utils/galleryEditorHistoryPresentation.js`              | Timeline helpers: settings from→to diffs, relative time, JUST NOW / EARLIER groups                                    |
| `utils/customGridItemCells.js`                           | Snapshot/merge custom-grid item cells by gallery item id                                                              |
| `utils/customGridLayoutHistory.js`                       | Drag/resize/lock step labels + commit/restore helpers for layout history                                              |
| `utils/galleryEditorLayoutHistoryHygiene.js`             | Drop layout steps when leaving custom-grid or when a settings/effect repack mutates cells                             |
| `logic/buildPatchPayload.js`                             | Minimal diff vs `baselineRef`                                                                                         |
| `logic/collectPatchValidationErrors.js`                  | Validates patch keys only; skips hidden fields                                                                        |
| `logic/validateFieldValue.js`                            | Per-field schema validation                                                                                           |
| `logic/groupedSettingsNormalize.js`                      | Coerce empty performance strings before compare                                                                       |
| `query/usePatchGallerySettingsV2Mutation.js`             | `PATCH modula/v2/gallery/{id}/settings`                                                                               |
| `query/useGallerySettingsV2Query.js`                     | `GET` same route for initial load                                                                                     |
| `editor-shell` `EditorSaveSessionProvider`               | The editor save session, Save control, Cmd/Ctrl+S and leave confirmation (mounted in `GalleryTakeoverMount.jsx`)      |
| `editor-shell` `TakeoverSaveStatusProvider`              | Write queue: serializes the parts' requests and writes a Pro extension queues; owner-keyed failures (`constants/gallerySaveOwners.js`) |
| `editor-shell` `createEditorPostFields`                  | Title and status model of the `post-fields` part, shared with the Albums editor                                       |
| `editor-shell/recovery/`                                 | Recovery copy store, controller and `EditorRecoveryNotice`                                                            |
| `editor-shell/top-bar/TopBarHistory.jsx`        | Header save state → History popover: timeline, jump (truncates redo), Clear history, Undo/Redo                        |
| `hooks/useGallerySettingsUndoRedoShortcuts.js`           | Cmd/Ctrl+Z, Shift+Cmd/Ctrl+Z                                                                                          |

## Data flow

```text
GET settings → useGallerySettingsForm(initial)
  → user edits → form.setFieldValue (an unsaved change; nothing is sent)
  → Save / Cmd+S → session runs the settings part → saveSettings()
  → buildPatchPayload(values, baselineRef)
  → collectPatchValidationErrors(patch, fullValues)
  → PATCH (partial grouped object)
  → acknowledgeSettingsSave: query cache, baselineRef = response, normalization adopted without dropping edits made during the save
```

### Dirty tracking

`getPendingSettingsPatch()` (`buildPatchPayload` vs baseline, or vs the deferred acknowledgement during a gesture) is the settings part's `hasUnsavedChanges` (it does not rely on TanStack `isDirty`). Every form store change calls the session's `notifyChange`.

### Save path

**Takeover:** the settings part saves only when the editor save runs it. An invalid value rejects the save with its message (Error, Retry); a failed PATCH keeps the change unsaved. The gallery-type confirmation (images with focus data) clears the focus in the store and changes the type in the form; both wait for Save.

### Title, status and the first save

The shell's `createEditorPostFields` (`editor-shell/top-bar/editorPostFields.js`) holds the title and status the top bar shows; `hooks/useGalleryPostFieldsPart.js` registers it as the `post-fields` part. `GalleryTakeoverMount` creates it from the editor config (`postTitle`, `postStatus`, `postStatusChoices`, `postFirstSave`) and passes it down through `GalleryPostFieldsContext`. Renaming and the status menu change only the editor; Save writes the changed fields through core REST `PUT /wp/v2/modula-gallery/{id}`, after items and settings. The write runs through the takeover queue under the `post-fields` owner, which the items part's queue guard skips.

A new gallery is an auto-draft until its first editor save; nothing is written on open. `postFirstSave` (from `Gallery_Post::first_save_post_fields()`, null once saved) is what that save stores without edits: the status `ensure_persistable()` would promote to (Published, or Draft for a user who cannot publish, after the `modula_gallery_auto_promote_status` filter) and the title, or `Gallery #<id>` for WordPress's placeholder. The status menu of a never-saved gallery shows that status, not Draft. The session's `isFirstSave` is the post fields' `isNeverSaved()`: true until a post fields save succeeds, or until a queued write (an older Pro's flows) reports a stored status other than `auto-draft` (it promoted the gallery; `adoptServerStatus`). `first_save_post_fields()` and `ensure_persistable()` share one promotion rule in PHP. The part is registered with `saveOnFirstSave`, so every first save writes title and status first, even when only content changed (spec decisions 9 and 11). If that write fails nothing else is sent and the gallery stays an auto-draft.

**Undo/redo:** Client-only **gallery editor history** stack (settings + custom-grid layout steps on one stack). Does not PATCH; history continues across a save. Undoing back to the saved settings reports no unsaved changes. History jump restores a snapshot and truncates everything after it — status-bar last-step label opens the Settings history timeline popover (`HistoryJumpControl` in the editor shell). History clear empties the stack to the current checkpoint (ConfirmDialog) without changing form/preview content.

Layout steps (custom-grid drag, resize, lock) share that stack. They are dropped — settings steps stay — when leaving custom-grid, or when a settings/effect repack mutates custom-grid item cells while type stays custom-grid (pagination on/off). Settings undo never restores cell coords: there are no coupled settings+layout entries.

Item steps share it too. Removing an item (the tile trash, the Image panel) removes it from the preview store at once, sends nothing and commits one; it is a change, not a snapshot. Undo re-inserts the row at its old catalog position, Redo removes it again (found by identity if it moved); both change the preview store, and the editor save stores them. A jump applies the item changes it crosses, newest first going back. The removal toast's Undo undoes that step only while it is the current one; once another step is current, the toast goes.

Adding images (Media library, upload) and replacing images are item steps as well (ticket 11), one per action, with no toast. Undo takes the added items out (by position, else by identity) and puts a replaced tile's old row back; Redo does it again.

## Server (PHP)

`includes/v2/rest/class-settings-controller.php`: merge PATCH groups → `Sanitizer::sanitize_grouped()` → `modula_settings_v2` meta + flat sync.

## How to extend

1. New validation rule: extend `validateFieldValue.js` for the JSON Schema subset, or add sanitizer rules in PHP (server is authoritative).
2. New save side-effect after PATCH: prefer mutation `onSuccess` in `usePatchGallerySettingsV2Mutation.js` or caller hook — avoid duplicate PATCH calls.
3. New item change in preview (items, not settings): change the preview store; the items part stores it on Save (see [09](./09-live-preview-and-takeover.md)). Not a settings PATCH.
4. New settings/effect path that mutates custom-grid item cells while type stays custom-grid: call `dropGalleryEditorLayoutStepsIfNeeded`. Do not couple cell coords into a settings step.

## Related docs

- [01-architecture-and-bootstrap.md](./01-architecture-and-bootstrap.md)
- [11-category-hubs-and-visibility.md](./11-category-hubs-and-visibility.md) — hidden fields skipped in patch validation
- [15-rest-query-and-cache.md](./15-rest-query-and-cache.md)

## Manual test checklist

- [ ] Takeover: a settings edit reads "Unsaved changes" and sends nothing; Save (or Cmd/Ctrl+S) sends one PATCH, "Saving…" then saved; an edit made during the save stays unsaved
- [ ] Leaving with unsaved settings asks first; with none it does not
- [ ] A failed Save reads the error with Retry; Retry sends what is still unsaved
- [ ] Undo/redo restores form; undoing back to the saved state reads saved, any other step reads unsaved
- [ ] The header save state opens the History popover; jump restores that snapshot and drops redo future
- [ ] Popover Undo/Redo keep the panel open; Clear history confirms then empties the stack
- [ ] Light and dark resolved appearance both paint the timeline via flyout tokens
- [ ] Invalid value blocks PATCH with client error message
- [ ] Leave with unsaved changes, reopen: the notice offers Restore / Discard; Restore shows the changes as unsaved, Discard leaves the saved gallery
- [ ] A new gallery opened and left stays out of the listing; its first Save stores the status in the menu
