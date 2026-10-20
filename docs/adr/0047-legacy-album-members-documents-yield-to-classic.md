# Legacy album members documents yield to the classic list

Before 3.0.16, Pro stored the **album members document** (`modula_album_members_v2`) unslashed. As a result, a quote could leave its JSON unreadable, and `ă` was stored as `u0103`. The permanent-delete prune hook (ADR 0026) wrote such documents onto classic albums on every Pro site. The classic album editor then kept changing only `modula-album-galleries`, so those copies went stale. In 3.0.12–3.0.15, ability writes also stored `O\'Brien` in both metas.

Every older writer stored the classic list at the same time, and the classic list is serialized PHP, so it kept the text. Decision:

- Stored documents carry a storage `version`.
- A document without one is **legacy**. Reads use the classic list instead, with `\'` and `\"` unslashed in title and caption.
- Opening the album in the albums editor rebuilds both metas once from that repaired list.
- Without classic meta, the legacy document is the only copy and is kept.
- Prune updates the v2 document only when it is current, so a classic album keeps classic as its only source.

Considered:

- **An upgrade migration over every album.** Rejected: it touches albums nobody opens, and visitors already read the intact classic list.
- **Reversing `uXXXX` escapes.** Rejected: ambiguous, because text can genuinely contain `u00e9`.

Accepted loss: a Beta album whose corrupted document was loaded and saved again in the internal takeover editor also holds `u0103` in classic. That text stays as stored.
