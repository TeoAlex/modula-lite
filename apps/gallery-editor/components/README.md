# Settings editor components

Domain folders (prefer these over dumping new files at `components/` root):

| Folder                                                | Role                                                             |
| ----------------------------------------------------- | ---------------------------------------------------------------- |
| `shell/`                                              | App/takeover shells, top bar, router, autosave, error boundaries |
| `preview/`                                            | Live preview, chrome, add-new / viewport / upload controls       |
| `schema/`                                             | Schema field rows, group cards, command palette                  |
| `sidebar/`                                            | Category rail, nav, `settings-panel/*`, metabox hub panels       |
| `gallery-item-edit-panel/`                            | Image / content-block / focus settings-column panels             |
| `modals/`                                             | Shared editor confirm/edit modals (focus point, type change, …)  |
| `upsell/`                                             | Upsell / help blurbs                                             |
| `field/`                                              | Field control kinds + shared field UI                            |
| `import-dialog/`                                      | Extension/Pro import host shell                                  |
| `defaults/`, `bulk-edit/`, `hover-effect-builder/`, … | Feature modules                                                  |

Quarantined unused code after refactors: [`../legacy/`](../legacy/README.md) (not imported; review then delete).
