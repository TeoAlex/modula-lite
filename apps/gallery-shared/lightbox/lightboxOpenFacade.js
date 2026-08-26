/**
 * Lightbox open facade — modern (beta) Fancybox public surface.
 *
 * Bind on a gallery host, open at an index or root, close, and ask whether
 * that gallery has an active lightbox. Lazy load, prepare, zoom, protection,
 * and compact toolbar stay implementation behind this surface.
 *
 * Preview live-patch is a secondary export for the editor adapter (not part
 * of the bind API). Legacy jQuery Fancybox is a separate stack.
 *
 * @package
 */

export {
	bindModulaGalleryLightbox,
	openModulaGalleryLightboxAtRoot,
} from './modulaGalleryLightbox';

export { useModulaGalleryLightbox } from './useModulaGalleryLightbox';

export {
	openModulaLightbox,
	closeModulaLightbox,
	isModulaLightboxActiveForGalleryElement,
	getModulaLightboxPreviewInstance,
	applyModulaLightboxPreviewPatch,
} from './openModulaLightbox';

export { resolveModulaLightboxFancyboxOpts } from '../utils/lightboxSettingsToFancyboxOpts';
