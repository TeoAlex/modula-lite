# Modula — stratul de stocare imagini v2 (analiză, plan, contract)

Document destinat echipei pentru acceptare. Descrie starea curentă, cheile de meta, fluxul de salvare, implementarea „adapterului” și **modelul unic** de stocare/citire pentru galerii mari (§6), fără tabele custom.

### Principiu: doar stack-ul modern (fără angajament legacy)

**Nu** ne propunem să modificăm sau să „reparăm” fluxul vechi de galerie (shortcode clasic, bundle-uri vechi, combinații Pro legacy) pentru utilizatorii care rămân pe versiuni/comportamente anterioare. Dacă ei întâlnesc limite la `modula-images` monolitic, filtrare doar pe pagină, etc., **este în afara scopului** acestui proiect.

Implementarea din §6, §11 și **planul pentru agent (§12)** vizează **exclusiv** utilizatorii pe **noul stack** (ex. shortcode modern v2, frontend `modula-gallery` React, REST/settings editor v2 acolo unde e deja folosit). Feature flag sau detectare explicită (setare galerie / versiune bundle) poate separa „modern” de „legacy” fără a atinge codul vechi.

---

## 1. Rezumat executiv

| Ce | Detaliu |
|----|---------|
| **Sursă de adevăr v1** | Post meta `modula-images` — array de obiecte (rânduri), folosit de CPT, REST upload, multe integrări. |
| **Derivat v2** | Post meta `modula_images_v2` — JSON envelopă; rânduri imagine derivate din `modula-images`, plus **rânduri încorporate (bloc conținut / shortcode) care există doar în v2** și se păstrează la sync prin `Images\Item_Merge`. |
| **Citire canonică v2** | `Meta_Sync::get_images_v2()` — pentru **codul modern**; suportă envelopă, blob unic vechi sau listă JSON (migrații interne / QA), fără cerință de suport pentru stack-ul vechi de front. |
| **Nou în cod** | `Modula\V2\Images\Adapter` — normalizare tipuri + **envelopă** `{ format, version, items }` la scriere; citire retro-compatibilă cu JSON vechi `[ {...}, ... ]`. |
| **Paginare** | Încă **nu** implementată end-to-end; §6 descrie **modelul unic** țintă: chunk-uri + manifest, rânduri slabe, filtrare și paginare UI **pe server**. |

---

## 2. Situații acoperite (checklist — **stack modern**)

1. **Salvare clasică CPT** (necesar și pentru legacy DB shape) — `modula-images` actualizat → `updated_post_meta` → `sync_images_v2` → scriere v2 (envelopă și, după §12, chunk-uri dacă activ modul modern / prag).
2. **Save post (bulk)** — `save_post_modula-gallery` citește ambele metas și sync din nou (deja existent).
3. **REST upload** (`Gallery_Upload_Controller`) — scrie `modula-images` → același lanț de sync.
4. **Shortcode modern (v2)** — `get_gallery_images()` folosește `get_images_v2()` unde e cazul; fallback la `modula-images` doar în **codul shortcode-ului modern** dacă v2 lipsește (comportament pentru galerii noi, nu garanție pentru integratori legacy).
5. **REST GET imagini** — `Settings_Controller::get_images` folosește `get_images_v2()`; răspunsul rămâne **lista** de obiecte (fără envelopă în API).
6. **Date existente în `modula_images_v2`** stocate ca JSON array plat — `unwrap_items()` le recunoaște și le întoarce neschimbate ca listă.
7. **Pro / extensii** — `modula_v2_images_before_save` primește în continuare lista în forma `modula-images` **înainte** de normalizare (contract păstrat).
8. **Rânduri extra (chei necunoscute)** — normalizarea păstrează toate cheile; aplică doar coerciții pe câmpuri cunoscute (`id`, `width`, `halign`, etc.).

---

## 3. Arhitectură actuală (înainte vs după)

### Înainte

- `sync_images_v2()` făcea `wp_json_encode( $images )` aproape identic cu v1 (eventual filtrat).
- Nu exista contract de versiune sau loc pentru metadata la nivel de galerie în același meta.

### După (implementat)

1. `modula_v2_images_before_save` → listă în stil v1.
2. `Images\Adapter::normalize_images_for_v2_storage()` → tipuri stabile + hook per rând `modula_v2_normalize_image_row_before` + listă `modula_v2_normalize_images_list`.
3. `Images\Adapter::wrap_envelope()` → structură:

