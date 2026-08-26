# Layout registry splits lazy and eager for bundle size

The layout registry lives in `gallery-shared/layouts/` with one shared key list. Lazy loaders (visitor gallery) and sync eager components (settings-editor preview) are separate modules so importing `getLayoutLoader` does not pull every layout component into the frontend-gallery bundle.

Unknown gallery types still fall back to BaseLayout; v1 does not add a strict-unknown mode.
