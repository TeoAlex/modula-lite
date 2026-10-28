# Album visitor frontend switches on the stored Beta flag only

Amended by ADR 0053: a save in the Albums editor also stores `_modula_beta`. The stored flag still alone switches the visitor.

Amended by ADR 0054: the takeover filter no longer makes every album Beta. Only the stored flag makes an album Beta, for the editor as for the visitor. Since ADR 0054's 2026-10-28 note the filter is gone; what this ADR says about it is history.

Albums get a new visitor frontend built like the visitor gallery: an entry in Pro, on top of Lite's `gallery-shared` layouts, lightbox, filter bar and motion runtime, fed by a PHP bootstrap JSON (see ADR 0012). It replaces the classic PHP/JS album only for an album with a stored `_modula_beta`, which it gets through Try the beta or Convert, as a Beta gallery does. The `modula_album_takeover_ui` filter, which makes every album a Beta album for the editor, does not switch the visitor. The legacy album renderer is not changed. Visitor work planned for it (Motion, lightbox toolbar) moves to the new frontend.

Considered:
- Switching on any Beta album, the filter included. Rejected: while the filter is on, every existing album would change for visitors at once, with no per-album way back.
- Switching all albums at once. Rejected for the same reason.
- Keeping the legacy renderer and adding Motion and the lightbox fixes to it. Rejected: that work would be done twice, once on the legacy renderer and again on the new frontend.
