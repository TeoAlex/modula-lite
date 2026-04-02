# Plan: editor setări React + v2 ca sursă de adevăr

Document de urmărit pentru implementare. Bifează taskurile pe măsură ce avansezi.

**Obiectiv:** UI nou (React + `@wordpress/components`) pe structura grupată v2; preview legat de fluxul existent (Backbone); pe termen mediu citire/scriere directă pe `modula_settings_v2`, adapter folosit pentru migrare și compat `modula-settings` (flat).

**Fișiere utile:**

- `includes/v2/settings/data/settings-v2-document.php` + `apps/settings-editor/generated/modula-settings-schema-v2.json` — tipuri și default-uri (`php scripts/generate-modula-settings-schemas.php`)
- `apps/settings-editor/generated/modula-settings-form-schema.js` — schema formular React (modul generat cu i18n; același script PHP / `npm run build:settings-editor`)
- `includes/v2/settings/class-adapter.php` — mapare flat ↔ grouped
- `includes/v2/class-meta-sync.php` — sync la save: flat → grouped → `modula_settings_v2`
- `includes/v2/rest/class-settings-controller.php` — REST v2 (GET existent)

---

## Faza 0 — Contract de date și documentație

- [x] Plan urmăribil în acest fișier
- [x] `modula-settings-schema-v2.md`: meta canonic `modula_settings_v2`, cale adapter V2, alias legacy
- [x] Închidere flat `slider_arrows_inside` → grouped `slider.arrowsInside` în Adapter + schema v2
- [x] ADR scurt în `settings-v2-register-setting.md` (secțiunea „Țintă arhitectură (editor React)”)
- [x] Regenerat form schema în `apps/settings-editor/generated/`; `flatKeysInSampleNotInAdapter` gol față de payload-ul de referință

### Criterii de ieșire Faza 0

Documentația nu mai contrazice codul pentru meta key și locația adapterului. Lista cheilor nemapate are decizie per cheie sau este ticketată.

**Status:** îndeplinit pentru branch-ul curent (inclusiv mapare `slider_arrows_inside`, ADR în `settings-v2-register-setting.md`, form schema regenerat).

---

## Faza 1 — Backend: REST salvare v2 + dual-write

- [x] Ruta `PUT` și `PATCH` pe `modula/v2/gallery/(?P<id>\d+)/settings` — `permission_callback` `edit_post` (`check_gallery_edit` în `includes/v2/rest/class-settings-controller.php`)
- [x] Body JSON grouped → merge peste `Meta_Sync::get_settings_v2` existent → `Sanitizer::sanitize_grouped` → `modula_settings_v2`
- [x] Dual-write: `Adapter::to_flat( $sanitized )` → `modula-settings` (preview / legacy; `updated_post_meta` re-sync-uiește v2 din flat — idempotent)
- [x] La încărcare editor: migrare lazy dacă lipsește v2 — `Meta_Sync::ensure_settings_v2_from_flat` pe `load-post.php` (edit galerie) + apel din GET REST dacă userul are `edit_post`
- [x] Test manual în WP: GET + PATCH același `id` + verificare post meta — vezi secțiunea „Verificare Faza 1” de mai jos

### Criterii de ieșire Faza 1

Salvare din client REST fără submit formular PHP validă și păstrează flat + v2 coerente.

---

## Faza 2 — Shell React în admin

- [x] App nou `apps/settings-editor/` + build (`webpack.config.react-apps.js`, `npm run build:settings-editor` / inclus în `npm run build`)
- [x] Enqueue doar pe screen edit `modula-gallery` cu `post_id >= 1`; **feature flag** `modula_enable_modern_settings_editor` (implicit `false`)
- [x] Root DOM: metabox dedicat `modula-settings-editor-v2` (`Modula\V2\Admin\Settings_Editor_Metabox`) cu `#modula-settings-editor-root`
- [x] Bootstrap (`wp_localize_script` → `modulaSettingsEditor`): `galleryId`, `nonce` (`wp_rest`), `isPro`, `upgradeUrl`; rutele REST folosesc path relativ (compat `api-fetch`); schema form — Faza 3
- [x] Smoke: GET `modula/v2/gallery/{id}/settings?group=general` + afișare JSON în card experimental

