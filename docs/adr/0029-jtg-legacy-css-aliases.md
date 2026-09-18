# ADR 0029 — Keep `jtg-*` dual-class aliases on item chrome

## Decision

Visitor and preview item chrome that customers style (title, caption, social row) must emit **both** the current `modula-*` class and the legacy Justified Grid Gallery `jtg-*` class on the **same** node.

Canonical helpers: `apps/gallery-shared/utils/itemChromeLegacyCssAliases.js`. Pagination already follows the same pattern in `paginationLegacyCssAliases.js`.

## Why we keep `jtg-*`

- The product grew out of Justified Grid Gallery; `.jtg-title`, `.jtg-description`, and `.jtg-social` are long-lived CSS hooks in themes, Customizer rules, and Compatible Pro Defaults-generated CSS.
- Dropping only to `modula-*` breaks that CSS **silently** (no PHP error). Dual-class restores shallow selectors without freezing the public naming story.
- Our own hover / caption CSS still relies on `.jtg-description` in many places; keeping that class avoids a mass stylesheet rewrite.

## Limits

- Shallow class hooks only — not old DOM trees (e.g. nested `.jtg-body`, classic pagination list markup).
- Gallery root ids are a separate seam: **classic** shortcode root is `#jtg-{id}`; **Beta / modern** root is `#modula-{id}`. Filter hash `#jtg-filter-…` stays as its own seam. This ADR does not merge those contracts.

## Consequences

- New markup uses helpers (or the same dual string) instead of a bare `modula-title` / `modula-social`.
- Changelog Compat notes document what is aliased and what still needs a customer CSS update.
- Prefer adding a twin class over removing `jtg-*` until a future major deliberately ends that contract.
