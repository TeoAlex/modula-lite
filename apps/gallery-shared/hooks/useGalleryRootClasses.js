/**
 * Apply loading-effect root classes on the PHP gallery container.
 *
 * - inView ON: `modula-loaded-scale` is added by useGalleryInView when the gallery
 *   scrolls into the viewport (defer animation until then).
 * - inView OFF: `modula-loaded-effects` is added immediately so each tile animates
 *   as soon as its image finishes loading.
 *
 * @package
 */

import { useEffect } from '@wordpress/element';
import { isGalleryTypeWithoutLoadingEffects } from '../constants/galleryLayoutDefaults';

/**
 * @param {import('react').RefObject<HTMLElement|null>} hostRef
 * @param {Object} config
 */
export function useGalleryRootClasses(hostRef, config) {
	useEffect(() => {
		const host = hostRef.current;
		if (!host) {
			return undefined;
		}
		const root =
			host.closest('.modula.modula-gallery') ||
			host.closest('.modula-gallery-modern');
		if (!root) {
			return undefined;
		}

		if (isGalleryTypeWithoutLoadingEffects(config?.type)) {
			return undefined;
		}

		const loadedScale = Number(config?.loadedScale ?? 100);
		const loadedRotate = Number(config?.loadedRotate) || 0;
		const loadedHSlide = Number(config?.loadedHSlide) || 0;
		const loadedVSlide = Number(config?.loadedVSlide) || 0;
		const hasLoadedFx =
			loadedScale !== 100 ||
			loadedRotate !== 0 ||
			loadedHSlide !== 0 ||
			loadedVSlide !== 0;

		if (config?.inView || !hasLoadedFx) {
			return undefined;
		}

		root.classList.add('modula-loaded-effects');
		return () => {
			root.classList.remove('modula-loaded-effects');
		};
	}, [
		hostRef,
		config?.type,
		config?.inView,
		config?.loadedScale,
		config?.loadedRotate,
		config?.loadedHSlide,
		config?.loadedVSlide,
	]);
}
