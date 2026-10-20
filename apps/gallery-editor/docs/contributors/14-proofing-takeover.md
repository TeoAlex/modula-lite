# Proofing takeover

When a gallery is **locked for image proofing**, the editor switches from normal settings takeover to a dedicated **proofing shell** with invitations, submissions, and proofing-specific settings.

## Purpose

Pro extension **image proofing** owns the functional takeover UI. Lite keeps schema, upsells, lock gating, and an empty `window.modula.imageProofing` slot. Pro registers `TakeoverShell` (+ lock REST helpers) at runtime.

## Key files

### Lite (host / gates)

| File                                                                   | Role                                           |
| ---------------------------------------------------------------------- | ---------------------------------------------- |
| `platform/imageProofingRegistry.js` + `exposeImageProofingPlatform.js` | `window.modula.imageProofing.register`         |
| `hooks/useImageProofingRegistration.js`                                | Subscribe to late Pro registration             |
| `components/GallerySettingsShellRouter.jsx`                            | Renders registered `TakeoverShell` when locked |
| `context/ProofingModeContext.js`                                       | Lock toggle; REST via registered `api`         |
| `hooks/useProofingGalleryCapabilities.js`                              | Config-only entitlement gate                   |
| `components/proofing/ProofingLockButton.jsx`                           | Shared Lock CTA (metabox + redesign nested)    |
| `settings-panel/SettingsPanelItems.jsx`                                | Redesign Proofing section Lock entry           |
| Schema `proofing.*` + upsell                                           | Stays in Lite                                  |

### Pro (`modula-pro/.../image-proofing/apps/gallery-editor-proofing/`)

| Area                                          | Role                                       |
| --------------------------------------------- | ------------------------------------------ |
| `ProofingTakeoverShell` + tabs / sidebar      | Full-screen proofing UI (shared-ui chrome) |
| `api/imageProofingRest.js` + hooks            | REST client for `modula-image-proofing/v1` |
| `admin/class-settings-editor-integration.php` | Enqueue after Lite settings-editor         |

## Lock entry (redesign)

On takeover V2, the **Proofing** tab's "Client proofing" toggle holds its options in a section under it. When the Image Proofing extension is active and the gallery is unlocked, `ProofingLockButton` renders in:

1. `CategoryPanelContent` (legacy hub / metabox nested stack)
2. that section, in place of its fields (`SettingsPanelItems`, redesign settings panel)

Both call `useProofingMode().lock()` — no duplicate lock logic. Lite-only installs keep the schema upsell; Lock appears only when `canUseImageProofing` is true.

## UI stack

Proofing workspace chrome uses Lite host-exported **shared-ui** (`Button`, `IconButton`, `Tabs`, `FieldStack`, `TextInput`, `ActionRow`, …) via `window.modula.settingsEditorHost`. Schema fields on the Settings tab still render through `SchemaFieldRow` / composites.

## Data flow

```text
gallery locked for proofing?
  → Lite router reads imageProofing registration
  → if TakeoverShell registered → Pro shell
  → else normal GalleryTakeoverShell (upsell / no proofing UI)
```

## REST surface

Configured from localized config; typical routes (Pro `imageProofingRest.js`):

- `GET/POST …/config/{galleryId}`
- `GET …/invitations/{galleryId}`
- `GET …/gallery-selections/{galleryId}`
- Invitation CRUD + email send mutations

Exact paths live in the Pro API module — grep `fetchProofing*` when adding endpoints.

## Client-facing frontend (React v2 shortcode)

Admin takeover above manages invitations and submissions. **Client selection UI** is separate:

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

1. **New proofing tab:** add under Pro `settings-editor-proofing` tabs + sidebar nav.
2. **New REST action:** add to Pro `api/imageProofingRest.js` + TanStack hook.
3. **New proofing setting:** add to v2 document under `proofing` group in PHP; regenerate schema — sidebar may show under Protection hub with Lite upsell pattern ([07-upsells-and-pro-gating.md](./07-upsells-and-pro-gating.md)).

## Related docs

- [01-architecture-and-bootstrap.md](./01-architecture-and-bootstrap.md) — platforms / host
- [07-upsells-and-pro-gating.md](./07-upsells-and-pro-gating.md)
- [15-rest-query-and-cache.md](./15-rest-query-and-cache.md)
- Pro PHP: `modula-pro/includes/extensions/image-proofing/`

## Manual test checklist

### Admin takeover

- [ ] Redesign: Advanced → Image proofing shows **Lock gallery for proofing** (Pro + extension)
- [ ] Locked gallery opens proofing shell, not normal preview (Pro + extension)
- [ ] Unlock / Stop proofing returns to settings takeover
- [ ] Create invites: Tabs + FieldStack forms; invitations table actions (copy / email / expire / delete)
- [ ] Summary shows submissions when present; download uses shared-ui primary button
- [ ] Settings tab schema fields + unlock link to gallery configuration
- [ ] Lite alone: proofing hub shows upsell; no proofing shell / REST client

### Client frontend (modern shortcode)

- [ ] Guest with valid `?mip_name=` sees selection handles + floating helper
- [ ] Owner / author sees normal gallery (no proofing UI)
- [ ] Draft save restores on reload; submit locks gallery
- [ ] Selection persists across pagination (IDs, not only visible page)
- [ ] Legacy shortcode (`modula_use_modern_shortcode = false`) still uses old bundle
