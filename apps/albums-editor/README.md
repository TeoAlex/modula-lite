# Albums editor

Parallel admin editor for Modula albums — sibling of [`apps/gallery-editor`](../gallery-editor/).

## Milestone 1

Takeover settings shell only:

- Mount: `#modula-album-takeover-root`
- Config: `window.modulaAlbumsEditor`
- REST: `GET/PATCH modula/v2/album/{id}/settings`
- Layout: sidebar (category nav + settings panel) + placeholder canvas (no live preview)

Not wired yet in this milestone: webpack/npm build scripts, PHP enqueue, real generated schema (placeholder stubs in `generated/`).

See [`SKILL.md`](./SKILL.md) for contributor reading order.
