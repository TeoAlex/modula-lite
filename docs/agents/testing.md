# Test selection and E2E reuse

Use this workflow for implementation tickets in Lite or Compatible Pro. The real
WordPress E2E suite is shared infrastructure for future work, beyond the frontend
performance audit. Reuse its runner, fixture catalog, authentication, evidence,
and cleanup; choose scenarios according to the ticket's acceptance criteria.

**Browser runs need the maintainer's approval.** Level 0 checks run
automatically. Every browser run (levels 1–3: the real WordPress runner and the
isolated Playwright suites) starts only when the maintainer asks for it or
accepts a proposal. Writing or extending specs needs no approval; running them
does. This applies to skills such as `/implement` and `/tdd` too. In this
repository their "run the tests" / "full test suite" steps mean level 0 unless
the maintainer approves more.

## Test levels

| Level | When | What runs | Typical time |
| --- | --- | --- | --- |
| **0 — always** | Every change, automatically | `php -l` and WordPress PHPCS on changed PHP; ESLint/Prettier on changed JS; the Jest/PHP unit checks of the touched module (`npm run test:*`, `wpchill-folders/tests`) | seconds |
| **1 — iteration** | Approved, while working | `npm run test:wordpress-browser -- --skip-build --spec <affected spec>`, or the isolated listing/editor suite | 1–3 min per spec |
| **2 — ticket evidence** | Approved, at completion | The affected specs. Rebuild (omit `--skip-build`) only when JS/CSS/built assets changed; for PHP-only changes `--skip-build` is valid evidence | 2–5 min per spec |
| **3 — full suite** | Approved, and only for an explicit trigger below | `npm run test:wordpress-browser` (rebuilds both plugins, every spec, Lite and Compatible Pro) | 30+ min |

Level 3 triggers: before tagging a release; changes to the runner, fixtures or
evidence helpers in `apps/frontend-gallery/e2e/` that every spec uses; shared
settings serialization or migration (`Meta_Sync`, settings adapters, the field
registry); shared webpack config or dependency upgrades; plugin bootstrap and
activation. Any other change stays at level 2.

### Proposing a browser run

When the change has browser-observable behavior, propose the run, then wait for
the answer:

- the specs and the reason for each (red-before-fix and/or green after);
- the level, and whether a rebuild is needed or `--skip-build` is enough;
- the expected duration, from the table above;
- what would remain unverified without the run.

The maintainer can accept all, part or none of it. Without approval, finish the
level 0 checks and record the proposal as an explicit verification gap in the
ticket or completion report. Unattended (AFK) runs never start browser runs on
their own.

### Where to start

These are starting points; confirm the coverage by reading the spec before
proposing it.

| Change area | Specs to consider |
| --- | --- |
| `includes/v2/abilities/` | The matching `abilities-<family>.spec.cjs` (albums: `abilities-albums`). Media and storage/offload specs are parked in `apps/frontend-gallery/e2e/parked/` (they need `wpchill-folders`); see its README. |
| Gallery settings REST, the legacy `modulaSettings` field, credential redaction | `legacy-rest-credentials`, `gallery-business-operations` |
| Gallery editor (`apps/gallery-editor/`, `apps/editor-shell/`) save/reopen | `journey`, `editor-shell-parity` |
| Visitor rendering, layouts, lightbox, filters (`apps/frontend-gallery/`, `apps/gallery-shared/`) | `journey` plus the matching feature spec (`lightbox-*`, `filter-initial-state`, `slider-thumbnails`, `responsive-images`, `layout-stability`, …) |
| Albums (Compatible Pro) | The matching `album-*.spec.cjs` (the Albums editor half of `editor-shell-parity` is `album-editor-shell-parity`), `abilities-albums` for album abilities, and `album-visitor` for the Album visitor frontend. Their albums store `_modula_beta`, which opens the Albums editor. |
| E2E runner and shared fixtures | `evidence-lifecycle`, `fixture-isolation`, then level 3 |

## 1. Select the checks

Before implementation, identify the changed observable behavior and inspect the
existing tests that cover it. Record a brief validation choice in the ticket or
work plan: existing coverage to run, a scenario to extend, or why a narrower check
is sufficient. Choosing and writing the coverage needs no approval; running a
browser suite follows the proposal rule above.

