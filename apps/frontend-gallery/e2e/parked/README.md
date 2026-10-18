# Parked specs

These specs cover features that the current release does not ship. They are
kept as a backup. They do not run:

- `playwright.config.cjs` ignores `**/parked/**`;
- `run.cjs` runs a family's pre-checks only while its spec file is in the
  parent folder (`prechecksFor()`);
- `--spec` accepts only files in the parent folder.

| Specs                                                                                           | Feature                      | Why parked                                                                            |
| ----------------------------------------------------------------------------------------------- | ---------------------------- | ------------------------------------------------------------------------------------- |
| `album-*.spec.cjs`, `abilities-albums.spec.cjs`                                                 | New albums editor (takeover) | Only internal testers can use it, behind the `modula_album_takeover_ui` filter.       |
| `abilities-storage.spec.cjs`, `abilities-cloud-jobs.spec.cjs`, `abilities-cloud-image.spec.cjs` | Folders storage/offload      | Needs `wpchill-folders`, which the wordpress.org package excludes (`.distignore`).    |
| `abilities-media.spec.cjs`                                                                      | Folders media organizer      | Same. Its shared-text test also ships; `abilities-ai-retirement` keeps a similar one. |

Known open issues while parked are in
`.scratch/e2e-full-suite-regressions/issues/`: 07 (fixed), 09, and 10 for
storage. In the 2026-10-13 run, `album-autosave-recovery` and
`album-migrate-existing` failed in Pro.

`album-editor-shell-parity.spec.cjs` is the Albums editor half of
`editor-shell-parity.spec.cjs`, split off on 2026-10-18. The gallery half still
runs. Its album shell and member picker tests failed in the 2026-10-18 Pro run.
It needs the takeover filter on the site; no suite fixture turns it on (the dev
site has a `modula-album-takeover-qa.php` mu-plugin for that). When restoring
it, share `openEditor`, `expectStatusMenuKeyboard` and `writeCapture` with the
gallery half instead of keeping both copies.

To restore a family, `git mv` its specs back to the parent folder. Its
pre-checks then run again in the full suite. Their PHP and `.cjs` helpers were
never moved.

`abilities-controlled-storage.php` is the MU fixture of the removed
`--controlled-storage` option (a simulated storage provider for the storage
specs). Restoring that option also needs its runner and `wordpress.php`
plumbing from git history (removed after `ffadf780`).
