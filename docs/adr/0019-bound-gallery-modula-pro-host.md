# Bound gallery is a Modula Pro host extra

A **bound gallery** is a **Beta gallery** (`modula-gallery` with `_modula_beta`) whose image tiles follow a **bind target** (media folder or remote prefix). New features in this line are Beta-only. Attachment text stays on the media; order, spans, content blocks, and other tile chrome stay on the gallery; new source objects append; removing a tile is a **bound-gallery exclusion**. Direct members only. This CPT/editor behaviour lives in Modula `includes/`, not in `wpchill-folders` (ADR 0015). The library exposes source groups plus host action slots; Modula registers “bind gallery”. Both bound gallery and storage are Pro; Lite keeps the media-folder organizer only.

**Considered options:** snapshot gallery (folder changes never apply); FileBird-style block with no Modula CPT; bound gallery in Lite; storage UI forked inside Modula instead of a library source-group registry.
