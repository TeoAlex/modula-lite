# Lite owns the extension catalog; Pro adds each extension's state

The Extensions page needs one list of extensions with their names, descriptions, plan and order. Lite and Pro currently each keep a near-identical copy (`Modula_Extensions_Base` and `Modula_Pro\Extensions\Extensions`), and the copies have drifted: different Trio order, different settings-tab badges, and Fullscreen listed twice in both. We decided that Lite owns the extension catalog, because Lite must show every extension, grouped by plan with upgrade links, on a site without Compatible Pro, and because the Abilities layer already reads Lite's plan membership. Compatible Pro contributes only each extension's state on this site: available, active, and its settings address. Pro no longer defines names, descriptions, plan membership or order.

Considered: keep both copies and have the redesigned page consume whichever response arrives. Rejected because every catalog change would have to be made twice, and the drift already shows in the plan order and badges. Considered: let Pro own the catalog. Rejected because Lite alone would then have no catalog to show.

Decided 2026-10-19 (`.scratch/extensions-redesign/`).