```json
{
  "format": "modula-gallery-items-v2",
  "version": 2,
  "items": [ { "id": 1456, "halign": "center", ... }, ... ]
}
```

4. În DB rămâne un singur string JSON în `modula_images_v2`.

**Versiunea 2 a envelopă** (`Images\Adapter::STORAGE_VERSION = 2`): același `format`, `version` incrementat; lista `items` poate fi **amestecată** — rânduri imagine (implicit `itemKind` absent sau `image`) și rânduri **doar v2**:

| `itemKind` | Rol | Câmpuri principale |
|------------|-----|-------------------|
| `image` (implicit) | Atașament / același contract ca `modula-images` | `id`, URL-uri, focal, video_*, … |
| `content_block` | Bloc HTML solid în grid | `embeddedId` (UUID), `afterAttachmentId`, `afterOrdinal`, `title`, `description`, `blockBodyHtml`, culori, `width`/`height` |
| `shortcode` | Shortcode stocat și randat server-side | `embeddedId`, ancore ca mai sus, `shortcodeRaw` |

Ancorele `afterAttachmentId` / `afterOrdinal` (0-based) indică **după care apare acest rând** când `modula-images` este reconstruit și v2 este rebifat prin `Item_Merge::merge_v1_with_preserved_embedded()`. `POST …/save-merged-items` trimite lista completă interclasată și actualizează v1 (doar imagini) + v2 într-un singur pas (`Meta_Sync::persist_merged_gallery_items`).

**Schema conceptuală** a unui rând imagine rămâne în `settings-v2-document.php` sub `items`; rândurile încorporate sunt extensii ale aceluiași array în meta `modula_images_v2`, nu în `modula-images`.

---

## 4. Adaptarea vs setările v2

| Aspect | Setări (`modula_settings_v2`) | Imagini (`modula_images_v2`) |
|--------|--------------------------------|------------------------------|
| Mapare flat ↔ grup | Da — `Settings\Adapter` + `Field_Registry` | Nu e nevoie de flat; modelul e deja o listă de obiecte compatibilă cu v1. |
| Sanitizare severă | `Settings\Sanitizer` | CPT `sanitize_images()` la scrierea în v1; adapterul face **coerciții ușoare** pe derivat v2. |
| Cheie nouă separată | Da (`modula_settings_v2`) | Da (`modula_images_v2`) — deja folosită; acum cu envelopă. |

Un **adapter dedicat imagini** există ca `Modula\V2\Images\Adapter` (nu exista echivalent înainte).

---

## 5. Limitări actuale (mărime meta)

- `modula_images_v2` este **un singur blob JSON** per galerie.
- Limite practice: unele medii imun la dimensiuni mari, dar **post meta** foarte mare degradate performanță, backup-uri, editor.
- **Paginarea în UI** (încărcare „page 2” în grid) nu rezolvă singură problema dacă **tot** array-ul este serializat la fiecare salvare din browser.

Concluzie: pentru galerii foarte mari, §6 fixează **chunking + rând slab** și **filtrare/paginare UI pe server** ca o singură direcție (nu variante alternative).

---

## 6. Model unic țintă: chunk-uri + rând slab + filtrare și paginare UI pe server

Fără tabele custom. Un singur design care acoperă **multe sute / mii de imagini** și **filtrare + paginare UI pe server** (vezi §11).

**De ce nu un singur `post_meta` uriaș:** în WordPress, `meta_value` este de obicei `LONGTEXT` (teoretic foarte mare), dar în practică un singur șir cu mii de rânduri JSON + HTML-ul paginii degradează **memoria PHP** (decode/encode), **editorul**, backup-urile și uneori instrumentele de hosting. Obiectivul este **să nu depindem** de „tot catalogul într-o singură intrare serializată” pentru colecții mari — nici pentru `modula-images` pe termen lung, nici pentru `modula_images_v2` ca blob monolitic.

### 6.1 Stocare: manifest + chunk-uri + rând slab

**Manifest** — cheie mică dedicată, ex. `modula_images_v2_manifest`:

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

- **`chunkSize` / `chunkCount` / `keys`** — partiție **de stocare** în DB, nu „pagina site”.
- **`generation`:** increment la rescrieri majore pentru a evita citiri inconsistente pe durata unui update multi-meta.

**Chunk-uri** — `modula_images_v2_p0` … `pN`: JSON cu **volum controlat** (listă de rânduri sau mini-envelopă `{ "items": [ ... ] }` compatibilă cu `Images\Adapter`).

