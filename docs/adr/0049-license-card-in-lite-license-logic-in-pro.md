# The license card is Lite UI; licensing stays in Pro

The license must be managed from two places: the Extensions page (a Lite app) and a License settings section that exists only with Compatible Pro. We decided that the license card is one Lite component, rendered on the Extensions page and in the License settings section. Pro registers the License section through the settings projection with a license card, so Lite renders it only when Pro registers it. Activation, deactivation, checks, renewal grace and plan resolution stay in Pro's `Licensing`, reached through Lite's existing license route.

That route projects the license for the browser and never returns the full key: the card gets the plan name, the term, the last four characters of the key and the site counts. Change key keeps the current license until the new key is active.

Considered: Pro ships the card UI in its own bundle, and both Lite screens mount it. Rejected because the Extensions page and the settings renderer are Lite apps on the `admin-ui` library (ADR 0046), and a Pro bundle would duplicate that library or reach into Lite. Considered: show the full form on one surface only and a status link on the other. The maintainer chose the same card on both.

Decided 2026-10-19 (`.scratch/extensions-redesign/`).
