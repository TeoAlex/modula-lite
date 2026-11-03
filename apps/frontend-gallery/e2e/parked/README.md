# Parked specs

These specs cover features that the current release does not ship. They are
kept as a backup. They do not run:

- `playwright.config.cjs` ignores `**/parked/**`;
- `run.cjs` runs a family's pre-checks only while its spec file is in the
  parent folder (`prechecksFor()`);
- `--spec` accepts only files in the parent folder.

| Specs                                                                                           | Feature                 | Why parked                                                                            |
| ----------------------------------------------------------------------------------------------- | ----------------------- | ------------------------------------------------------------------------------------- |
| `abilities-storage.spec.cjs`, `abilities-cloud-jobs.spec.cjs`, `abilities-cloud-image.spec.cjs` | Folders storage/offload | Needs `wpchill-folders`, which the wordpress.org package excludes (`.distignore`).    |
| `abilities-media.spec.cjs`                                                                      | Folders media organizer | Same. Its shared-text test also ships; `abilities-instagram-ai` keeps a similar test. |

Known open issues while parked are in
`.scratch/e2e-full-suite-regressions/issues/`: 07 (fixed), 09, and 10 for
storage.

The album specs and `abilities-albums.spec.cjs` were parked from 2026-10-13
and restored on 2026-10-27, once the Albums editor shipped to everyone (Pro
album-editor-1to1 ticket 35).

To restore a family, `git mv` its specs back to the parent folder. Its
pre-checks then run again in the full suite. Their PHP and `.cjs` helpers were
never moved.

`abilities-controlled-storage.php` is the MU fixture of the removed
`--controlled-storage` option (a simulated storage provider for the storage
specs). Restoring that option also needs its runner and `wordpress.php`
plumbing from git history (removed after `ffadf780`).
