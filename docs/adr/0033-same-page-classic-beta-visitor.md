# ADR 0033 — Same-page classic and Beta

A visitor page may include both a classic gallery and a Beta gallery so owners can migrate one gallery at a time. v1 is layout-paint isolation (each stack mounts only its own roots), not dual lightbox isolation; classic jQuery Fancybox, modern Fancybox v6, and Compatible Pro visitor chrome are best-effort. Same-page display replaces the Visitor mix error and the mixed-stack listing notice; per-gallery `_modula_beta` opt-in, albums visitor, and admin editors are unchanged.

Considered: keep the mix gate until lightboxes are isolated. Rejected — it blocked the migration path customers actually need (both layouts on one page).

Considered: soft-disable one stack’s lightbox when the other is present. Rejected — v1 does not trade clicks for paint.

Considered: rewrite the listing notice into migration guidance. Rejected — the prohibition is false; remove the notice rather than reword it.
