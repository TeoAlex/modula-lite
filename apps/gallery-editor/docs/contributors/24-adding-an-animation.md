# Adding an animation

The Motion tab's **Entrance** and **Hover** menus, the hover builder, the settings schema, the canvas preview and the visitor gallery all read one animation catalog. To add a **preset** (a menu entry), you change the catalog and regenerate. Some **primitives** (building blocks) still need a stylesheet rule as well; the table below says which.

## Where things live

| Path                                                                     | Role                                                                                                                                             |
| ------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `includes/v2/motion/data/animation-catalog.php`                          | **The catalog.** Edit this file only.                                                                                                            |
| `includes/v2/motion/class-animation-catalog.php`                         | PHP read side (`Animation_Catalog`): schema enums, sanitizer, hover builder policy, Lite locks, `runtime_data()`.                                |
| `apps/gallery-editor/generated/modula-animation-catalog.js`              | Editor copy, with translatable labels. Generated and gitignored.                                                                                 |
| `apps/gallery-shared/motion/modula-motion-runtime.json`                  | Label-free runtime copy for the visitor gallery and the preview. Generated and **committed** (see [02](./02-schema-and-generated-artifacts.md)). |
| `apps/gallery-shared/motion/playEntrance.js`                             | Generic entrance interpreter: plays an entrance's `tracks`.                                                                                      |
| `apps/frontend-gallery/_hover-v2.scss`                                   | Look of each hover builder primitive (card treatment, graphic, layer animation) on the frontend.                                                 |
| `apps/gallery-editor/styles/takeover/preview/_hover-effect-builder.scss` | The same looks on the builder's preview card.                                                                                                    |
| `tests/test-animation-catalog.php`, `tests/test-motion-settings.php`     | Data checks: ids, enums, menus, tracks, and that the committed runtime file is current.                                                          |

## The three tiers

1. **Primitives** (`primitives`), the building blocks, grouped by kind:
    - `card`, `graphic` and `layer`: the hover builder's card treatments, graphic elements and per-layer animations. `builderFields` names the `hover.builder` keys that store their ids. A `card` primitive with `followsPointer` gets the pointer offset as `--modula-hover-pointer-x` / `-y` while it is hovered.
    - `entrance`: what plays once per item as it scrolls into view. Its look is data (`tracks`).
2. **Presets** (`presets`), the things a site owner picks. Each has an `id`, `kind` (`hover` or `entrance`), `label`, `description`, `galleryTypes`, `pro` and a `composition`:
    - a hover preset's composition is a complete `hover.builder` (`builder`) plus its overlay colour and opacity (`hover`);
    - a hover preset also has `inlineSocial`: when it is on (the last argument of `$modula_hover_preset`), the social icons show inline even when the gallery's social setting folds them into the share button on desktop. Social strip uses it, because the icons are its look;
    - an entrance preset's composition names its entrance motion (`entrance`). `none` has an empty composition.
3. **Motion menus** (`menus.hover`, `menus.entrance`): which presets the menu lists and in what order (`items`, with the short menu `label`), presets kept only for galleries that store them (`offMenu`), gallery types without the menu (`hiddenForTypes`), and what `auto` plays per gallery type (`recommended`).

`motion.entrance` and `motion.hover` store a preset id, `auto` or `custom`. Stored `hover.builder.sourcePresetId` values are hover preset ids too. **A shipped id never changes and is never removed.** The tests fail if one does.

## What a change needs

| You add                                                                           | Catalog | Regenerate | Code or CSS                                                                                                                              |
| --------------------------------------------------------------------------------- | ------- | ---------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| An entrance (motion + preset + menu entry)                                        | yes     | yes        | none, if its tracks use the vocabulary below                                                                                             |
| A hover preset built from existing primitives                                     | yes     | yes        | none                                                                                                                                     |
| A `card`, `graphic` or `layer` primitive                                          | yes     | yes        | its rule in both stylesheets above; a `card` that moves also goes in the `hover-held` mixin in `_hover-v2.scss` (reduced motion, phones) |
| Entrance tracks outside the vocabulary (a new target, item variable or `{value}`) | yes     | yes        | `playEntrance.js`, plus the allowed lists in `test-animation-catalog.php`                                                                |
| A Pro entrance                                                                    | yes     | yes        | `proEnhancements` on `motion.entrance` in `settings-v2-document.php` (as `motion.hover` has), and the test's "entrances are free" rule   |
| A new primitive kind                                                              | yes     | yes        | a runtime that plays it                                                                                                                  |

The hover primitives keep their look in CSS because some of today's rules have visible quirks that a generic interpreter would change (the side slides of the corner tag presets drop their slot position on hover), and existing galleries must keep their look.

## Add an entrance

The **Pop** entrance was added this way, as the proof that it works. Search for `'pop'` in the catalog.