**Conținut rând (slab):** ce e **specific galeriei** și necesar pentru layout + **predicate de filtrare**: `id`, ordine globală (sau derivabilă din manifest + index în chunk), `width` / `height`, `halign` / `valign`, `filters`, link, câmpuri video/custom/exif unde nu sunt doar pe attachment. **Fără** dublarea unui volum mare de date deja disponibile pe attachment (titlu, caption standard, dimensiuni fișier, URL-uri) — acestea se **rehidratează** doar pentru rândurile **returnate** într-o **pagină UI**, prin `Item_Data_Processor` / echivalent.

**`modula-images` (v1):** rămâne în DB pentru CPT, upload și compatibilitate generală WordPress; **nu** îl optimizăm pentru utilizatorii care continuă pe UI/front legacy. Pentru **galerii moderne**, sync-ul v2 poate **împărți** în chunk-uri; **citirea grid + filtre** pe front modern trece prin serviciul §6.2, nu prin serializarea întregului catalog în HTML.

### 6.2 Citire: serviciu unic (filtre globale → apoi pagină UI)

Regula din §11: dacă paginarea e activă și **afișezi mai puțin** decât totalul galeriei, **filtrarea și slice-ul pentru UI** sunt **numai pe server**. Modelul de mai sus **nu concurează** cu asta: chunk-urile sunt **unde** stochezi; serviciul decide **ce rânduri** intră în răspuns.

1. Citești manifestul; parcurgi chunk-urile **în ordine** (sau folosești un **index derivat** actualizat la salvare — optimizare ulterioară).
2. Aplici **filtrele pe întreg catalogul** (streaming / fără a ține neapărat tot în RAM).
3. `total_filtered` → calculezi `totalPages`; `offset = (page - 1) * perPage`; extragi doar **pagina UI**.
4. **Îmbogățești** doar acele rânduri pentru JSON/HTML.
5. Răspuns: `items` + `pagination` (`totalItems`, `totalPages`, `currentPage`).

| | Rol |
|---|-----|
| **Chunk (`pK`)** | Bucată de **persistență**; dimensiune aleasă ca fiecare valoare meta să rămână gestionabilă. |
| **Pagină UI** | Rezultatul unui request: `perPage` elemente din **mulțimea deja filtrată**. |

### 6.3 Riscuri și mitigare

- **Consistență la scriere:** manifest + chunk-uri actualizate într-o ordine definită (ex. chunk-uri noi + manifest la final) sau `generation` mărit după commit.
- **Performanță:** prima implementare poate parcurge toate chunk-urile la fiecare filtru; la scală, index ușor (ex. `id` + `filters`) sau cache pe termen scurt.
- **Date existente blob unic:** util doar când aceeași galerie trece pe **modul modern** (ex. prima salvare sau job opțional); **nu** e obligatoriu să backfill-ezi toate site-urile legacy.

---

## 7. Constante și filtre (referință rapidă)

| Simbol | Rol |
|--------|-----|
| `Meta_Sync::IMAGES_V2_META_KEY` | `modula_images_v2` |
| `Meta_Sync::IMAGES_V2_MANIFEST_META_KEY` | rezervat (`modula_images_v2_manifest`) — documentat, nefolosit încă |
| `Images\Adapter::STORAGE_FORMAT` | `modula-gallery-items-v2` |
| `Images\Adapter::STORAGE_VERSION` | `2` (v2: rânduri `content_block` / `shortcode` în `items`) |
| `Images\Item_Merge` | Reînserează rândurile încorporate după sync din v1 |
| `Meta_Sync::persist_merged_gallery_items()` | Salvează listă mixtă din editor REST; gard `internal_modula_images_write` |
| REST `…/upload/save-merged-items` | Body `{ items: [...] }` |
| `modula_v2_images_before_save` | `(array $images, int $post_id)` înainte de normalizare |
| `modula_v2_normalize_image_row_before` | `(array $row, int $index)` |
| `modula_v2_normalize_images_list` | `(array $normalized, array $original)` |

---

## 8. Migrare date v2 / rollback (dev, nu „suport legacy end-user”)

