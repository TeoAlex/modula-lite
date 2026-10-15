# Gallery listing browser checks

Run `npm run test:gallery-listing-browser` with the existing development dependencies and Google Chrome installed. The suite uses an isolated browser profile, bundles the real Gallery listing and WordPress components, and intercepts REST responses at the network boundary. It does not connect to a WordPress database or change site data.

Coverage includes shortcut geometry, keyboard/touch interaction, translated labels, modal focus and dismissal, successful gallery/album saves, errors and retry, background refresh, saved-page access rules, and the New gallery editor choice with and without New from preset arrows (create URL args, Esc closing the menu before the modal, no arrows for New album). The listing unit suite remains `npm run test:gallery-listing`.

Browser bundles, traces and review screenshots are written beneath the gitignored `.scratch/listing-quick-edit-redesign/` directory. For an actual WordPress smoke check, build the listing, edit and restore a local gallery/album title, and verify the refreshed listing.
