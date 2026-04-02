/**
 * Shared gallery UI: layouts, Redux store, bootstrap helpers.
 * Import from `gallery-shared` or `gallery-shared/...` (webpack alias in react-apps + frontend-gallery).
 *
 * @package
 */
export { default as Gallery } from './components/Gallery';
export { createGalleryStore } from './store';
export { loadGalleryData, createDefaultData } from './utils/data-loader';
export { buildPreloadedState } from './utils/preloadState';
export { settingsToConfig } from './utils/settingsToConfig';
export { getLayoutComponent } from './layouts';
export { fetchGalleryBootstrap } from './utils/fetchGalleryBootstrap';
export {
	getBootstrapMode,
	parseGalleryPostId,
} from './utils/galleryBootstrapContext';
export { GalleryPreviewAdminActionsContext } from './context/GalleryPreviewAdminActionsContext';
