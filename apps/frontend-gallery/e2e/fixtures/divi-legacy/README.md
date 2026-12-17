# Divi legacy page fixtures

These files hold one Modula page in the three states from which the native Divi
module must convert (spec: Divi 5 module, Testing Decisions):

- `divi4-page.json`, state (a): Divi 4 content never opened in Divi 5.
- `compat-saved.json`, state (b): (a) opened and saved in the Divi 5 Visual
  Builder, in compatibility mode.
- `migrated.json`, state (c): (a) passed through Divi's Migrator.

Each file holds `content` (the page's `post_content`) and `meta` (the Divi post
meta: `_et_*` keys and `_global_colors_info`). The gallery ID is the placeholder
`__MODULA_GALLERY_ID__`. `pageFromFixture()` in `../../divi-legacy-fixtures.cjs`
replaces it with a catalog gallery. `divi-legacy-fixtures.test.js` checks the
files.

## How they were made

Captured on 2026-12-17 on the Windows Local site `modula`:

- Divi theme 5.20.1 and WordPress 7.2;
- Lite 3.0.22 from this checkout, with only its Divi 4 registration
  (`modula_gallery`) and no native Divi 5 module;
- Pro 3.0.25, active in the Compatible Pro pass only.

The capture command was
`npm run test:wordpress-browser -- --skip-build --spec divi-legacy-capture.spec.cjs`
(run `modula-e2e-bb3861affa820910`). The files come from the Lite-only pass.
The Compatible Pro pass stored the same content and meta.

- **(a)** comes from a page on that site that Divi 4.27.4's Visual Builder had
  saved, with these changes:
  - its gallery ID became the placeholder;
  - `_et_pb_ab_current_shortcode` was dropped, because it names the page it was
    saved on;
  - the module was given `admin_label="Modula E2E label"`,
    `custom_margin="11px||22px||false|false"` and
    `custom_padding="3px|4px|5px|6px|false|false"`, written by hand in Divi 4's
    attribute format.

  The Divi 4 Modula module turns off margin and padding in its settings, so no
  real save can produce spacing. Conversion carries the admin label over and
  maps no spacing (ticket 04); the spacing values show that conversion drops
  it without changing the visitor layout.
- **(b)**: the spec opened a page holding (a) with `?et_fb=1` and opened the
  module's settings. It then clicked **Save**, and the save (a POST to
  `sync-to-server`) returned 200. The file is what WordPress then stored.
- **(c)**: the spec sent a page holding (a) to Divi's Migrator endpoint
  (`admin-ajax.php`, action `et_d5_readiness_convert_d4_to_d5`), with the same
  fields the Migrator page sends:
  - `post_ids` was that page only, and `is_last_batch=no`;
  - Divi answered `status: success` with `saveVerification: true`.

  The Migrator page itself was not used, because it converts every Divi 4 post
  on the site. Each post goes through the same code
  (`Conversion::convert_single_post()`), so the stored page matches what the
  Migrator page would store.

  The parts left out are site-wide:
  - the global preset step, which runs on every batch; it changed nothing, as
    the site had no Divi 4 presets;
  - the last-batch bookkeeping; `et_d5_readiness_conversion_finished` was
    already true.

`fixtureFromCapture()` changed (b) and (c) in two ways, and nothing else was
edited:

- it replaced the gallery ID;
- it dropped the meta that names the captured page
  (`_et_pb_ab_current_shortcode` and `_et_pb_post_settings_title`).

To capture again, for example on a later Divi, run the same command before the
native Divi 5 module exists. The spec writes to `<run>/<mode>/divi-legacy/`, and
each file's `fixture` key holds what is committed here.

Ticket 13 added, by hand, to the Divi 4 module in all three files (inside
the wrapped shortcode in (b) and (c), its `innerHTML` attribute and
`_et_pb_divi_4_content` included) the advanced fields that conversion keeps:
`module_id="modula-e2e-id"`, `module_class="modula-e2e-class"`,
`disabled_on="on|off|off"` (hidden on phone),
`custom_css_main_element="outline: 3px solid rgb(255, 0, 0);"` and
`display_conditions` with one "Logged In Status: user is logged out" condition.
Their format is the one a real save in Divi 4.27.9's Visual Builder stored on
2026-12-17: base64-encoded JSON for the conditions, and the order phone,
tablet, desktop for `disabled_on`. The outline does not move the layout,
and anonymous visitors still see the gallery.

## What the capture confirmed on Divi 5.20.1

- **App-window iframe.**
  - The Visual Builder renders the page in `iframe#et-vb-app-frame`, loaded with
    `?et_fb=1&app_window=1`.
  - The gallery (`#jtg-<id>`) is inside it, not in the top document.
  - The module's toolbar is in the iframe; its settings panel is in the top
    window.
- **Wrapped form.** (b) and (c) store the Divi 4 module as
  `<!-- wp:divi/shortcode-module {"builderVersion":"4.27.4", …,
  "shortcodeName":"modula_gallery","nonconvertible":"yes"} -->`, inside
  `divi/placeholder` › section › row › column. Both also set
  `_et_pb_use_divi_5: on`.
  - Divi drops the quotes around numbers inside the shortcode:
    `gallery_select=123 hover_enabled=0`, not `gallery_select="123"`.
    Text values keep their quotes. The admin label and the margin/padding stay
    inside the shortcode, unchanged, and are not copied into block attributes.
  - **(b) only:** the block repeats the shortcode in an `innerHTML` attribute
    and has a newline between blocks. It also stores `_et_pb_post_settings_*`
    meta.
  - **(c) only:** one line, without an `innerHTML` attribute. It also stores the
    original Divi 4 content in `_et_pb_divi_4_content` and
    `_et_pb_divi_5_conversion_status` (`builder_version` `5.20.1`).
  - Section, row and column have `builderVersion` `5.0.0-public-alpha.18.2`,
    although the site runs 5.20.1.
- **Compatibility notice.** The module's settings panel shows the notice "This
  is a legacy Divi 4 module running in backwards compatibility mode. …" in all
  three cases:
  - (a) opened in the builder;
  - (b) reopened after its save;
  - (c) opened after the Migrator.

  The Divi 4 "Select Gallery" field still works there.
- **Visitor.** Both (b) and (c) still render the gallery on the published page.
- **Reopening after a save.** Reopening (b) in the builder showed Divi's "A
  Browser Backup Exists" prompt (a backup in local storage from the session
  just saved). The spec declines it, so it checks the stored page.
