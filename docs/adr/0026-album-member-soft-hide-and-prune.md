# Album members soft-hide on trash, prune on permanent delete

When a gallery that is an **album member** is moved to trash, membership stays in album meta / the album members document, but the gallery is soft-hidden from the visitor album, listing counts, listing row preview, and the Albums editor so Restore brings it back automatically. Permanent delete of that gallery (listing Delete permanently, Clear trash, or any other WP delete) removes it from every album that referenced it.

Considered: prune on trash (Restore would not restore membership) and filter-only forever (orphan IDs after permanent delete). Rejected — trash should be reversible for membership; permanent delete must not leave ghosts in counts, preview, or editor.
