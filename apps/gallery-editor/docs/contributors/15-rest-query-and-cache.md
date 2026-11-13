# REST, query, and cache

TanStack Query wraps WordPress REST for **settings**, **bootstrap**, **media**, and **extension** APIs. Prefer existing query keys and invalidation helpers over ad-hoc fetches.

## Purpose

Centralize HTTP, caching, and refetch semantics so preview, form, and import flows stay consistent after mutations.

## Key files

| File | Role |
|------|------|
| `query/client.js` | Shared `QueryClient` |
| `query/useGallerySettingsV2Query.js` | Settings GET/PATCH cache key |
| `query/usePatchGallerySettingsV2Mutation.js` | PATCH + cache update + bootstrap invalidation |
| `query/useGalleryBootstrapQuery.js` | Items + metadata for preview |
| `hooks/useInvalidateGalleryBootstrap.js` | `invalidateQueries` helper |
| `api/galleryUploadApi.js` | Item upload/patch/reorder/sort pipeline |
| `api/wpRestGalleryPostApi.js` | Post title/status |
| Extension `api/*` | Instagram, content galleries, proofing, video AJAX |

## Core routes (settings editor)

| Operation | Route |
|-----------|--------|
| Load grouped settings | `GET modula/v2/gallery/{id}/settings` |
| Save settings (partial) | `PATCH modula/v2/gallery/{id}/settings` |
| Load preview items | `GET modula/v2/gallery/{id}/bootstrap?context=settings_editor` |
| Save the item catalog (editor save) | `POST modula/v2/gallery/{id}/upload/save-merged-items` |
| Patch item by index (not called by the editor) | `POST modula/v2/gallery/{id}/upload/patch-image-by-index` |
| Add/reorder/sort items | `POST modula/v2/gallery/{id}/upload/*` (see `galleryUploadApi.js`) |
| WP media attachment | `GET /wp/v2/media/{id}` |
| Gallery post | `PUT /wp/v2/modula-gallery/{id}` |

## Query keys (conventions)

| Key prefix | Data |
|------------|------|
| `['modula','gallery-settings-v2', galleryId]` | Grouped settings |
| `['modula','gallery-bootstrap', galleryId, 'settings_editor']` | Bootstrap payload |
| Extension-specific | See `get*QueryKey()` in each `api/*.js` |

## When to PATCH settings vs upload API

| Change | API |
|--------|-----|
| Global gallery options (type, lightbox, hover builder JSON in settings) | Settings PATCH |
| Per-image title, caption, focus, order | Preview store; the editor save stores the catalog (`save-merged-items`) |
| Import ZIP/folder/Instagram | Upload pipeline + invalidate bootstrap |
| Proofing invitations | `modula-image-proofing/v1` |

## PATCH mutation side effects

`usePatchGallerySettingsV2Mutation` on success:

1. `setQueryData` for settings query
2. `invalidateQueries` for bootstrap (preview items may depend on settings)

## How to extend

1. **New read endpoint:** add `api/yourFeatureRest.js` + `hooks/useYourFeatureQuery.js` with stable query key export.
2. **After mutation affecting preview:** call `useInvalidateGalleryBootstrap()` or `queryClient.invalidateQueries` with bootstrap key.
3. **Do not** bypass `apiFetch` nonce middleware registered in `index.js`.

## Extension REST modules

| Module | Namespace |
|--------|-----------|
| `api/instagramRest.js` | `modula-instagram/v1` |
| `api/contentGalleriesRest.js` | `modula-content-galleries/v1` |
| `api/imageProofingRest.js` | `modula-image-proofing/v1` |
| `api/videoAdminAjax.js` | admin-ajax (not REST) |

Hooks wrapping these live in `hooks/useInstagram*`, `hooks/useContentGalleries*`, `hooks/useProofing*`.

## Related docs

- [08-form-state-save-and-undo.md](./08-form-state-save-and-undo.md)
- [09-live-preview-and-takeover.md](./09-live-preview-and-takeover.md)
- [06-extension-import-dialogs.md](./06-extension-import-dialogs.md)

## Manual test checklist

- [ ] Settings save updates query cache; preview reflects new settings
- [ ] Item patch invalidates/refreshes bootstrap when needed
- [ ] No duplicate concurrent PATCH (takeover save status serializes)
- [ ] Extension import success refreshes bootstrap without full page reload
