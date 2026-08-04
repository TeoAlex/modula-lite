# Settings editor components

Domain folders (prefer these over dumping new files at `components/` root):

| Folder                                                | Role                                                             |
| ----------------------------------------------------- | ---------------------------------------------------------------- |
| `shell/`                                              | App/takeover shells, top bar, router, autosave, error boundaries |
| `preview/`                                            | Live preview, chrome, add-new / viewport / upload controls       |
| `schema/`                                             | Schema field rows, group cards, command palette                  |
| `sidebar/`                                            | Category hubs, nav, panel content                                |
| `modals/`                                             | Shared editor confirm/edit modals (focus point, type change, …)  |
| `upsell/`                                             | Upsell / help blurbs                                             |
| `field/`                                              | Field control kinds + shared field UI                            |
| `import-dialog/`                                      | Extension/Pro import host shell                                  |
| `defaults/`, `bulk-edit/`, `hover-effect-builder/`, … | Feature modules                                                  |

`FormFieldAuxiliaryPanel.jsx` at the root is a thin re-export of `form-field-auxiliary/` (legacy import path).
