---
name: modula-extension-import-dialogs
description: Add or refactor takeover extension import dialogs (Instagram, Content Galleries, Video) using the shared shell, host context, registry lazy loading (Phase B), and runtime Pro registration (Phase C). Use when wiring Add New flows, code-splitting import UI, or moving workflows to modula-pro bundles.
---

# Modula — Extension import dialogs (takeover)

## When this skill applies

Use when working on:

- `apps/settings-editor/components/import-dialog/*`
- `apps/settings-editor/platform/ExtensionImportHostContext.js`
- `apps/settings-editor/platform/createTakeoverImportModal.jsx`
- `apps/settings-editor/platform/extensionImportRegistry.js`
- `apps/settings-editor/platform/exposeExtensionImportPlatform.js`
- `apps/settings-editor/components/instagram/InstagramImportModal.jsx`
- `apps/settings-editor/components/content-galleries/ContentGalleriesImportModal.jsx`
- `apps/settings-editor/components/video/VideoImportModal.jsx`
- `apps/settings-editor/components/GalleryTakeoverPreviewChrome.jsx`
- `apps/settings-editor/utils/takeoverAddNewMenuModel.js`

Pair with [modula-settings-editor skill](../../SKILL.md) and [06-extension-import-dialogs.md](../../docs/contributors/06-extension-import-dialogs.md).

## Non-negotiables

1. **Shell ≠ workflow** — `TakeoverImportDialogShell` is presentational only.
2. **Host context for shared services** — workflows use `useExtensionImportHost()`; never import `GalleryTakeoverPreviewChrome`.
3. **Factory for modal wrapper** — `createTakeoverImportModal({ Workflow, getRemountKey? })`.
4. **Bootstrap refresh** — `invalidateBootstrap()` from host after successful import.
5. **REST stays in Pro** — PHP routes in modula-pro; Lite keeps thin `api/*` + hooks until Phase C moves them.
6. **Gating before load** — `isExtensionImportEntitled(entry, editor)` before `entry.load()` runs.
7. **Registry is source of truth** — Add New `reactFlow`, entitlement `extensionSlug`, and lazy `load` must match.

## Evolution phases

| Phase | Status | Summary |
|-------|--------|---------|
| **A** | Done | Shell + context + factory + static wiring |
| **B** | Done | Registry `load: () => import()`; `TakeoverExtensionImportModals` lazy-mounts one chunk per `openFlow` |
| **C** | Spec (below) | Move workflows to Pro bundles; register at runtime via `window.modula.extensionImport` |

---

## Phase B (implemented)

### How it works

1. `extensionImportRegistry.js` registers entries with `load`, `reactFlow`, `extensionSlug`, optional `modalProps`.
2. User picks Add New row → `openExtensionImport(reactFlow)`.
3. `TakeoverExtensionImportModals` resolves entry, checks entitlement, `React.lazy(entry.load)`, `Suspense` + spinner fallback.
4. Webpack emits separate async chunks (instagram, content-galleries, video, …).

### Registry entry shape

```js
registerExtensionImport({
  id: 'instagram',                    // unique stable id
  extensionSlug: 'modula-instagram',  // proGateLock entitlement
  reactFlow: 'instagram',             // matches Add New row + openFlow
  modalProps: { mode: 'single' },     // optional, spread onto modal
  load: () => import('../components/instagram/InstagramImportModal'),
});
```

### Adding a flow (Phase B checklist)

1. [ ] Implement workflow + `createTakeoverImportModal` export (default export).
2. [ ] Register with `load` (static string path for webpack).
3. [ ] Add Add New row with same `reactFlow` + `extensionSlug`.
4. [ ] Feature SCSS partial (imported from `index.scss` or takeover preview bundle).
5. [ ] Verify: chunk loads only on open; closing unmounts; remount on gallery switch.

### Do not

- Static-import modals in `TakeoverExtensionImportModals` (defeats Phase B).
- Call `load()` without entitlement check.
- Put `load` paths behind variables webpack cannot analyze.

---