- **Envelopă / chunk-uri la salvare:** pentru galerii care intră pe **pipeline-ul modern**, sync-ul (sau migrarea explicită) poate scrie envelopă și apoi manifest + chunk-uri conform §12.
- **Citire:** în codul **modern**, mereu prin API intern stabil (`get_images_v2()` sau serviciul catalog care știe de manifest).
- **Rollback deploy:** dacă se retrage un release, problema consumatorilor **foarte vechi** de meta nu este obiectivul acestui document; echipei îi pasă de consistența **noii** stive după redeploy.
- **Rollback date:** backup DB rămâne best practice; **nu** documentăm aici restaurarea pentru utilizatori care rămân intenționat pe front legacy.

---

## 9. Fișiere atinse de implementare

- `includes/v2/images/class-adapter.php` — **nou**
- `includes/v2/class-meta-sync.php` — envelopă + `get_images_v2` unwrap
- `includes/v2/class-loader.php` — autoload explicit `Images\Adapter`

---

## 10. Întrebări deschise pentru produs / arhitectură

1. Vrem ca **REST PATCH** să poată actualiza **doar o pagină** de imagini fără retrimite întregul `modula-images`?
2. Unde definim limita „galerie prea mare” (număr de imagini / kB meta) pentru a activa chunking?
3. Proofing / drepturi: chunk-urile trebuie aceeași capabilitate `edit_post` ca și meta principală?
4. Compatibilitate export/import (Toolset, migrări) — envelopă v2 trebuie menționată în docs REST?
5. Filtrare + paginare: când nu trimiți tot catalogul în HTML, **serviciul** din §6.2 + contractul din §11; pragul exact (încă client vs tot server) e decizie de produs.

---

## 11. Filtrare vs paginare (frontend) — universul de date

### 11.1 Invariant corect (produs)

Ordinea trebuie să fie mereu:

1. **Se aplică filtrele pe întreaga galerie** (toate rândurile relevante, după `filters` / categorii / search / etc.).
2. **Apoi** se paginează rezultatul (slice sau request „page N” din setul deja filtrat).

Dacă faci invers — **paginare pe server → în browser rămân doar 20 de rânduri → `applyFilter` rulează doar pe aceștia** — utilizatorul vede „alte 20” dar încă zeci de potriviri „în coadă”, fiindcă restul nu au ajuns niciodată în `originalItems`.

Acest lucru este independent de stocarea `modula_images_v2`: este un contract între **PHP (ce pune în `data.items`)** și **Redux (`originalItems`)**.

### 11.2 Ce face codul React astăzi (modula-lite)

În `apps/gallery-shared/utils/preloadState.js`:

- `originalItems` = **copie a întregului** `data.items` din scriptul JSON.
- `items` = eventual primul slice, dacă `pagination.type === 'client'` și mod „page”.

În `useGalleryActions.applyFilter` (mod `client`), filtrarea folosește `items.originalItems`. Deci logica este **„filtrează tot catalogul din bootstrap”** — corect **dacă și numai dacă** `data.items` conține **toată** galeria.

### 11.3 De unde apare problema în practică (explică de ce trebuie server-side)

Când PHP taie lista **înainte** de JSON (ex. unele fluxuri cu paginare pe `images` înainte de shortcode), bootstrap-ul React conține doar o fereastră — filtrarea client e trunchiată. **Nu** cerem refactor al acelor fluxuri pentru utilizatorii legacy; **fluxul modern** trebuie să evite acest pattern folosind serviciul §6.2.

### 11.4 Moduri „server” (`pagination.type === 'server'` / `fetchFunction`)

Aici filtrarea și paginarea ar trebui delegate serverului: fiecare request trimite `filters` + `page` + `perPage`; răspunsul = **doar slice-ul paginii** din mulțimea **deja filtrată**, plus `totalItems` / `totalPages` pentru UI.

Atenție la `itemsSlice` (RTK): la `getItems.fulfilled` cu `type === 'filter'`, `originalItems` este setat la **`items` din răspuns** (adică adesea o singură pagină). Pentru filtrare server, **nu** trebuie tratat răspunsul ca „catalog complet”; totalurile vin din `pagination` în răspuns, iar schimbarea filtrului resetează la pagina 1.

### 11.5 Roadmap frontend când paginarea este „parțială”

Dacă **numărul de imagini din galerie** este mai mare decât **per pagină**, **datele pentru grid + filtre** trebuie livrate prin același **serviciu server** ca în §6.2: primul paint poate conține doar pagina 1 + `pagination`, iar schimbările de filtru/pagină = **fetch** cu `filters`, `page`, `perPage`. Bootstrap-ul cu `data.items` = tot catalogul poate rămâne doar ca **optimizare** pentru galerii mici pe stack modern; nu e soluția pentru colecții mari.

