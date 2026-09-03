# wpchill-folders stores media folders in custom tables

Media folder trees and memberships use custom tables with a fixed `wpchill_*` identity (not host-prefixed, not a WP taxonomy), so Modula and Download Monitor share one folder system when both are present and we can evolve folder meta, ordering, and optional per-user trees without fighting term caches. Attachment URLs and on-disk paths stay unchanged. v1 UX is single-folder assignment; the membership schema must allow multiple folders later. A nullable owner/user column exists from day one; user-based tree UI is deferred. Deleting a media folder only clears memberships (objects become Uncategorized); it never cascade-deletes foldable objects.

**Considered options:** taxonomy terms (HappyFiles-like — faster WP-native queries, weaker fit for user trees and experimentation); host-prefixed tables (two parallel folder systems on one site).
