# An album saved in the Albums editor becomes a Beta album

Amended by ADR 0054: only a Beta album opens the Albums editor now. An editor save keeps the flag the album already has. The "while `modula_album_takeover_ui` is on, every album opens in the Albums editor" case below no longer exists, and since ADR 0054's 2026-10-28 note the filter itself is gone.

Note (2026-11-13): the editor no longer autosaves, so "by save or autosave" below now reads "by an editor save" (ADR 0059).

The new Albums editor and the Album visitor frontend go together. While `modula_album_takeover_ui` is on, every album opens in the Albums editor, whose canvas renders the new frontend, but its visitor page kept the classic album until something stored `_modula_beta`. So an album edited in the editor looked one way on the canvas and another for visitors. Now the editor's own writes (settings, members and sorting, by save or autosave) store `_modula_beta` on the album. A stored `_modula_beta` still alone decides the visitor (ADR 0052); the editor is one more way to store it, next to Try the beta, Convert, the editor choice and a new Beta album.

- Opening the editor writes nothing. An album never saved in the editor stays classic.
- Writes that are not the Albums editor store nothing, as for a gallery, whose flag comes only from Try the beta, Convert, the editor choice or a create: the abilities' update and member writes, and the core REST post write (`/wp/v2/modula-album`). The abilities' album create already stores the flag.
- The editor's title and status changes go through that core REST write, which the listing also uses and which cannot tell the editor apart. So renaming, publishing or unpublishing an album in the editor, with no settings, members or sorting change, does not mark it. Any change on the canvas or in the panel does.
- With the takeover forced off (`modula_enable_modern_settings_editor` false), an editor write stores nothing.
- The flag is set before the auto-draft promotion, so a failed promotion still leaves the album Beta: what was saved is the editor's.

Considered:
- Switching the visitor on the takeover filter. Rejected, as in ADR 0052: turning the filter on would change every album for visitors at once.
- Storing the flag when the editor opens. Rejected: looking at an album must not change its visitor page.
- Keeping the flag only on Try the beta and Convert. Rejected: with the takeover on, the editor offers no Convert, so an edited album had no way to show visitors what its canvas shows.
