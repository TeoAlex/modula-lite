# Cum se înregistrează o setare nouă (Settings v2)

Acest document descrie pașii pentru a adăuga o setare nouă în sistemul de settings v2 al Modula (structură grupată, salvată în `modula_settings_v2`).

## Fluxul setărilor v2

1. **Salvare**: Când se salvează o galerie, `modula-settings` (flat) este citit din post meta → convertit la format grupat (Adapter) → sanitizat (Sanitizer) → salvat ca JSON în `modula_settings_v2`.
2. **Citire**: `modula_settings_v2` este citit ca JSON și returnat ca array grupat. Poți converti la flat cu `Adapter::to_flat()` dacă ai nevoie de chei plate pentru frontend/admin.

**Convenții:**

- **Flat** (legacy): chei `snake_case`, ex. `grid_type`, `show_navigation`.
- **Grouped** (v2): grupuri (`general`, `layout`, `lightbox`, etc.) și chei **camelCase** în fiecare grup, ex. `gridType`, `showNavigation`.

### Țintă arhitectură (editor React)

- **Sursa de adevăr** pentru tipuri și formă: structura **grouped** validată de schemă și `Sanitizer`, persistată ca JSON în **`modula_settings_v2`**.
- **`modula-settings` (flat)** rămâne în uz în tranziție pentru formularele existente, preview Backbone și compatibilitate; poate fi **derivat** din grouped acolo unde e nevoie (`Adapter::to_flat`), astfel încât frontend-ul nou poate lucra direct cu grouped fără să reconstruiască mental mapări inverse la fiecare citire.
- Un endpoint REST de salvare PATCH/PUT (planificat) va accepta grouped, va sanitiza și va scrie `modula_settings_v2`, iar pentru perioada de tranziție poate **rescrie și flat** pentru a nu rupe preview-ul vechi.

---

## Pași pentru o setare nouă

### 1. Schema (definiția setării)

Fișier: **`includes/v2/settings/data/settings-v2-document.php`** (sursă canonică); export JSON în `apps/settings-editor/generated/modula-settings-schema-v2.json`

Adaugă cheia în grupul potrivit. Fiecare cheie poate avea:

- `type`: `string`, `integer`, `boolean`, `array`, `object`
- `default`: valoare implicită
- `enum`: (opțional) listă de valori permise pentru string
- `minimum` / `maximum`: (opțional) pentru integer

**Exemplu – setare string cu enum:**

```json
"general": {
  "type": { "type": "string", "enum": ["grid", "justified-grid"], "default": "grid" },
  "my_new_option": { "type": "string", "enum": ["off", "on"], "default": "off" }
}
```

**Exemplu – setare numerică cu min/max:**

```json
"layout": {
  "my_number": { "type": "integer", "minimum": 0, "maximum": 100, "default": 50 }
}
```

Dacă pui setarea în schema, **Sanitizer-ul** o va valida și sanitiza automat (inclusiv enum și min/max). Nu este nevoie de cod suplimentar în Sanitizer pentru setări simple.

---

### 2. Adapter (mapare flat ↔ grouped)

Fișier: **`includes/v2/settings/class-adapter.php`**

Pentru ca setarea să fie populată din **modula-settings** (flat) în v2 și invers, adaugă o intrare în **`$flat_to_grouped`**:

```php
'my_new_option' => array( 'group' => 'general', 'key' => 'myNewOption' ),
```

- **Cheia flat** (stânga): cum apare în `modula-settings` (admin/salvare legacy). Folosește `snake_case`.
- **group**: exact numele grupului din schema (ex. `general`, `layout`, `lightbox`).
- **key**: cheia din schema în **camelCase** (ex. `myNewOption` pentru `my_new_option`).

După adăugare:

- La salvare: valoarea din flat `my_new_option` este pusă în grouped `general.myNewOption`.
- La `to_flat()`: `general.myNewOption` devine `my_new_option` în array-ul flat.

**Setare doar în v2 (fără echivalent flat):**  
Dacă setarea vine doar din REST/extensie și nu există în formularul admin legacy, poți să **nu** o pui în Adapter. Ea va exista doar în `modula_settings_v2` (citită/scrisă via API sau la citirea grouped). Dacă mai târziu adaugi un câmp în admin care salvează în `modula-settings`, atunci adaugi și maparea în Adapter.

---

### 3. Sanitizer

Fișier: **`includes/v2/settings/class-sanitizer.php`**

Nu este nevoie să modifici Sanitizer-ul pentru setări standard. El folosește schema (tip, `enum`, `default`, `minimum`, `maximum`) pentru fiecare cheie din fiecare grup.

Pentru logică specială (ex. culori, obiecte complexe):

- Poți folosi filterul **`modula_v2_sanitize_group_{group}`** și returna un array sanitizat pentru tot grupul.
- Sau adaugi logică custom în Sanitizer doar pentru acel grup/cheie, dacă este cazul.

---

### 4. Meta Sync (salvare v2)

Fișier: **`includes/v2/class-meta-sync.php`**

