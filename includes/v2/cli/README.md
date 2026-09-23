# Gallery WP-CLI (`wp modula gallery`)

Bulk **Convert to new editor** and **Restore classic editor** for galleries, using the same PHP seams as the gallery listing.

Albums are not supported. This is not Try the new editor (that path duplicates a gallery).

Implementation: `class-gallery-command.php`, `class-gallery-targets.php`. Registered on `cli_init` from the v2 loader.

## Prerequisites

- WP-CLI available on the site
- Modula Lite active
- Always pass a capable WordPress user: `--user=<id|login|email>`

Without `--user`, commands exit with: _No WordPress user is loaded…_

The user must be allowed to edit the target galleries (`edit_post` / convert capability checks inside `Beta_Gallery_Admin`).

## Quick start (convert)

```bash
# See classic vs beta before changing anything
wp modula gallery list --user=1

# Preview what --all would convert (published classic only by default)
wp modula gallery convert --all --dry-run --user=1

# Convert specific galleries
wp modula gallery convert 12 34 --user=1

# Convert all published classic galleries (requires --yes)
wp modula gallery convert --all --yes --user=1
```

Recommended order on a large site: `list` → `convert --all --dry-run` → `convert --all --yes`.

## Commands

### `wp modula gallery list`

Diagnostic table: `ID`, `title`, `status`, `editor` (`classic`|`beta`), `has_backup` (`yes`|`no`).

| Flag                | Default     | Notes                                  |
| ------------------- | ----------- | -------------------------------------- |
| `--status=<status>` | `any`       | Excludes trash when `any`              |
| `--format=<format>` | `table`     | `table`, `csv`, `json`, `ids`, `count` |
| `--fields=<fields>` | all columns | Comma-separated                        |

```bash
wp modula gallery list --user=1
wp modula gallery list --status=publish --format=ids --user=1
```

### `wp modula gallery convert`

In-place **Convert to new editor** for classic galleries: sets `_modula_beta`, writes/replaces **classic settings backup** from current flat `modula-settings`. Same post and shortcode.

| Argument / flag     | Notes                                                    |
| ------------------- | -------------------------------------------------------- |
| `[<id>...]`         | One or more gallery post IDs                             |
| `--all`             | All classic galleries matching `--status` (xor with IDs) |
| `--status=<status>` | With `--all` only. Default: `publish`                    |
| `--dry-run`         | Log what would happen; no writes. Does not need `--yes`  |
| `--yes`             | Required with `--all` for real writes                    |

```bash
wp modula gallery convert 12 --user=1
wp modula gallery convert --all --dry-run --user=1
wp modula gallery convert --all --yes --user=1
wp modula gallery convert --all --status=draft --yes --user=1
```

Already-Beta galleries are a no-op success (`Already beta`). Exit code `1` if any gallery errors.

### `wp modula gallery restore`

**Restore classic editor** from `_modula_classic_settings_backup`: restores flat settings, clears `_modula_beta`, deletes `modula_settings_v2`, keeps the backup meta.

| Argument / flag     | Notes                                                                 |
| ------------------- | --------------------------------------------------------------------- |
| `[<id>...]`         | Gallery post IDs                                                      |
| `--all`             | All Beta galleries matching `--status` (skips those without a backup) |
| `--status=<status>` | With `--all` only. Default: `publish`                                 |
| `--dry-run`         | No writes                                                             |
| `--yes`             | Required with `--all` for real writes                                 |

```bash
wp modula gallery restore 12 --user=1
wp modula gallery restore --all --dry-run --user=1
wp modula gallery restore --all --yes --user=1
```

Galleries created as Beta (or converted before backups existed) have no backup — listing hides Restore; CLI skips them under `--all` and errors when a specific ID has no backup.

## Rules of thumb

- Pass **IDs or `--all`**, never both.
- Bulk writes always need **`--yes`** (or use **`--dry-run`** first).
- `--all` convert targets **classic** only; `--all` restore targets **beta** only.
- Default write status is **`publish`**. Use `--status=` to include drafts/private if needed.
- Help text mirrors WP-CLI annotations: `wp help modula gallery convert`

## Related product docs

- Glossary: **Convert to new editor**, **Classic settings backup**, **Restore classic editor**, **Gallery WP-CLI** in `CONTEXT.md`
- ADR: `docs/adr/0027-classic-settings-backup-and-restore.md`
