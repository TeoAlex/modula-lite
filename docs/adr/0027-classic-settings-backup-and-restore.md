# Classic settings backup on Convert; Restore classic editor

When an admin runs **Convert to new editor** on a classic gallery, the listing writes a **classic settings backup** (`_modula_classic_settings_backup`) from current flat `modula-settings`, replacing any previous backup, then sets `_modula_beta`. **Restore classic editor** (⋮, Beta galleries with a backup only) confirms, restores that flat backup, clears `_modula_beta`, deletes `modula_settings_v2`, and keeps the backup meta. Same shortcode. Galleries only in v1; albums stay one-way. No backup for galleries created as Beta or converted before this shipped — Restore is hidden without a backup.

Considered: flag-only clear of `_modula_beta` (dishonest after Beta dual-writes flat meta); never refreshing the backup on a later Convert (Restore would return a stale first snapshot). Rejected. Prior rejection of any revert (`.out-of-scope/revert-beta-gallery.md`) is withdrawn in favor of this backup contract.
