# Storage layer lives in wpchill-folders

Offload is not a Modula feature: a **storage connection** (S3-compatible: S3, R2, Spaces, B2, MinIO) is a **source group** in the organizer, with live bucket listing, **offload transfer**, lazy **ingest** to attachments, and **library offload**. That layer sits in the `wpchill-folders` copy unit so Download Monitor can use the same connection UI and adapters; hosts only pass entitlement via `init()`. Media folders still do not change URLs (ADR 0016); the connection rewrites `wp_get_attachment_url` at read time, like WP Offload Media. Credentials live on a Folders settings screen owned by the library, not under Modula.

**Considered options:** S3 only in Modula Pro (DLM rebuilds it); require WP Offload Media and only paint their attachments; remote-only gallery items with no `attachment` posts (breaks attachment text and the Media Library).
