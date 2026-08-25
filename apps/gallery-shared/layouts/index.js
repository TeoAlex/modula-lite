/**
 * Modula Gallery - Layout component loaders (config.type → dynamic import)
 *
 * @package
 */

const LAYOUT_LOADERS = {
	'creative-gallery': () => import('./CreativeGalleryLayout'),
	'justified-grid': () => import('./JustifiedGridLayout'),
	'custom-grid': () => import('./CustomGridLayout'),
	grid: () => import('./MasonryLayout'),
	slider: () => import('./SliderLayout'),
	story: () => import('./StoryLayout'),
	'uniform-grid': () => import('./UniformGridLayout'),
	'fit-grid': () => import('./FitGridLayout'),
	video: () => import('./VideoLayout'),
	bnb: () => import('./BnbLayout'),
	'parallax-masonry': () => import('./ParallaxMasonryLayout'),
	polaroid: () => import('./PolaroidGalleryLayout'),
	showcase: () => import('./ShowcaseLayout'),
	template: () => import('./template/TemplateLayout'),
};

/**
 * @param {string} type Gallery layout type from config.
 * @returns {() => Promise<{ default: import('react').ComponentType<Record<string, never>> }>}
 */
export function getLayoutLoader(type) {
	return LAYOUT_LOADERS[type] ?? (() => import('./BaseLayout'));
}

export default getLayoutLoader;
