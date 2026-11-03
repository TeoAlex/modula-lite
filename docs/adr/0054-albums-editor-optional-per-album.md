# The Albums editor is offered to everyone and opted into per album

Amends ADRs 0052 and 0053.

Amended 2026-10-28 (Pro album-editor-1to1 ticket 39): the `modula_album_takeover_ui` filter is removed. The only site-wide force-OFF is `modula_enable_modern_settings_editor` false, as for galleries. The filter's role in the first bullet below is history.

The Albums editor was internal: `modula_album_takeover_ui` defaulted to false, and while a site turned it on, every album was a Beta album and opened the editor with no editor choice. Now it works as the gallery editor does. The editor is offered on every site with Pro albums: the New album editor choice, the Open album editor choice for a classic album, and Try the new editor / Convert to new editor in the row ⋮ menu. Only a stored `_modula_beta` makes an album a Beta album, in the editor as for visitors. A classic album stays classic until someone opts it in.

- `modula_album_takeover_ui` defaults to true and is the site-wide force-OFF. False hides every album entry point and keeps Beta albums on the classic edit screen. `modula_enable_modern_settings_editor` false does the same. Neither one clears `_modula_beta`.
- No filter makes an album Beta any more, so turning the takeover filter on changes no album.
- Lite asks Pro's `Album_Takeover_Admin::is_takeover_ui_available()` whether the album choices are offered. Pro owns albums, so the rule has one owner.
- With no post, `Beta_Settings` keeps the caller's default for `modula_enable_modern_settings_editor`. Gallery callers pass false and get false as before. The album availability check passes true, so a later `__return_false` still turns it off.
- Albums already Beta stay Beta. ADR 0053 still applies: a save in the editor stores the flag. Since only a Beta album opens the editor, that save keeps a flag the album already has.

Considered:
- Keeping "filter on = every album Beta" as an internal-tester switch. Rejected: it is the behaviour this replaces. A site that turned it on would open every classic album in the new editor with no way to choose.
- A new option for the Albums editor. Rejected: the gallery editor has none, and the filter already serves as the force-OFF.
