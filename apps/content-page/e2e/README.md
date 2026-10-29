# Content page browser checks

Run `npm run test:content-page-browser` with the existing development dependencies and Google Chrome installed. The suite uses an isolated browser profile, bundles the real content page (the gallery listing) and WordPress components, and intercepts REST responses at the network boundary. It does not connect to a WordPress database or change site data.

Coverage includes shortcut geometry, keyboard/touch interaction, translated labels, modal focus and dismissal, successful gallery/album saves, errors and retry, background refresh, saved-page access rules, and the New gallery editor choice with and without New from preset arrows (create URL args, Esc closing the menu before the modal, no arrows for New album). The content page unit suite remains `npm run test:content-page`.

Browser bundles, traces and review screenshots are written beneath the gitignored `.scratch/content-page/` directory. For an actual WordPress smoke check, build the content page, edit and restore a local gallery/album title, and verify the refreshed list.
