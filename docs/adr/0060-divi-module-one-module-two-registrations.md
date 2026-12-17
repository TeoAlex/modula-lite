# One Divi module, registered once for Divi 4 and once for Divi 5

Decided 2026-12-17. Not yet implemented.

Divi 5 runs the "Modula Gallery" Divi module in backwards compatibility mode: the builder shows a legacy-module notice, and the module is not native. Authors who move to Divi 5 must not have to touch their pages, and sites still on Divi 4 must keep working.

The Divi module stays one module for authors, but the code registers it twice. The existing Divi 4 registration (`ET_Builder_Module`, shortcode `modula_gallery`) stays unchanged, so Divi 4 sites and pages that are not yet converted keep rendering. A native Divi 5 registration (`module.json`, slug `modula/divi-gallery`) declares `"d4Shortcode": "modula_gallery"` and ships a conversion outline. That declaration is what makes Divi conversion rewrite old pages into the native module, with the same gallery and module settings, and hide the Divi 4 entry from the Divi 5 module picker. There is no way to upgrade the Divi 4 class in place: Divi 5 treats any module without its own registration as legacy.

The slug is not `modula/gallery`: Divi 5 registers modules as WordPress block types, and Modula's Gutenberg block already owns that name. On Divi 5, Divi would register first and the Gutenberg block would render through the Divi module (found in ticket 03's first browser run).

- Divi conversion is left to Divi. It happens when Divi opens or migrates a page and is stored when the author saves. Modula never rewrites post content itself. An unsaved page keeps the shortcode and still renders through the Divi 4 registration.
- Pages saved in compatibility mode before this change (Divi's wrapped legacy form) must convert too. If Divi does not do that on its own, Modula fixes it in code, not with instructions to authors.
- Going back to Divi 4 after conversion is out of scope. Divi's own rollback restores the earlier content.
- The Builder preview on both Divi versions shows the same HTML as the visitor gallery. The Divi 5 module fetches it from a Modula REST route that renders the gallery through the shortcode and also returns the per-gallery CSS. One shared preview script re-initializes classic and Beta galleries. The Divi 4 module loads the same script instead of a rebuilt Divi 4 bundle.
- The Divi 5 module source lives in `apps/divi-module/` and is built by the repo's webpack with Divi's globals as externals. The Divi 4 bundle (`divi-scripts`, webpack 3) is not rebuilt.

Considered:
- Only a Divi 5 module, dropping Divi 4. Rejected: Divi 4 sites and the Divi Builder plugin (still 4.x) would break.
- Converting stored page content in bulk from Modula. Rejected: risky, and it duplicates Divi conversion.
- A Builder preview in an iframe of the published page. Rejected: heavier, and harder to keep in step with module settings while editing.
