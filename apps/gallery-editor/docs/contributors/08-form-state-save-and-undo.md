# Form state, save, and undo

TanStack Form holds **grouped v2 settings**; saves send a **minimal PATCH diff** against the last server baseline. Takeover uses **debounced autosave**; metabox uses **explicit Save**.

## Purpose

Form state shape: `Record<groupId, Record<camelKey, value>>` — e.g. `general.type`, `lightbox.enabled`. Fields bind as `` `${groupKey}.${groupedKey}` `` in `SchemaFieldRow`.

## Key files

| File                                                     | Role                                                                                                                  |
| -------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `form/useGallerySettingsForm.js`                         | TanStack `useForm`, baseline ref, submit → PATCH                                                                      |
| `form/GallerySettingsFormContext.js`                     | Provider exposing form bundle                                                                                         |
| `form/useGallerySettingsUndoRedo.js`                     | Debounced settings commits into gallery editor history (400ms); layout steps via `commitLayoutStep` / preview applier; item steps via `commitItemsStep` / `registerItemsApplier` |
| `utils/galleryEditorHistory.js`                          | Typed client-side stack (`settings` \| `layout` \| `items`), max 50 steps, drop layout, history jump, history clear    |
| `utils/galleryItemRemovalHistory.js`                     | Item removal as an item step: build the change, apply its undo (re-insert at its position) or redo, history/toast copy |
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
| `components/TakeoverSettingsAutosave.jsx`                | 700ms debounced autosave in takeover                                                                                  |
| `components/EditorSaveBar.jsx`                           | Manual save + undo/redo in metabox                                                                                    |
| `editor-shell` `TakeoverSaveStatusProvider`              | Serializes persist tasks; owner-keyed save status shared with the Albums editor (`constants/gallerySaveOwners.js`)    |
| `components/SettingsUndoRedoControls.jsx`                | Undo/redo UI                                                                                                          |
| `editor-shell/top-bar/TopBarHistory.jsx`        | Header save state → History popover: timeline, jump (truncates redo), Clear history, Undo/Redo                        |
| `hooks/useGallerySettingsUndoRedoShortcuts.js`           | Cmd/Ctrl+Z, Shift+Cmd/Ctrl+Z                                                                                          |

## Data flow

```text
GET settings → useGallerySettingsForm(initial)
  → user edits → form.setFieldValue
  → buildPatchPayload(values, baselineRef)
  → collectPatchValidationErrors(patch, fullValues)
  → PATCH (partial grouped object)
  → onSuccess: update query cache, baselineRef = response, optional form.reset + undoRedo.adoptCheckpointFromForm()
```

### Dirty tracking (two mechanisms)

| Mechanism                       | Used for                                       |
| ------------------------------- | ---------------------------------------------- |
| TanStack `isDirty`              | Metabox Save button enablement                 |
| `buildPatchPayload` vs baseline | Takeover autosave (does not rely on `isDirty`) |

### Save paths

**Metabox:** `EditorSaveBar` → `form.handleSubmit()` → PATCH.

**Takeover:** `TakeoverSettingsAutosave` subscribes to `form.values`, debounces 700ms, runs PATCH via `runPersistTask` when patch non-empty and valid.

**Undo/redo:** Client-only **gallery editor history** stack (settings + custom-grid layout steps on one stack). Does not PATCH until the next autosave or manual save. History jump restores a snapshot and truncates everything after it — status-bar last-step label opens the Settings history timeline popover (`HistoryJumpControl` in the editor shell). History clear empties the stack to the current checkpoint (ConfirmDialog) without changing form/preview content.

Layout steps (custom-grid drag, resize, lock) share that stack. They are dropped — settings steps stay — when leaving custom-grid, or when a settings/effect repack mutates custom-grid item cells while type stays custom-grid (pagination on/off). Settings undo never restores cell coords: there are no coupled settings+layout entries.

Item steps share it too. Removing an item (the tile trash, the Image panel) commits one after the removal is saved; it is a change, not a snapshot. Undo re-inserts the row at its old catalog position, Redo removes it again (found by identity if it moved), and both persist through the debounced item save. A jump applies the item changes it crosses, newest first going back. The removal toast's Undo undoes that step only while it is the current one; once another step is current, the toast goes.

## Server (PHP)

`includes/v2/rest/class-settings-controller.php`: merge PATCH groups → `Sanitizer::sanitize_grouped()` → `modula_settings_v2` meta + flat sync.

## How to extend

1. New validation rule: extend `validateFieldValue.js` for the JSON Schema subset, or add sanitizer rules in PHP (server is authoritative).
2. New save side-effect after PATCH: prefer mutation `onSuccess` in `usePatchGallerySettingsV2Mutation.js` or caller hook — avoid duplicate PATCH calls.
3. New persist path in preview (items, not settings): use upload API via `runPersistTask` / `TakeoverSaveStatusContext`, not settings PATCH.
4. New settings/effect path that mutates custom-grid item cells while type stays custom-grid: call `dropGalleryEditorLayoutStepsIfNeeded`. Do not couple cell coords into a settings step.

## Related docs

- [01-architecture-and-bootstrap.md](./01-architecture-and-bootstrap.md)
- [11-category-hubs-and-visibility.md](./11-category-hubs-and-visibility.md) — hidden fields skipped in patch validation
- [15-rest-query-and-cache.md](./15-rest-query-and-cache.md)

## Manual test checklist

- [ ] Metabox: Save disabled when clean; enabled after edit; errors show in save bar
- [ ] Takeover: autosave after edit; "Saving… / Saved" status; no lost edits on rapid changes
- [ ] Undo/redo restores form; autosave persists undone state when debounce fires
- [ ] The header save state opens the History popover; jump restores that snapshot and drops redo future
- [ ] Popover Undo/Redo keep the panel open; Clear history confirms then empties the stack
- [ ] Light and dark resolved appearance both paint the timeline via flyout tokens
- [ ] Invalid value blocks PATCH with client error message
