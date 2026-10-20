# Proofing manager

When a gallery is **locked for image proofing**, the editor keeps its normal takeover shell. Pro's **proofing manager** opens over it as a modal with two tabs: **Summary** (each client's selection) and **Invitations**. The proofing settings stay in the settings panel (Proofing category, under Client proofing).

## Purpose

Pro extension **image proofing** owns the modal, its data and its REST client. Lite keeps the schema, upsells, the lock state, the entry button, and an empty `window.modula.imageProofing` slot. Pro registers `Modal` (+ the lock REST helper) at runtime; Lite decides when it shows.

## Key files

### Lite (host / gates)

| File                                                                   | Role                                                                                       |
| ---------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| `platform/imageProofingRegistry.js` + `exposeImageProofingPlatform.js` | `window.modula.imageProofing.register({ Modal, api })`                                     |
| `hooks/useImageProofingRegistration.js`                                | Subscribe to late Pro registration                                                         |
| `context/ProofingModeContext.js`                                       | Lock state; `openManager` (locks first) / `closeManager`; `unlock` via the registered `api` |
| `components/proofing/ProofingManagerSlot.jsx`                          | Mounts the registered `Modal` while locked and open (`GallerySettingsShellRouter`)         |
| `components/proofing/ProofingManagerButton.jsx`                        | `proofing.manageProofing` row: "Lock gallery for proofing" / "Open proofing"               |
| `components/field/kinds/proofingSelectionRangeKind.jsx`                | Min / max selection sliders capped by the gallery's image count                            |
| `hooks/useProofingGalleryCapabilities.js`                              | Config-only entitlement gate                                                               |
| Schema `proofing.*` + upsell                                           | Stays in Lite                                                                              |

### Pro (`modula-pro/.../image-proofing/apps/settings-editor-proofing/`)

| Area                                          | Role                                                              |
| --------------------------------------------- | ----------------------------------------------------------------- |
| `components/proofing-manager/`                | The modal: header, Summary, Invitations, create invites (admin-ui) |
| `utils/proofingClients.js`                    | Client rows and counts from invitations + selections (unit-tested) |
| `utils/proofingCsv.js`                        | CSV downloads (all selections, one client's selection)            |
| `api/imageProofingRest.js` + hooks            | REST client for `modula-image-proofing/v1`                        |
| `admin/class-settings-editor-integration.php` | Enqueue after Lite settings-editor                                |

## Entry point

`proofing.manageProofing` is a presentation-only `actionButton` (`action: proofing_manage`) at the end of the Client proofing options (`proofing › hub › proofing-options`). `renderActionButtonKind` maps the action to `ProofingManagerButton`:

- Unlocked: **Lock gallery for proofing** calls `openManager()`, which locks the gallery and then opens the manager. Disabled until the gallery has images.
- Locked: **Open proofing** opens the manager.
- Only in the takeover with the Image Proofing extension active (`canUseImageProofing`); Lite-only installs keep the schema upsell.

A gallery that opens already locked opens with the manager on top. Closing it reveals the editor; **Stop proofing** in the modal calls `unlock()`, and the slot unmounts the modal once the gallery is unlocked.

## UI stack

The modal is built from `admin-ui` (Pro's proofing bundle aliases `admin-ui` to the Lite checkout in `webpack.config.settings-editor-proofing.js`) inside the host's `GalleryModal` and `AdminUiScope`, both from `window.modula.settingsEditorHost`. admin-ui's CSS comes from Lite's editor bundle.

## Data flow

```text
gallery locked for proofing and manager open?
  → ProofingManagerSlot reads the imageProofing registration
  → if Modal registered → Pro's proofing manager over the takeover shell
  → else nothing (no proofing UI)
```

## REST surface

Configured from localized config; typical routes (Pro `imageProofingRest.js`):

- `PUT …/config/lock/{galleryId}`
- `GET …/invitations/{galleryId}`
- `GET …/gallery-selections/{galleryId}`
- Invitation CRUD + email send mutations; selection unlock and delete

Exact paths live in the Pro API module — grep `fetchProofing*` when adding endpoints.

## Client-facing frontend (React v2 shortcode)

The manager above handles invitations and submissions. **Client selection UI** is separate:

| Stack                  | Bundle                     | Location                                          |
| ---------------------- | -------------------------- | ------------------------------------------------- |
| Legacy PHP shortcode   | `public/image-proofing/`   | `modula-pro/.../apps/image-proofing/` (unchanged) |
| Modern React shortcode | `public/gallery-proofing/` | `modula-pro/.../apps/gallery-proofing/`           |

Bridge in Lite: `modula:gallery:mounted` / `modula:gallery:destroyed` from `apps/frontend-gallery/bootstrap.jsx`. Pro injects `metadata.galleryProofing` when `image_proofing` is on. Same invite URLs: gallery permalink + `?mip_name=`. See [frontend-gallery 05](../../../frontend-gallery/docs/contributors/05-pro-runtime-and-parity.md).

Client REST (gallery-proofing bundle, not settings-editor `imageProofingRest.js`):

- `GET …/config/{galleryId}` — min/max, owner bypass
- `GET …/selections/{galleryId}` — restore draft/submitted
- `POST …/selections` — save or submit (`X-MIP-Identifier` for guests)

## How to extend

1. **New manager action:** add it to the Summary or Invitations component in Pro `components/proofing-manager/`.
2. **New REST action:** add to Pro `api/imageProofingRest.js` + TanStack hook.
3. **New proofing setting:** add to v2 document under `proofing` group in PHP and to the `proofing-options` drill in `settings-v2-editor-navigation.php`; regenerate schema. It shows in the settings panel with the Lite upsell pattern ([07-upsells-and-pro-gating.md](./07-upsells-and-pro-gating.md)).

## Related docs

- [01-architecture-and-bootstrap.md](./01-architecture-and-bootstrap.md) — platforms / host
- [07-upsells-and-pro-gating.md](./07-upsells-and-pro-gating.md)
- [15-rest-query-and-cache.md](./15-rest-query-and-cache.md)
- Pro PHP: `modula-pro/includes/extensions/image-proofing/`

## Manual test checklist

### Admin (takeover)

- [ ] Proofing → Client proofing on shows the options and **Lock gallery for proofing** (Pro + extension); disabled with a hint when the gallery has no images
- [ ] Lock opens the manager; Close shows the editor; the button now reads **Open proofing**
- [ ] Reopening a locked gallery opens with the manager on top
- [ ] Summary: counts, Download all selections, per client Download selections / Unlock submission / Delete submission (inline confirm)
- [ ] Invitations: Create invites (invite URL or email), Copy and open invite URL, Send email, Expire / Activate, Delete (inline confirm)
- [ ] Stop proofing unlocks the gallery and closes the manager
- [ ] Min / max selection sliders stop at the gallery's image count
- [ ] Lite alone: proofing hub shows upsell; no manager / REST client

### Client frontend (modern shortcode)

- [ ] Guest with valid `?mip_name=` sees selection handles + floating helper
- [ ] Owner / author sees normal gallery (no proofing UI)
- [ ] Draft save restores on reload; submit locks gallery
- [ ] Selection persists across pagination (IDs, not only visible page)
- [ ] Legacy shortcode (`modula_use_modern_shortcode = false`) still uses old bundle
