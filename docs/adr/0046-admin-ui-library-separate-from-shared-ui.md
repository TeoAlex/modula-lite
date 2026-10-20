# The new admin design language lives in its own `admin-ui` library, separate from Shared UI

Superseded by ADR 0050: the editors move onto `admin-ui` and Shared UI is retired.

The Modula Settings redesign introduces a new visual direction for Modula's site-wide admin screens, taken from the "Modula Layout Panel Redesign" canvas. Its tokens and controls live in a new library, `apps/admin-ui` (webpack alias `admin-ui`). Tokens are CSS custom properties prefixed `--modula-admin-*` and scoped to the page container, so they never reach other wp-admin screens. Modula Settings is the first consumer. The other admin screens in the canvas (Dashboard, Content, Analytics, Extensions, Onboarding) extend the library when their redesigns start, rather than adding local styles.

`apps/shared-ui` and `apps/shared-styles` remain the design system of the gallery editor and the Albums editor, which Pro compiles in through the `shared-ui` alias. Two design systems therefore coexist on purpose. A primitive moves between them only through an explicit decision, never by importing across.

Considered: restyle `shared-ui` to the new direction. Rejected because it would change the gallery editor and the Pro Albums editor (ADR 0042) in the same release as an unrelated settings screen, and it would force their visual parity checks to move together. Considered: keep the new styles local to `apps/general-settings`. Rejected because the next redesigned screens would copy them or reach into a private app. Considered: build the settings page on `@wordpress/components`, as the current page does. Rejected because the new direction is a deliberate break from WordPress component styling.

Decided 2026-10-16 (`.scratch/settings-redesign/`). The library's styles are approved on an internal demo page, visible only with `SCRIPT_DEBUG`, before any settings section adopts them.
