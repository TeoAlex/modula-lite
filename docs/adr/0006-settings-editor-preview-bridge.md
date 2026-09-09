# Settings-editor preview bridge shares the visitor gallery runtime

The settings-editor live preview mounts the same `Gallery` stack as the visitor shortcode (`gallery-shared` Redux, layouts, `settingsToConfig`). It is not a second gallery implementation.

Preview differences are isolated behind **display context** (`metadata.displayContext === 'settings-editor-preview'`), eager layout loading (see ADR 0002), bootstrap/commit helpers in the gallery-editor app, and admin-only chrome (`GalleryPreview*` contexts, item toolbar). Visitor chrome (filter bar, pagination controls, tile lightbox bind, Image Guardian, inView) stays off in preview.

The Redux **preview catalog** holds gallery items only. Preview pagination boundaries are **not** fake rows in the store. Layouts call `previewCatalogPages` / `usePreviewCatalogChunks` and paint `EditorPreviewPageBreakDivider` between page groups when preview pagination is enabled. On the visitor site those layouts receive a single page group, so dividers never render.

Item commits from the editor (`previewItemsCommit`, `applyCoreItemsToPreviewStore`) always sync a core item list; layouts own render-time paging. The retired `editorPreviewPageBreaks` fake-row path is not used.

v1 does not add a single `previewAdapter.js` module. The bridge is the documented file set in `apps/gallery-editor/docs/contributors/20-gallery-shared-preview-bridge.md`. Category lightbox preview in the sidebar stays separate (Fancybox panel, ADR 0003 session facade). The albums editor canvas is not this bridge (ADR 0017).