### Criterii de ieșire Faza 2

Pe ecranul de editare galerie, cu flag activ, apare cardul „Settings (v2 preview)” cu datele grupului `general` sau mesaj de eroare REST; tab-urile clasice rămân sub el.

**Activare dev:** într-un mu-plugin sau `functions.php` (doar pentru test):

```php
add_filter( 'modula_enable_modern_settings_editor', '__return_true' );
```

---

## Faza 3 — Renderer formular + dependențe + upsell

- [x] Mapare `control.kind` din form schema (generat) → componente WP (`FieldControl`)
- [x] Stare formular: [`@tanstack/react-form`](https://tanstack.com/form) — fără reducer custom; PATCH minimal din diff vs. baseline server
- [x] Strat reguli UI: `data/form-rules.json` + `fieldVisibility.js` (subscribe la `form.state.values`)
- [x] Upsell Lite: `LITE_LOCKED_GROUP_IDS` + notice + link `upgradeUrl`; câmpuri dezactivate în acele secțiuni
- [x] Validare client (`validateFieldValue`, `collectPatchValidationErrors`); server rămâne autoritate

---

## Faza 4 — Pod Backbone / preview

- [ ] Audit: cum citește preview-ul setările (`data-setting`, model Backbone)
- [ ] La schimbare React: emite evenimente compatibile sau actualizează flat în memorie (debounce) pentru preview
- [ ] Nu face flat sursa de adevăr; doar proiecție pentru legacy

---

## Faza 5 — Rollout

- [ ] Feature flag (`apply_filters` / constantă) până la stabilizare
- [ ] Verificare Modula Pro: același contract REST / hooks
- [ ] Deprecare treptată: opțional oprire scriere flat după N versiuni

---

## Riscuri (rezumat)

| Risc | Mitigare |
|------|----------|
| Preview dependent de flat | Dual-write + proiecție flat debounced |
| Chei nemapate în Adapter | Faza 0 + mapări |
| Fără PATCH înainte de UI | Faza 1 înainte de Faza 3 completă |

---

## Verificare Faza 1 (manual)

1. **GET** (galerie publicată, fără autentificare):  
   `curl -sS "https://example.com/wp-json/modula/v2/gallery/{id}/settings?group=general"` → JSON grupat, fără HTML în body.
2. **PATCH** (cont cu drept de editare): Application Password sau cookie + `X-WP-Nonce`. Exemplu Basic Auth:  
   `curl -sS -u "USER:APP_PASSWORD" -X PATCH "…/wp-json/modula/v2/gallery/{id}/settings" -H "Content-Type: application/json" -d '{"general":{"shuffle":true}}'` → HTTP 200 și răspuns cu obiectul complet sanitizat.
3. **Post meta**: în baza de date sau cu WP-CLI: `wp post meta get {id} modula_settings_v2` — JSON cu aceleași valori ca răspunsul GET după PATCH; `modula-settings` (flat) trebuie să rămână aliniat (dual-write).
4. **Migrare lazy**: șterge temporar meta `modula_settings_v2` pentru o galerie de test care are `modula-settings`; deschide editarea galeriei în admin sau fă GET REST autentificat — meta v2 trebuie recreat din flat.

---

## Istoric

| Data | Notă |
|------|------|
| 2025-03-25 | Plan inițial + Faza 0 (docs) începută |
| 2025-03-25 | Faza 1: PUT/PATCH settings în `class-settings-controller.php` |
| 2025-03-25 | Faza 1: lazy v2 backfill (`Meta_Sync` + GET REST cu `edit_post`), documentație verificare manuală |
| 2025-03-25 | Faza 2: shell React (`apps/settings-editor`), enqueue + mount condiționate, smoke GET general |
