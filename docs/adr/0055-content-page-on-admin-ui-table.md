# The content page drops DataViews for an admin-ui table

The gallery listing becomes the content page from the "Modula v3 UI Redesign" canvas (boards "2 · Content (All galleries)" and "6 · Content – Lite"). It was built on `@wordpress/dataviews` and `@wordpress/components`, with its own SCSS on top. The canvas draws it with the same `--modula-admin-*` tokens as Settings and the editors, so, following ADR 0050, it moves onto `apps/admin-ui`. The pieces admin-ui lacks (a table, pagination, a status dot, the section upsell, the license expired banner) are added to admin-ui first, each with its README entry and tests, and only then used by the page. `DataViews` and `@wordpress/components` leave the page.

The app is renamed inside the code (`apps/gallery-listing` → `apps/content-page`, its bundle, PHP classes and CSS classes). The page slug, the `/listing` REST routes, the `modula_gallery_listing_config` filter and the `modula_gallery_listing_enqueue` action keep their names, or get aliases under the new name, because Pro integrations and saved URLs depend on them.

Considered: keep DataViews and restyle it. Rejected because the design's column filters, status segments, inline Quick Edit and reserved hover-action line fight DataViews' own layout, and the page already overrides most of its chrome; it would stay the one admin screen outside the design system. Considered: build the table inside the page only. Rejected because Presets, Licenses and Proofing sections, and later the folders view, need the same table.

Decided 2026-10-29.