| Behavior under change | Starting point |
| --- | --- |
| Editor settings, persistence, PHP hooks, image delivery, visitor rendering or Lite/Pro integration | Real WordPress editor-to-visitor E2E in `apps/frontend-gallery/e2e/` in Lite |
| Content page (listing) interactions, keyboard/focus or editor sidebar geometry | Existing isolated browser suites in `apps/content-page/e2e/` or `apps/gallery-editor/e2e/` in Lite |
| A calculation, mapping or isolated PHP/JavaScript rule | Existing focused unit/PHP checks; add E2E when integration behavior is part of acceptance |
| Documentation, copy or a small reversible presentation change | Consistency or visual verification; add automated coverage only for meaningful behavior or regression risk |
| Performance or resource loading | Relevant browser/network assertions; use the documented lab workflow when comparable timing or budget evidence is required |

The isolated listing/editor browser fixtures do not prove real WordPress saves,
permissions or PHP integration. When those matter, include the real WordPress
journey. Preserve the ticket's scope: new-editor/Beta work exercises the modern
path; existing classic compatibility fixtures do not expand it into legacy
optimization.

## 2. Reuse or extend coverage

Read the [real WordPress suite guide](../../apps/frontend-gallery/e2e/README.md)
before using or extending that suite. It owns setup, supported environment,
commands, available scenarios, fixtures, evidence and recovery instructions.
Use the [content page suite guide](../../apps/content-page/e2e/README.md) and the
editor suite's configuration/specs for isolated UI checks.

- Reuse an existing scenario when its assertions already demonstrate the changed
  behavior. A similar test name alone does not establish coverage.
- When a relevant behavior is missing, extend the nearest scenario or add a
  focused spec to the existing suite. Reuse the fixture catalog and evidence
  helpers; add only the test-owned data needed for the new case.
- If the harness lacks a necessary capability, extend its shared setup/helpers
  and cleanup as part of the ticket. Keep one lifecycle rather than creating a
  parallel harness for each feature. A genuinely different test boundary should
  have its reason documented.
- Assert what users observe: saved settings after reopening, public output,
  requested resources, first interactions, access decisions and useful recovery.
  Keep successful saves and public rendering real. Limit deliberate failures or
  external-service substitutes to the operation being tested and document their
  limits; they do not prove production service behavior.
- For a regression, demonstrate the relevant failure before the fix where
  practical, then retain the passing scenario. Add focused unit coverage for
  useful diagnostic cases rather than duplicating implementation details.

## 3. Run and retain evidence

Run level 0 continuously. Run the approved levels 1–2 for the affected specs; a
spec that already passed on the current code and assets does not need repeating.
Propose level 3 only for its listed triggers, and do not repeat it for later,
unrelated tickets.

The real WordPress runner is invoked from Lite and targets one Local site shared
by both plugin checkouts: by default the macOS dev installation, or the site
configured per machine (for example on Windows). Follow its README for
environment prerequisites, site configuration and build modes. Serialize runs that change plugin
activation, and keep builds and performance measurements from overlapping. Use
the runner's fixture ownership, site lock and cleanup/recovery lifecycle so
existing development content and plugin activation are preserved.

Completion evidence records the command/scenario, build identity or verified
asset reuse, results, artifact location and cleanup outcome. State any skipped
coverage and why. An unavailable environment or failing required journey remains
an explicit verification gap while other work proceeds; fixture-only success
cannot be reported as real WordPress validation. Distinguish local correctness,
controlled performance measurements and production/real-user results.

The runner prunes old run folders under `.scratch/wordpress-e2e/` at the start
of each run: it keeps the newest 20, or every run from the last 3 days if that
keeps more. Override with `MODULA_E2E_KEEP_RUNS` / `MODULA_E2E_KEEP_DAYS`. A run
folder cited as ticket evidence can be pruned later; copy what must outlive it
into the ticket's folder.

When extending the suite changes how it is run, recovered or reused, update its
README alongside the tests. Keep this guide focused on selection policy and the
suite README authoritative for operating details.
