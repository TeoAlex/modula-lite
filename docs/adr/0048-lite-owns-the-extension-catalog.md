# Lite owns the extension catalog; Pro adds each extension's state

The Extensions page needs one list of extensions with their names, descriptions, plan and order. Lite and Pro currently each keep a near-identical copy (`Modula_Extensions_Base` and `Modula_Pro\Extensions\Extensions`), and the copies have drifted: different Trio order, different settings-tab badges, and Fullscreen listed twice in both. We decided that Lite owns the extension catalog, because Lite must show every extension, grouped by plan with upgrade links, on a site without Compatible Pro, and because the Abilities layer already reads Lite's plan membership. Compatible Pro contributes only each extension's state on this site: available, active, and its settings address. Pro no longer defines names, descriptions, plan membership or order.

Considered: keep both copies and have the redesigned page consume whichever response arrives. Rejected because every catalog change would have to be made twice, and the drift already shows in the plan order and badges. Considered: let Pro own the catalog. Rejected because Lite alone would then have no catalog to show.

Decided 2026-10-19 (`.scratch/extensions-redesign/`).

## Exception: Pro's frozen plan map for an older Lite

Pro boots its features with any Lite version, and plugins update independently. If Pro reads plan membership only from this catalog, then on a site that updates Pro before Lite every Pro extension turns off: Albums, Password Protect, Video, Watermark and the rest, including their front-end output. So Pro keeps `Extensions::LEGACY_PLAN_MAP`, a frozen copy of the plan membership Pro 3.0.15 shipped (without its list dividers and duplicate Fullscreen entry). Pro uses it only when `Modula_Extension_Catalog` is absent. When the catalog is present it is still the only source. The copy carries no names or descriptions. On an older Lite, Pro names each row from its slug and leaves the description empty, so that Lite's settings editor still receives the entitlements it gates Pro features on. Extensions keep running there, and Pro's outdated-Lite notice asks for the update.

The copy is never edited. Catalog changes apply only to sites running Lite 3.0.14 or later. Delete the copy once Pro requires Lite 3.0.14.

Decided 2026-10-20.