### 11.6 Legătură cu `modula_images_v2`

Serviciul de filtrare/paginare citește catalogul **din manifest + chunk-uri** (§6.1), nu presupune că browserul are toate rândurile. După filtrare globală, întoarce **o singură pagină UI** + totaluri, eventual cu rehidratare attachment doar pentru acele rânduri.

---

## 12. Plan de implementare pentru agent (modern only)

Ordinea recomandată; fiecare pas poate fi un PR separat. **Nu** modifica shortcode-ul PHP clasic, bundle-urile admin vechi sau JS Pro pagination legacy decât dacă introduci **explicit** un branch „dacă galerie modernă” — altfel **zero** touch.

### Faza 0 — Semnal „galerie modernă”

- Definiție stabilă: ex. setare v2 booleană / `gallerySchemaVersion` / „folosește REST catalog” salvată pe post sau derivată din faptul că output-ul e shortcode **v2** + script `modula-gallery`.
- Documentează constanta sau cheia în cod (un singur loc).

### Faza 1 — Stocare chunk + manifest (PHP)

- Extinde `Meta_Sync` (sau clasă nouă `Modula\V2\Images\ChunkedStorage`): la sync, dacă `modern && count > threshold` (sau mereu pentru modern — decizie din §10.2), scrie `modula_images_v2_manifest` + `modula_images_v2_p*` cu rânduri **slabe** (§6.1), `generation`.
- Păstrează eventual `modula_images_v2` blob unic ca **legacy intern** doar până la cutover, sau șterge după scriere chunk reușită — definit în implementare.
- `Images\Adapter`: helperi `splitToChunks`, `validateManifest`.

### Faza 2 — Citire catalog pentru serviciu (PHP)

- Implementare `get_catalog_iterator( $post_id )` sau `get_all_rows_for_filtering()` care:
  - dacă există manifest → citește chunk-uri în ordine;
  - altfel → comportamentul actual `get_images_v2()` (blob/envelopă) **doar** pentru tranziție.
- **Fără** încărcare în front a întregului catalog pentru galerii > prag.

### Faza 3 — Endpoint REST „items paginated + filters”

- Rută nouă sau extindere `Settings_Controller` / controller dedicat: args `gallery_id`, `page`, `perPage`, `filters` (JSON), nonce/cap `read_post`.
- Răspuns: `{ items: [...], pagination: { totalItems, totalPages, currentPage } }`; items = rânduri după **filtru global** + **rehidratare** doar pentru slice (processor existent).
- Mapare filtre: aliniază cu `clientLogic.filterItems` (chei `category`, `tag`, `search`, etc.) pe server.

### Faza 4 — Shortcode modern: bootstrap + `fetchFunction`

- În `build_gallery_data` / echivalent v2: dacă modern && paginare && total > perPage:
  - `pagination.type = 'server'`;
  - `data.items` = doar pagina 1 (sau gol + prim fetch);
  - localizează `fetchFunction` care lovește REST-ul din Faza 3 (cu `galleryId`, credențiale).
- **Nu** schimba codul care alimentează shortcode-ul **non-modern**.

### Faza 5 — React (`gallery-shared`)

- Asigură-te că `pagination.type === 'server'` și `fetchFunction` acoperă **și** schimbarea filtrelor (nu doar page change).
- Corectează `itemsSlice` extraReducers: la răspuns server, **nu** suprascrie `originalItems` cu o pagină ca „catalog complet”; `originalItems` rămâne nefolosit sau doar pentru mod client mic.
- `useGalleryActions`: filtrele cheamă server când `pagination.server || totalItems > threshold` (conform contract).

### Faza 6 — Pro / extensii

- Dacă paginarea Pro taie `images` **înainte** de shortcode modern, introduce **doar** override condiționat de „galerie modernă” (dezactivează slice pre-shortcode pentru acel caz) sau lasă shortcode modern să ignore acel filtru — **fără** schimbare comportament pentru site-uri care nu sunt modern.

### Faza 7 — QA și metrici

- Matrice: galerie mică modernă, galerie mare + filtru + pagină 2, salvare CPT, editor v2 upload.
- Verifică că **nu** s-au schimbat răspunsurile HTML/JS pentru shortcode-ul **non-modern** (smoke).

---

*Ultima actualizare: principiu legacy out-of-scope; §8 rescris; adăugat §12 plan agent.*
