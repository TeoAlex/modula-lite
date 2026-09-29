# Test selection and E2E reuse

Use this workflow for implementation tickets in Lite or Compatible Pro. The real
WordPress E2E suite is shared infrastructure for future work, beyond the frontend
performance audit. Reuse its runner, fixture catalog, authentication, evidence,
and cleanup; choose scenarios according to the ticket's acceptance criteria.

## 1. Select the checks

Before implementation, identify the changed observable behavior and inspect the
existing tests that cover it. Record a brief validation choice in the ticket or
work plan: existing coverage to run, a scenario to extend, or why a narrower check
is sufficient. Apply this decision without adding a separate approval step.

| Behavior under change | Starting point |
| --- | --- |
| Editor settings, persistence, PHP hooks, image delivery, visitor rendering or Lite/Pro integration | Real WordPress editor-to-visitor E2E in `apps/frontend-gallery/e2e/` in Lite |
| Listing interactions, keyboard/focus or editor sidebar geometry | Existing isolated browser suites in `apps/gallery-listing/e2e/` or `apps/gallery-editor/e2e/` in Lite |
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
Use the [listing suite guide](../../apps/gallery-listing/e2e/README.md) and the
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

Run the relevant focused scenarios while iterating. Before completion, verify the
affected journeys against current built assets. Expand to the broader real
WordPress suite when shared runtime, serialization, dependencies or lifecycle
changes can affect multiple journeys; avoid repeating unrelated checks once
appropriate validation has passed.

The real WordPress runner is invoked from Lite and currently targets the existing
Local dev installation shared by both plugin checkouts. Follow its README for
environment prerequisites and build modes. Serialize runs that change plugin
activation, and keep builds and performance measurements from overlapping. Use
the runner's fixture ownership, site lock and cleanup/recovery lifecycle so
existing development content and plugin activation are preserved.

Completion evidence records the command/scenario, build identity or verified
asset reuse, results, artifact location and cleanup outcome. State any skipped
coverage and why. An unavailable environment or failing required journey remains
an explicit verification gap while other work proceeds; fixture-only success
cannot be reported as real WordPress validation. Distinguish local correctness,
controlled performance measurements and production/real-user results.

When extending the suite changes how it is run, recovered or reused, update its
README alongside the tests. Keep this guide focused on selection policy and the
suite README authoritative for operating details.
