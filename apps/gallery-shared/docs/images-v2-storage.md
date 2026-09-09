# Modula — images v2 storage (analysis, contract, agent plan)

Team-facing architecture for gallery **image rows** (`modula-images` / `modula_images_v2`). Covers envelope format, embedded rows, chunking roadmap, and server-side filter + pagination invariants.

**Scope:** modern stack only (shortcode v2, React `modula-gallery`, REST/settings editor v2). Legacy shortcode bundles are out of scope unless explicitly branched.

Settings schema reference: [gallery-editor/21-php-settings-schema-reference.md](../gallery-editor/docs/contributors/21-php-settings-schema-reference.md).

---

## 1. Executive summary

| Topic                  | Detail                                                                                                                                                                                                               |
| ---------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **v1 source of truth** | Post meta `modula-images` — array of row objects, used by CPT, REST upload, and many integrations.                                                                                                                   |
| **v2 derivative**      | Post meta `modula_images_v2` — JSON envelope; image rows derived from `modula-images`, plus **embedded rows (content blocks / shortcodes) that exist only in v2** and are preserved on sync via `Images\Item_Merge`. |
| **Canonical v2 read**  | `Meta_Sync::get_images_v2()` — for **modern code**; supports envelope, legacy single blob, or flat JSON list (internal migrations / QA), without requiring support for the legacy front stack.                       |
| **New in code**        | `Modula\V2\Images\Adapter` — type normalization + **envelope** `{ format, version, items }` on write; read is backward-compatible with legacy JSON `[ {...}, ... ]`.                                                 |
| **Pagination**         | **Not** implemented end-to-end yet; §6 describes the **single target model**: chunks + manifest, lean rows, filtering and UI pagination **on the server**.                                                           |

---

## 2. Covered scenarios (checklist — **modern stack**)

1. **Classic CPT save** (also required for legacy DB shape) — `modula-images` updated → `updated_post_meta` → `sync_images_v2` → v2 write (envelope and, per §12, chunks when modern mode / threshold is active).
2. **Save post (bulk)** — `save_post_modula-gallery` reads both metas and syncs again (already exists).
3. **REST upload** (`Gallery_Upload_Controller`) — writes `modula-images` → same sync chain.
4. **Modern shortcode (v2)** — `get_gallery_images()` uses `get_images_v2()` where applicable; fallback to `modula-images` only in **modern shortcode code** when v2 is missing (behavior for new galleries, not a guarantee for legacy integrators).
5. **REST GET images** — `Settings_Controller::get_images` uses `get_images_v2()`; the response remains a **list** of objects (no envelope in the API).
6. **Existing data in `modula_images_v2`** stored as a flat JSON array — `unwrap_items()` recognizes it and returns it unchanged as a list.
7. **Pro / extensions** — `modula_v2_images_before_save` still receives the list in `modula-images` shape **before** normalization (contract preserved).
8. **Extra rows (unknown keys)** — normalization keeps all keys; applies coercion only on known fields (`id`, `width`, `halign`, etc.).

---

## 3. Current architecture (before vs after)

### Before

- `sync_images_v2()` did `wp_json_encode( $images )` almost identical to v1 (possibly filtered).
- No version contract or gallery-level metadata slot in the same meta key.

### After (implemented)

1. `modula_v2_images_before_save` → v1-style list.
2. `Images\Adapter::normalize_images_for_v2_storage()` → stable types + per-row hook `modula_v2_normalize_image_row_before` + list hook `modula_v2_normalize_images_list`.
3. `Images\Adapter::wrap_envelope()` → structure:

```json
{
  "format": "modula-gallery-items-v2",
  "version": 2,
  "items": [ { "id": 1456, "halign": "center", ... }, ... ]
}
```

4. In the DB, a single JSON string remains in `modula_images_v2`.

**Envelope version 2** (`Images\Adapter::STORAGE_VERSION = 2`): same `format`, incremented `version`; the `items` list may be **mixed** — image rows (implicit `itemKind` absent or `image`) and **v2-only** rows:

| `itemKind`        | Role                                          | Main fields                                                                                                                 |
| ----------------- | --------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `image` (default) | Attachment / same contract as `modula-images` | `id`, URLs, focal, `video_*`, …                                                                                             |
| `content_block`   | Solid HTML block in the grid                  | `embeddedId` (UUID), `afterAttachmentId`, `afterOrdinal`, `title`, `description`, `blockBodyHtml`, colors, `width`/`height` |
| `shortcode`       | Shortcode stored and rendered server-side     | `embeddedId`, anchors as above, `shortcodeRaw`                                                                              |

