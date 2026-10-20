# `admin-ui` becomes Modula's one design system, editors included

The gallery editor redesign takes its look from the same "Modula Layout Panel Redesign" canvas as Modula Settings, and the canvas draws the editor with the same tokens (`--modula-admin-*`). The editors therefore move onto `apps/admin-ui`. The missing editor primitives are added to `admin-ui`, `apps/editor-shell` is rebuilt on its tokens and controls, and `apps/shared-ui` and `apps/shared-styles` are retired once no editor imports them. This supersedes ADR 0046's rule that the two systems coexist.

The shell stays shared (ADR 0042), so the Albums editor in Pro takes the new look together with the gallery editor, not in a later release. Pro's albums build gains an `admin-ui` alias. Because Pro CI compiles Albums against Lite `master`, the work happens on a long-lived feature branch in both repositories. It merges only when the gallery editor is complete, so no Lite or Pro release ships a half-migrated shell.

Considered: restyle `shared-ui` in place. Rejected because it keeps two libraries with near-identical controls, which the canvas no longer distinguishes. Considered: a third library for the editors only. Rejected because it triples maintenance. Considered: keep Albums on the old look until a second phase. Rejected because it needs a parallel shell, which ADR 0042 removed.

Decided 2026-10-20.