## Phase C specification (implementation backlog)

**Goal:** Lite ships **host infrastructure only** (context, shell, registry, Add New gating, upsell). Each Pro extension ships its **own JS bundle** that registers import UI at runtime. No Instagram/Video/Content Galleries workflow code in Lite main bundle (except upsell stubs if needed).

### Success criteria

- [ ] Settings editor main bundle has **no** static/lazy imports of Pro extension import workflows from Lite tree.
- [ ] Pro extension enabled → Add New opens modal from Pro chunk.
- [ ] Pro extension disabled / not entitled → Add New shows existing upsell badges; **no** chunk load.
- [ ] Multiple extensions can register without editing Lite host code.
- [ ] Workflows still use `useExtensionImportHost()` and `TakeoverImportDialogShell` from a **shared platform surface**.

### Runtime API (Lite — already exposed)

Bootstrapped in `apps/settings-editor/index.js` via `exposeExtensionImportPlatform()`:

```js
window.modula.extensionImport.register(entry);
window.modula.extensionImport.list();
```

`registerExtensionImport(entry)` merges into the same registry Map used by Phase B. Entries should set `source: 'pro'`.

**Registration timing:** Pro bundle runs on `DOMContentLoaded` or immediately after enqueue, **before** user opens Add New. Re-registering same `id` overwrites entry (new `load` wins).

### Pro bundle contract

Each extension that owns an import dialog ships:

| Artifact | Responsibility |
|----------|----------------|
| `apps/admin-import/index.js` (or similar) | Calls `window.modula.extensionImport.register({ … })` |
| `*ImportModal.jsx` | `createTakeoverImportModal` + workflow |
| `api/*`, `hooks/*` | REST clients (move from Lite when migrating) |
| `index.scss` | Feature styles |
| PHP `wp_enqueue_script` | Depends on `modula-settings-editor` handle; loads **after** settings editor |

Example Pro registration:

```js
window.modula?.extensionImport?.register({
  id: 'instagram',
  extensionSlug: 'modula-instagram',
  reactFlow: 'instagram',
  source: 'pro',
  load: () => import('./InstagramImportModal'),
});
```

### Shared platform surface (to extract before / during Phase C)

Pro workflows must not deep-import Lite app paths. Create a stable barrel (webpack alias or separate package):

```
apps/settings-editor/platform/public/
  ExtensionImportHostContext.js   → useExtensionImportHost
  createTakeoverImportModal.jsx
  TakeoverImportDialogShell.jsx   (re-export)
  extensionImportRegistry.js      → registerExtensionImport only (or window only)
```

**Option A (monorepo):** webpack `alias` `@modula/settings-editor-platform` → `apps/settings-editor/platform/public`.

**Option B (later):** npm workspace package `@modula/extension-import-platform`.

Pro bundle `externals` or `import` from Lite: `@wordpress/*`, `@tanstack/react-query` as shared.

### Lite registry migration steps (per extension)

For each of: Instagram, Content Galleries, Video/Playlist:

1. [ ] **Pro:** Move `components/<feature>/`, `api/<feature>*`, `hooks/use<Feature>*`, SCSS to modula-pro extension folder.
2. [ ] **Pro:** Add enqueue on gallery edit / takeover screen only when extension enabled.
3. [ ] **Pro:** Register entry with `load` pointing to Pro bundle relative import.
4. [ ] **Lite:** Remove `load` from built-in `registerExtensionImport` call (or remove entire Lite registration for that id).
5. [ ] **Lite:** Keep Add New row + `extensionSlug` gating unchanged.
6. [ ] **Lite:** Remove lazy chunk from Lite webpack output (verify bundle analyzer).
7. [ ] QA: entitled user, non-entitled, extension toggled off mid-session, gallery switch, import completes → bootstrap refresh.

### PHP / enqueue order

```
1. modula-settings-editor (Lite) — host, registry, exposeExtensionImportPlatform
2. modula-pro-instagram-admin-import (example) — register only, small entry
3. (async) feature chunk loaded on first modal open
```

Conditions:

- Do not enqueue Pro import bundle when `! extension enabled` or wrong admin screen.
- Use `wp_script_add_data( ..., 'defer', true )` only if registration still runs before user interaction.

### Add New menu (unchanged in Phase C)

`getTakeoverAddNewMenuDefinition()` rows stay in Lite with `reactFlow` + `extensionSlug`. No Pro change required if `reactFlow` matches registered entry.

Optional future: Pro registers menu rows via second API — **out of scope** unless product needs dynamic rows.

### Entitlements

Stay in Lite using `resolveProGateLock` + PHP `extensionEntitlements`. Pro bundles must not bypass gating. Host never calls `load` when `!isExtensionImportEntitled(entry, editor)`.

### Styling

- Shared shell SCSS stays in Lite (loaded with settings editor).
- Feature SCSS moves with Pro bundle; enqueue feature stylesheet with Pro script OR inject via JS import in Pro entry.

### Error handling

- Keep `SettingsEditorErrorBoundary` around lazy modal in `TakeoverExtensionImportModals`.
- Pro registration failure (API missing): modal never loads; console error in dev.

### Testing matrix (Phase C)

| Case | Expected |
|------|----------|
| Lite only | No Pro chunks; upsell on Add New |
| Pro, extension off | Badge "Enable extension"; no load |
| Pro, extension on, first open | Spinner → modal; network shows async chunk |
| Import success | Preview refreshes via `invalidateBootstrap` |
| Register after editor boot | Add New works once register runs |
| Duplicate `id` register | Later registration wins |

### Risks / mitigations

| Risk | Mitigation |
|------|------------|
| Pro bundle loads before `window.modula.extensionImport` | Enqueue dependency on settings-editor; guard with retry or `DOMContentLoaded` |
| Circular deps Pro ↔ Lite | Platform barrel; no workflow imports from GalleryTakeoverPreviewChrome |
| Webpack can't split Pro `import()` | Static string in `load`; one entry file per extension |
| Stale Lite chunks after migration | Remove Lite `load` registrations; verify dist output |

### Phase C task order (recommended)

1. Extract `platform/public` barrel + document webpack alias for Pro build.
2. Pilot **one** extension (suggest Video — smallest UI) to Pro bundle + runtime register.
3. Remove pilot from Lite registry `load`.
4. Migrate Instagram (largest).
5. Migrate Content Galleries.
6. Delete orphaned Lite `api/*` / hooks if fully moved.
7. Update this skill status table: Phase C → Done.

---

## Layer diagram

```
GalleryTakeoverPreviewChrome
  └── ExtensionImportHostProvider
        └── TakeoverExtensionImportModals (openFlow → registry.load → lazy chunk)
              └── createTakeoverImportModal export
                    └── *ImportWorkflow
                          ├── useExtensionImportHost()
                          └── TakeoverImportDialogShell
```

## Key files

| Piece | Path |
|-------|------|
| Registry + entitlement | `platform/extensionImportRegistry.js` |
| Runtime expose (Phase C) | `platform/exposeExtensionImportPlatform.js` |
| Lazy host | `components/import-dialog/TakeoverExtensionImportModals.jsx` |
| Host context | `platform/ExtensionImportHostContext.js` |
| Modal factory | `platform/createTakeoverImportModal.jsx` |
| Dialog shell | `components/import-dialog/TakeoverImportDialogShell.jsx` |
| Open state | `hooks/useTakeoverPreviewImportFlows.js` |
| Preview import host | `components/import-dialog/TakeoverPreviewImportModals.jsx` |

## Anti-patterns

- Static-importing all modals in the host.
- One mega `ImportModal` with boolean flags.
- Workflow importing form bundle instead of `useExtensionImportHost()`.
- Pro bundle registering without `extensionSlug` (breaks gating).
- Dynamic `import()` path built from runtime string (breaks code splitting).

## Reference implementations

- **Fullscreen + toolbar:** Instagram (`InstagramImportModal.jsx`)
- **Compact form:** Content Galleries, Video (`modalProps.mode`)
