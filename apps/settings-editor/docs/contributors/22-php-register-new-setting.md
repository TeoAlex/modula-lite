# Register a new setting (PHP v2)

Checklist for adding a persisted gallery setting to the **grouped v2** model (`modula_settings_v2`). For React-only presentation (order, composite rows, patches), see [04-adding-fields-and-features.md](./04-adding-fields-and-features.md) §B–C.

## Data flow

1. **Classic save:** `modula-settings` (flat) → `Adapter::to_grouped()` → `Sanitizer::sanitize_grouped()` → `modula_settings_v2`.
2. **Settings editor:** `PATCH /modula/v2/gallery/{id}/settings` with grouped JSON → merge → sanitize → write v2 (+ dual-write flat via `Adapter::to_flat()` where enabled).
3. **Read:** `GET /modula/v2/gallery/{id}/settings` or `Meta_Sync::get_settings_v2()`.

**Conventions:** flat keys = `snake_case`; grouped keys = `camelCase` inside named groups (`general`, `layout`, …).

## Checklist

| Step | File                                                 | Action                                                                                                                          |
| ---- | ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| 1    | `includes/v2/settings/data/settings-v2-document.php` | Add key under the correct group: `type`, `default`, optional `enum` / `minimum` / `maximum`.                                    |
| 2    | `includes/v2/settings/class-field-registry.php`      | If the setting exists in legacy flat admin: map `'flat_key' => [ 'group' => '…', 'key' => 'camelCase' ]`. Skip if v2/REST-only. |
| 3    | `includes/v2/settings/class-sanitizer.php`           | Usually **nothing** — schema drives validation. Custom group logic: filter `modula_v2_sanitize_group_{group}`.                  |
| 4    | `includes/v2/class-meta-sync.php`                    | **Nothing** for standard fields.                                                                                                |
| 5    | Regenerate                                           | `php scripts/generate-modula-settings-schemas.php` then `npm run build:settings-editor`.                                        |
| 6    | Frontend parity (if visitor-visible)                 | `apps/gallery-shared/utils/settingsToConfig.js` + [frontend-settings-parity-matrix.md](../../../gallery-shared/docs/frontend-settings-parity-matrix.md).  |

Do **not** hand-edit `apps/settings-editor/generated/*`.

## Schema example

```php
// In settings-v2-document.php under a group, e.g. 'general':
'myNewOption' => [
    'type'    => 'string',
    'enum'    => [ 'off', 'on' ],
    'default' => 'off',
],
```

## Adapter example (legacy flat key)

```php
// class-adapter.php $flat_to_grouped:
'my_new_option' => [ 'group' => 'general', 'key' => 'myNewOption' ],
```

**v2-only setting:** omit adapter entry; write via REST or code that updates grouped meta directly.

## REST API

| Method          | Route                              | Notes                                                                 |
| --------------- | ---------------------------------- | --------------------------------------------------------------------- |
| `GET`           | `/modula/v2/gallery/{id}/settings` | Optional `group`, `groups`, `key` query args.                         |
| `PATCH` / `PUT` | `/modula/v2/gallery/{id}/settings` | Body: partial grouped object; merge + sanitize. Requires `edit_post`. |

```http
PATCH /wp-json/modula/v2/gallery/123/settings
Content-Type: application/json
X-WP-Nonce: {nonce}

{"general":{"shuffle":true}}
```

Implementation: `includes/v2/rest/class-settings-controller.php`. Client: [15-rest-query-and-cache.md](./15-rest-query-and-cache.md).

## Extensions (Pro / add-ons)

Without editing core files:

- **Schema:** filter `modula_v2_settings_schema` — add groups/keys with `type`, `default`, `enum`.
- **Sanitize:** filter `modula_v2_sanitize_group_{group}` — return sanitized group array.

For flat compatibility, the extension must save the flat key in legacy paths **and** provide adapter mapping (or grouped writes via REST).

## Special mappings

Legacy combinations mapped in `Adapter::to_grouped()` (e.g. `type=grid` + `gridType=automatic` → `general.type=justified-grid`) live in `apply_legacy_type_mapping()` — use only when product requires a single v2 enum from multiple flat fields.

## Related

- Schema groups reference: [21-php-settings-schema-reference.md](./21-php-settings-schema-reference.md)
- Editor field UI after regen: [04-adding-fields-and-features.md](./04-adding-fields-and-features.md)
