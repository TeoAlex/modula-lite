# The editors save on an explicit Save, not by autosave

Decided 2026-11-13. Implemented on release/3.0.21 (Lite) and release/3.0.24 (Pro), 2026-11-13; not yet released.

The gallery editor and the Albums editor wrote every change to the database by themselves: settings after 700 ms, custom-grid layout after 1200 ms as the whole item catalog, and removals, replacements, uploads, bulk edits, the title and the status as writes the UI waited for. Every write shared one queue, and each response re-hydrated the preview store. A gesture itself never waited for the server, but the writes around it did: a save landing mid-gesture could cancel the gesture, and the canvas re-laid itself after each response. A published gallery also changed for visitors while it was still being edited.

Now the editors keep unsaved changes in memory and store them only on an editor save: a Save button in the top bar, and Cmd/Ctrl+S. Nothing in the editor writes before that, including image title, alt and caption, the title and the editor document status. An upload still sends its file to the Media Library at once; its place in the gallery waits for the save.

- Every change also goes into a recovery copy in the browser's `localStorage`. It exists for recovery only: the editor reads its state from memory, never from the copy. Reopening the editor offers the copy with Restore or Discard, and warns when the gallery or album was saved elsewhere since. An edit or a Save while the offer shows answers it as Discard, so an old copy never outlives the state it would overwrite. A complete save removes it.
- Leaving with unsaved changes asks for confirmation.
- An editor save calls the existing endpoints one after another, sending only the parts that changed: items (or album members), then settings, then title and status. On a failure it stops, keeps the remaining parts as unsaved changes and offers Retry. Parts already written stay written.
- The order is required, not a preference. Each v2 write promotes an auto-draft to Published, so a parallel write could publish a new gallery after the status write set it to Draft. The settings write re-reads the stored rows to move row-only captions, so in parallel it could bring back a caption the items write just cleared. Status goes last so that a gallery is not published ahead of its content.
- A new gallery stays an auto-draft until its first editor save, which stores the status shown in the status menu, Published by default as before. A gallery opened and left without a save no longer appears in the listing.
- That first save is the one exception to the order: title and status are written first, then items, then settings. With status last, the items write would promote the auto-draft to Published before the status write set it to Draft, so a gallery saved as Draft would be public for a moment. Written first, the status takes the gallery out of auto-draft and the later writes promote nothing. A new gallery saved as Published is therefore public before its content is stored, as it was under autosave; nothing embeds it yet.
- History continues across an editor save and is not part of the recovery copy.
- Two saves of one gallery from different places are not reconciled: the last save wins, as before. There is no post lock.
- Both editors change in one release, through the takeover shell (ADR 0042). The autosave code is removed, with no filter to bring it back. ADR 0053's "by save or autosave" becomes "by an editor save".

Decided after this record was first written, during implementation (2026-11-13):

- Adding from the Media Library, uploading and replacing need rows that only the server builds (Pro EXIF and licensing fill, Custom grid default spans). A new read-only route builds them for given attachments exactly as the storing paths do and stores nothing in the gallery; the editor puts the rows in its store as unsaved changes. This keeps the spirit of "no endpoint changes": a new route, and every existing endpoint's contract unchanged.
- The "saved elsewhere" warning compares a saved-state marker: a fingerprint of the stored title, status and content meta, computed when it is read and returned with every write response and in the editor config. It stores nothing, so every writer (an editor save, the abilities, Quick edit, the classic editor) changes it without a hook of its own.
- Pro flows in the gallery editor become unsaved changes too: Apply preset, the video picker and link, and folder and ZIP import (its files reach the Media Library at once, like an upload). What is immediate by nature stays immediate: a watermark burn of the image files, and writes to attachments only (the AI text report, Move to Caption, the EXIF lens read while building rows).
- Watermark Apply and Remove send the editor's working watermark settings with the request; the gallery is not written until Save.
- The Instagram and content galleries imports stay immediate: their server sync writes the gallery without the editor (a background job, cron, a post save). The proofing lock stays immediate too: it is a step of the proofing workflow, not an edit; the editor takes the stored value as its saved state.
- An immediate action is blocked while the editor has unsaved changes, with a message and "Save and continue". The editor never saves on its own before such an action.
- Known gap: a folder or ZIP import creates its attachments through an endpoint that also takes a never-saved gallery out of auto-draft, so such a gallery is stored, Published by default, before its first editor save. Removing that needs an endpoint change, which this decision left out; it is open.

Considered:
- Keeping autosave and making it cheaper (partial item writes, one queue per owner). Rejected: visitors would still see a published gallery mid-edit, and every interaction would still end in a write.
- `localStorage` as the source of truth, synced to the database on a timer. Rejected: the speed comes from in-memory state, and a stored source of truth adds conflicts between tabs and devices without making anything faster.
- A periodic server-side draft next to the recovery copy, as the block editor's autosave does. Rejected for now: it needs a second stored form of every gallery. The cost is that unsaved changes can only be recovered in the browser that made them.
- One new endpoint that validates everything and then writes. Rejected by the maintainer in favor of the existing endpoints, which the abilities and the classic paths keep using. The cost is a save that can stop half-way, handled by Retry.
- Parallel requests. Rejected for the ordering problems above.