1. **The motion.** Under `primitives.entrance.items`, add `$modula_entrance_motion( 'my-id', 'Label', $tracks )`.
2. **The preset.** At the end of the entrance presets, add `$modula_entrance_preset( 'my-id', 'Label', 'One-sentence description.' )`. It uses the same id and plays the motion with that id.
3. **The menu entry.** Add `array( 'id' => 'my-id', 'label' => 'Label' )` to `menus.entrance.items`, where it should appear in the menu. Every preset must be in `items` or `offMenu`.
4. Regenerate and check (below).

Each **track** animates the item (`target: 'tile'`) or its first image (`'image'`):

- `keyframes`: Web Animations keyframes, with camelCase properties (`transform`, `opacity`, `clipPath`, `filter`, `transformOrigin`, `zIndex`, `offset`, …).
- `alternate` (optional): `by` (`row` or `index`) and other `keyframes` for odd rows or odd items, with the same number of frames.
- `durationMs` and `delayMs`: a sum of `base` plus a factor for each item variable: `index` (reading order), `row`, `col` (both capped at 8) and `distance` (px from the centre of the items entering together). For example, `array( 'row' => 150, 'col' => 60 )` staggers row by row.
- Keyframe strings may use per-item values: `{dx}` and `{dy}` (px to that centre), `{scatter}` (a tilt from -15 to 14 deg), `{fit}` (the scale that fits the longest side in 200 px), `{stack}` (a z-index, first item on top).
- `easing` (optional): defaults to `cubic-bezier(.2,.8,.2,1)`.

Motion → Speed scales every duration and delay (`speeds`). Reduced motion, Animate on phones, replay and the menu peek all apply to every entrance without extra work.

## Add a hover preset

1. Add the preset with `$modula_hover_preset( … )`, or `$modula_simple_hover_preset( 'my-id', 'Label', 'Description.', '<card id>' )` for Modula's default hover (copy fades in) with one card treatment.
    - Use only primitive ids that exist in the catalog.
    - It must play a different builder from every other preset. A stored builder finds its preset by fingerprint, so two presets with the same builder are ambiguous.
2. Add the preset to `menus.hover.items` (or to `offMenu` if it is kept only for galleries that already store it).
3. Regenerate and check.

Motion → Speed scales every `…Ms` timing of a preset's builder. A gallery whose hover is `custom` keeps its own timings.

## Pro, recommended, gallery types

- **Pro:** set `'pro' => true` on a **hover** preset. In Lite:

    - the editor shows the PRO pill and locks it (`isHoverPresetLocked`);
    - saving it as `motion.hover` is refused: the field's `proEnhancements` list is `Animation_Catalog::pro_preset_ids( 'hover' )` (`settings-v2-document.php`, enforced by the field requirements);
    - `Hover_Builder_Policy::free_ids()` refuses it as a `hover.builder` write and as an image's own hover.

    Don't invent other paywalls. `motion.entrance` has no such lock yet, so entrances stay free (see the table).

- **Recommended:** `menus.{kind}.recommended` maps a gallery type (`general.type`) to the preset `auto` plays, and `others` covers every type the table does not list. The id must be a menu entry. **Changing a row changes what live galleries play:** every gallery on `auto` of that type switches.
- **Gallery types:** a preset's `galleryTypes` (`Animation_Catalog::ALL_TYPES` or a list of types) limits which galleries list it in the menu. A gallery that already stores the preset still lists it, and the runtime still plays it. `menus.{kind}.hiddenForTypes` hides the whole menu (Hover is hidden for Story, Slider and Video).

## Regenerate and check

```bash
npm run generate:settings-schemas
```

This writes the editor copy, the settings schema enums and the runtime JSON. Then:

```bash
npm run test:animation-catalog
```

```bash
npm run test:motion-settings
```

```bash
npm run build:gallery-editor
```

```bash
npm run build:frontend-gallery
```

Commit the catalog and `apps/gallery-shared/motion/modula-motion-runtime.json` together. The tests check that the shipped ids and the design's menu order stay; they need no edit for a new preset. Automated tests stop at the data: what an animation looks like is checked by hand.

## Manual check

Use a Masonry gallery with 12 or more images on a page long enough to scroll. Then repeat on a few other layouts, such as Justified, Polaroid, Slider and Custom grid.

1. **Menu:** the entry shows under its label in Motion → Entrance (or Hover), in Lite and Pro. A Pro hover preset shows the PRO pill in Lite.
2. **Preview:** choosing it plays it on the canvas at once. For an entrance, replay plays it again, and hovering it in the open menu plays it after a short pause.
3. **Speed:** Slow, Normal and Fast change its pace.
4. **Frontend:** after saving, an entrance plays once per item as it scrolls into view, and scrolling back up plays nothing. A hover preset moves as in the preview, with titles, captions and social icons.
5. **Reduced motion** (OS setting on): nothing moves on the frontend; the preview still plays.
6. **Animate on phones off:** nothing moves at phone width or in the preview's Phone viewport.
7. **Abilities:** writing `motion.entrance` / `motion.hover` with the new id through the settings ability is accepted.