Nu necesită modificări. La fiecare salvare a galeriei:

1. Se citește `modula-settings` (flat).
2. Se apelează `Adapter::to_grouped( $flat )` → include noua cheie dacă ai adăugat-o în Adapter.
3. Se apelează `Sanitizer::sanitize_grouped( $grouped )` → aplică regulile din schema (inclusiv pentru noua cheie).
4. Rezultatul se salvează ca JSON în `modula_settings_v2`.

Dacă setarea este doar în v2 (fără în Adapter), ea trebuie scrisă prin API sau prin cod care citește grouped, o modifică și scrie din nou meta-ul v2.

---

## REST API: citire și salvare grouped v2

Namespace: `modula/v2`. Implementare: `includes/v2/rest/class-settings-controller.php`.

| Metodă | Rută | Permisiuni | Comportament |
|--------|------|------------|--------------|
| `GET` | `/gallery/{id}/settings` | Public dacă galeria e `publish`, altfel `edit_post` | Returnează grouped v2 (același format ca `Meta_Sync::get_settings_v2`). Parametri opționali: `group`, `groups`, `key`. |
| `PUT`, `PATCH` | `/gallery/{id}/settings` | `edit_post` pentru acel `id` | Body: JSON obiect `{ "numeGrup": { "cheieCamel": valoare, ... }, ... }`. Se face **merge** peste setările v2 existente (per grup, chei noi/suprascrise), apoi sanitizare, scriere `modula_settings_v2` și **`modula-settings` (flat)** via `Adapter::to_flat` (dual-write pentru compatibilitate). |

Antet: `Content-Type: application/json`. Autentificare REST standard WordPress (nonce `X-WP-Nonce` pentru sesiune admin).

**Exemplu PATCH (schimbă doar o cheie în `general`):**

```http
PATCH /wp-json/modula/v2/gallery/123/settings
Content-Type: application/json
X-WP-Nonce: {nonce}

{"general":{"type":"slider"}}
```

---

## Rezumat checklist

| Pas | Fișier | Acțiune |
|-----|--------|--------|
| 1 | `settings-v2-document.php` | Adaugă cheia în grupul potrivit: `type`, `default`, opțional `enum` / `minimum` / `maximum`. Regenerează JSON cu `php scripts/generate-modula-settings-schemas.php`. |
| 2 | `includes/v2/settings/class-adapter.php` | Adaugă în `$flat_to_grouped`: `'flat_key' => array( 'group' => 'groupName', 'key' => 'camelCaseKey' )` dacă setarea există și în flat (admin). |
| 3 | Sanitizer | Nimic pentru setări standard; opțional filter/sanitizare custom per grup. |
| 4 | Meta Sync | Nimic. |

---

## Extensii (Pro / addon-uri)

Fără a modifica fișierele core:

- **Schema**: folosește filterul **`modula_v2_settings_schema`** și adaugă/ modifici grupuri sau chei în array-ul `$schema` (structură: `group => [ key => [ 'type' => ..., 'default' => ... ] ]`).
- **Sanitizare custom**: folosește **`modula_v2_sanitize_group_{group}`** și returnezi array-ul sanitizat pentru acel grup.

Exemplu adăugare grup/cheie din extensie:

```php
add_filter( 'modula_v2_settings_schema', function ( $schema ) {
    $schema['myExtension'] = $schema['myExtension'] ?? array();
    $schema['myExtension']['myKey'] = array(
        'type'    => 'string',
        'enum'    => array( 'a', 'b' ),
        'default' => 'a',
    );
    return $schema;
} );
```

Pentru ca setarea să ajungă și în flat (să fie salvată în `modula-settings`), extensia trebuie să salveze în admin cheia flat corespunzătoare și să adauge maparea în Adapter (sau să furnizeze un mapping propriu flat → grouped la salvare).

---

## Mapări speciale (ex. masonry + auto → justified-grid)

Dacă o combinație de setări vechi trebuie transformată într-o singură valoare v2, se poate folosi logică în **Adapter** după ce se construiește `$grouped`, în metoda `to_grouped()`. Exemplu: `type === 'grid'` și `gridType === 'automatic'` → se setează `general.type = 'justified-grid'`. Vezi `apply_legacy_type_mapping()` în `class-adapter.php`.

---

## Formular React (generator)

- **`docs/modula-settings-editor-feature-plan.md`** — plan pe faze (editor React, REST PATCH, preview, rollout).
- **`apps/settings-editor/generated/modula-settings-form-schema.js`** — modul generat (PHP): fiecare câmp din `Field_Registry` + tip din documentul v2 + `control` sugerat; stringuri vizibile cu `__()` / `@wordpress/i18n` pentru traduceri din bundle; importat de `apps/settings-editor/data/formSchema.js`.
- **Regenerare:** `php scripts/generate-modula-settings-schemas.php` sau `npm run generate:settings-schemas` / `npm run build:settings-editor`.
- Chei din payload **fără** mapare în Adapter apar în `flatKeysInSampleNotInAdapter` (ex.: legacy care nu intră în v2).