Anchors `afterAttachmentId` / `afterOrdinal` (0-based) indicate **after which row this item appears** when `modula-images` is rebuilt and v2 is re-synced via `Item_Merge::merge_v1_with_preserved_embedded()`. `POST …/save-merged-items` sends the full interleaved list and updates v1 (images only) + v2 in one step (`Meta_Sync::persist_merged_gallery_items`).

The **conceptual schema** for an image row remains in `settings-v2-document.php` under `items`; embedded rows are extensions of the same array in `modula_images_v2` meta, not in `modula-images`.

---

## 4. Images vs settings v2

| Aspect                  | Settings (`modula_settings_v2`)             | Images (`modula_images_v2`)                                                               |
| ----------------------- | ------------------------------------------- | ----------------------------------------------------------------------------------------- |
| Flat ↔ grouped mapping | Yes — `Settings\Adapter` + `Field_Registry` | No flat mapping needed; model is already an object list compatible with v1.               |
| Strict sanitization     | `Settings\Sanitizer`                        | CPT `sanitize_images()` on v1 write; adapter applies **light coercion** on v2 derivative. |
| Separate meta key       | Yes (`modula_settings_v2`)                  | Yes (`modula_images_v2`) — already in use; now with envelope.                             |

A **dedicated images adapter** exists as `Modula\V2\Images\Adapter` (no equivalent existed before).

---

## 5. Current limitations (meta size)

- `modula_images_v2` is a **single JSON blob** per gallery.
- Practical limits: some hosts tolerate large values, but very large **post meta** degrades performance, backups, and the editor.
- **UI pagination** (loading “page 2” in the grid) does not solve the problem alone if the **entire** array is serialized on every browser save.

Conclusion: for very large galleries, §6 defines **chunking + lean rows** and **server-side filter/UI pagination** as the single direction (not alternative variants).

---

## 6. Target model: chunks + lean rows + server-side filter and UI pagination

No custom tables. One design covering **hundreds / thousands of images** and **filtering + server-side UI pagination** (see §11).

**Why not one huge `post_meta`:** in WordPress, `meta_value` is usually `LONGTEXT` (theoretically very large), but in practice a single string with thousands of JSON rows + page HTML degrades **PHP memory** (decode/encode), the **editor**, backups, and sometimes hosting tools. The goal is **not** to depend on “the entire catalog in one serialized entry” for large collections — neither for `modula-images` long term, nor for `modula_images_v2` as a monolithic blob.

### 6.1 Storage: manifest + chunks + lean rows

**Manifest** — small dedicated key, e.g. `modula_images_v2_manifest`:

```json
{
	"version": 1,
	"format": "modula-gallery-items-manifest",
	"chunkSize": 200,
	"totalRows": 1000,
	"chunkCount": 5,
	"keys": [
		"modula_images_v2_p0",
		"modula_images_v2_p1",
		"modula_images_v2_p2",
		"modula_images_v2_p3",
		"modula_images_v2_p4"
	],
	"generation": 7
}
```

- **`chunkSize` / `chunkCount` / `keys`** — **storage** partition in the DB, not the “site page”.
- **`generation`:** incremented on major rewrites to avoid inconsistent reads during multi-meta updates.

**Chunks** — `modula_images_v2_p0` … `pN`: JSON with **controlled volume** (row list or mini-envelope `{ "items": [ ... ] }` compatible with `Images\Adapter`).

**Lean row content:** what is **gallery-specific** and needed for layout + **filter predicates**: `id`, global order (or derivable from manifest + index in chunk), `width` / `height`, `halign` / `valign`, `filters`, link, video/custom/exif fields where they are not attachment-only. **Without** duplicating large attachment data (title, standard caption, file dimensions, URLs) — those are **rehydrated** only for rows **returned** in a **UI page**, via `Item_Data_Processor` or equivalent.

**`modula-images` (v1):** remains in the DB for CPT, upload, and general WordPress compatibility; we **do not** optimize it for users who stay on legacy UI/front. For **modern galleries**, v2 sync may **split** into chunks; **grid read + filters** on the modern front go through the §6.2 service, not by serializing the entire catalog into HTML.

### 6.2 Read: single service (global filters → then UI page)

Rule from §11: when pagination is active and you **display fewer** items than the gallery total, **filtering and the UI slice** are **server-only**. The model above **does not compete** with that: chunks are **where** you store; the service decides **which rows** enter the response.

1. Read the manifest; walk chunks **in order** (or use a **derived index** updated on save — later optimization).
2. Apply **filters across the full catalog** (streaming / without necessarily holding everything in RAM).
3. `total_filtered` → compute `totalPages`; `offset = (page - 1) * perPage`; extract only the **UI page**.
4. **Enrich** only those rows for JSON/HTML.
5. Response: `items` + `pagination` (`totalItems`, `totalPages`, `currentPage`).

