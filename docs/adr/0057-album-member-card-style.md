# An album can draw its members as cards, opt-in in the schema and stamped on create

Nested albums already work at the Album visitor frontend, but every member is drawn as a gallery tile: the text sits on the cover or right under it, and the "N galleries" count is a small top-left label. The product wants albums to read as collections of collections: a card with the cover, a pill badge with the number of galleries, a strip of the galleries inside, and a body with the title and "3 galleries · 248 photos".

An album now picks its **album member style** with `general.memberStyle` (`classic` | `card`), shown as "Member style" in Layout under Type, on Grid and Custom grid albums (not Slider). The **schema default is `classic`**, so hydrate and sanitize never move an existing album. **New Beta albums are stamped `card` on the create paths only** (`Meta_Sync::apply_new_beta_album_create_defaults`). Convert to beta and Try the beta never stamp. The select works both ways. This follows ADR 0056.

Card is one component in Pro `albums-shared`, so the visitor and the Albums editor canvas render it 1:1 (as the album-frontend spec's shared-components decision requires). It applies to galleries and nested albums alike. Card fixes the text placement and the hover:
- the text always sits in the card body, and Where it sits and the classic hover effects are hidden and don't apply, though their stored values stay for a switch back;
- Show title and Show caption still apply;
- Display image count turns the badge and the meta line on and off together.

Three settings shape the card: background, corner radius and shadow on/off.

The counts are computed in PHP once and reach the visitor (`Visitor\Payload`) and the canvas (the members response) from one helper:
- a gallery's parts follow the content page's item count rules;
- a nested album counts its visitor-readable members per kind, and its photos are summed over every visitor-readable gallery under it, at any depth, with a cycle guard;
- the badge is a nested album's galleries part only, so a gallery card has no badge and its count doesn't appear twice.

The strip shows the covers of the first 3 visitor-readable members, guarded like the member cover, with no "+N".

Considered: replacing the tile for every Beta album. Rejected because live albums would change look on update. Considered: a new album type next to Grid, Custom grid and Slider. Rejected because the card is a member look, not a layout, and it must work on both Grid and Custom grid. Considered: counting only direct galleries' photos. Rejected because the number would understate deep collections. Considered: changing the classic album shortcode. Rejected, as in ADR 0052: only the Beta stack changes.

Decided 2026-11-05. Spec: Pro `.scratch/album-member-card/`.