|                  | Role                                                                         |
| ---------------- | ---------------------------------------------------------------------------- |
| **Chunk (`pK`)** | **Persistence** slice; size chosen so each meta value stays manageable.      |
| **UI page**      | Result of one request: `perPage` elements from the **already filtered** set. |

### 6.3 Risks and mitigation

- **Write consistency:** manifest + chunks updated in a defined order (e.g. new chunks + manifest last) or `generation` bumped after commit.
- **Performance:** first implementation may scan all chunks on every filter; at scale, a light index (e.g. `id` + `filters`) or short-lived cache.
- **Existing single-blob data:** useful only when the same gallery moves to **modern mode** (e.g. first save or optional job); **not** required to backfill all legacy sites.

---

## 7. Constants and hooks (quick reference)

| Symbol                                      | Role                                                                    |
| ------------------------------------------- | ----------------------------------------------------------------------- |
| `Meta_Sync::IMAGES_V2_META_KEY`             | `modula_images_v2`                                                      |
| `Meta_Sync::IMAGES_V2_MANIFEST_META_KEY`    | reserved (`modula_images_v2_manifest`) — documented, not written yet    |
| `Images\Adapter::STORAGE_FORMAT`            | `modula-gallery-items-v2`                                               |
| `Images\Adapter::STORAGE_VERSION`           | `2` (v2: `content_block` / `shortcode` rows in `items`)                 |
| `Images\Item_Merge`                         | Re-inserts embedded rows after sync from v1                             |
| `Meta_Sync::persist_merged_gallery_items()` | Saves mixed list from REST editor; guard `internal_modula_images_write` |
| REST `…/upload/save-merged-items`           | Body `{ items: [...] }`                                                 |
| `modula_v2_images_before_save`              | `(array $images, int $post_id)` before normalization                    |
| `modula_v2_normalize_image_row_before`      | `(array $row, int $index)`                                              |
| `modula_v2_normalize_images_list`           | `(array $normalized, array $original)`                                  |

---

## 8. v2 data migration / rollback (dev, not “legacy end-user support”)

- **Envelope / chunks on save:** for galleries entering the **modern pipeline**, sync (or explicit migration) may write envelope then manifest + chunks per §12.
- **Read:** in **modern** code, always through a stable internal API (`get_images_v2()` or the catalog service that understands manifest).
- **Deploy rollback:** if a release is rolled back, consumers of **very old** meta are not the goal of this document; the team cares about **new** stack consistency after redeploy.
- **Data rollback:** DB backup remains best practice; we **do not** document restoration here for users who intentionally stay on legacy front.

---

## 9. Implementation files

- `includes/v2/images/class-adapter.php` — **new**
- `includes/v2/class-meta-sync.php` — envelope + `get_images_v2` unwrap
- `includes/v2/class-loader.php` — explicit autoload for `Images\Adapter`

---

## 10. Open product / architecture questions

1. Should **REST PATCH** be able to update **only one page** of images without resending the entire `modula-images`?
2. Where do we define the “gallery too large” threshold (image count / meta kB) to enable chunking?
3. Proofing / capabilities: do chunks require the same `edit_post` capability as the main meta?
4. Export/import compatibility (Toolset, migrations) — should the v2 envelope be documented in REST docs?
5. Filter + pagination: when the full catalog is not sent in HTML, the §6.2 **service** + §11 contract apply; the exact threshold (still client vs fully server) is a product decision.

---

## 11. Filtering vs pagination (frontend) — data universe

### 11.1 Correct invariant (product)

Order must always be:

1. **Apply filters across the entire gallery** (all relevant rows, by `filters` / categories / search / etc.).
2. **Then** paginate the result (slice or “page N” request from the already filtered set).

If you do the reverse — **server pagination → browser only has 20 rows → `applyFilter` runs only on those** — the user sees “another 20” but dozens of matches still “in the queue”, because the rest never reached `originalItems`.

This is independent of `modula_images_v2` storage: it is a contract between **PHP (what goes in `data.items`)** and **Redux (`originalItems`)**.

### 11.2 What React code does today (modula-lite)

In `apps/gallery-shared/utils/preloadState.js`:

- `originalItems` = **copy of the entire** `data.items` from the JSON script.
- `items` = optional first slice when `pagination.type === 'client'` and “page” mode.

In `useGalleryActions.applyFilter` (`client` mode), filtering uses `items.originalItems`. So the logic is **“filter the full catalog from bootstrap”** — correct **if and only if** `data.items` contains **the entire** gallery.

### 11.3 Where the problem appears in practice (why server-side is required)

When PHP trims the list **before** JSON (e.g. some flows paginate `images` before shortcode), the React bootstrap only contains a window — client filtering is truncated. We **do not** require refactoring those flows for legacy users; the **modern flow** must avoid this pattern using the §6.2 service.

### 11.4 “Server” modes (`pagination.type === 'server'` / `fetchFunction`)

Here filtering and pagination should be delegated to the server: each request sends `filters` + `page` + `perPage`; the response = **only the page slice** from the **already filtered** set, plus `totalItems` / `totalPages` for the UI.

Watch `itemsSlice` (RTK): on `getItems.fulfilled` with `type === 'filter'`, `originalItems` is set to **`items` from the response** (often a single page). For server filtering, the response must **not** be treated as the “full catalog”; totals come from `pagination` in the response, and filter changes reset to page 1.

### 11.5 Frontend roadmap when pagination is “partial”

If **gallery image count** exceeds **per page**, **grid + filter data** must be delivered through the same **server service** as §6.2: first paint may contain only page 1 + `pagination`, and filter/page changes = **fetch** with `filters`, `page`, `perPage`. Bootstrap with `data.items` = full catalog may remain an **optimization** for small galleries on the modern stack; it is not the solution for large collections.

### 11.6 Link to `modula_images_v2`

The filter/pagination service reads the catalog **from manifest + chunks** (§6.1), not assuming the browser has all rows. After global filtering, it returns **one UI page** + totals, optionally with attachment rehydration only for those rows.

---

## 12. Agent implementation plan (modern only)

Recommended order; each step can be a separate PR. **Do not** modify the classic PHP shortcode, old admin bundles, or legacy Pro pagination JS unless you **explicitly** branch on “if modern gallery” — otherwise **zero** touch.

### Phase 0 — “Modern gallery” signal

- Stable definition: e.g. v2 boolean setting / `gallerySchemaVersion` / “use REST catalog” stored on the post or derived from shortcode **v2** output + `modula-gallery` script.
- Document the constant or key in code (single place).

### Phase 1 — Chunk + manifest storage (PHP)

- Extend `Meta_Sync` (or new class `Modula\V2\Images\ChunkedStorage`): on sync, if `modern && count > threshold` (or always for modern — decision from §10.2), write `modula_images_v2_manifest` + `modula_images_v2_p*` with **lean** rows (§6.1), `generation`.
- Optionally keep single `modula_images_v2` blob as **internal legacy** until cutover, or delete after successful chunk write — defined in implementation.
- `Images\Adapter`: helpers `splitToChunks`, `validateManifest`.

### Phase 2 — Catalog read for service (PHP)

- Implement `get_catalog_iterator( $post_id )` or `get_all_rows_for_filtering()` which:
    - if manifest exists → read chunks in order;
    - else → current `get_images_v2()` behavior (blob/envelope) **only** for transition.
- **No** loading the full catalog on the front for galleries above threshold.

### Phase 3 — REST endpoint “paginated items + filters”

- New route or extend `Settings_Controller` / dedicated controller: args `gallery_id`, `page`, `perPage`, `filters` (JSON), nonce/cap `read_post`.
- Response: `{ items: [...], pagination: { totalItems, totalPages, currentPage } }`; items = rows after **global filter** + **rehydration** only for the slice (existing processor).
- Filter mapping: align with `clientLogic.filterItems` (`category`, `tag`, `search`, etc.) on the server.

### Phase 4 — Modern shortcode: bootstrap + `fetchFunction`

- In `build_gallery_data` / v2 equivalent: if modern && pagination && total > perPage:
    - `pagination.type = 'server'`;
    - `data.items` = page 1 only (or empty + initial fetch);
    - localize `fetchFunction` that hits the Phase 3 REST endpoint (with `galleryId`, credentials).
- **Do not** change code that feeds the **non-modern** shortcode.

### Phase 5 — React (`gallery-shared`)

- Ensure `pagination.type === 'server'` and `fetchFunction` also covers **filter changes** (not only page change).
- Fix `itemsSlice` extraReducers: on server response, **do not** overwrite `originalItems` with one page as “full catalog”; `originalItems` stays unused or only for small client mode.
- `useGalleryActions`: filters call the server when `pagination.server || totalItems > threshold` (per contract).

### Phase 6 — Pro / extensions

- If Pro pagination slices `images` **before** the modern shortcode, add **only** an override conditioned on “modern gallery” (disable pre-shortcode slice for that case) or let the modern shortcode ignore that filter — **without** changing behavior for non-modern sites.

### Phase 7 — QA and metrics

- Matrix: small modern gallery, large gallery + filter + page 2, CPT save, editor v2 upload.
- Verify HTML/JS responses for the **non-modern** shortcode did **not** change (smoke).

---

_Last updated: legacy out-of-scope principle; §8 rewritten; §12 agent plan added._
