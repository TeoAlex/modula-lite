import { resolveUniformGridTileAspect } from 'gallery-shared/utils/uniformGridTileAspect';

/**
 * CSS `aspect-ratio` value for the Hover builder preview card, aligned with focal crop hints
 * ({@link getFocusModalCropHints}): uniform grid tile, story portrait, else a sensible default.
 *
 * @param {Record<string, unknown>|null|undefined} groupedSettings
 * @return {string}
 */
export function getHoverBuilderPreviewAspectCss(groupedSettings) {
	if (!groupedSettings || typeof groupedSettings !== 'object') {
		return '4 / 3';
	}
	const type =
		groupedSettings.general &&
		typeof groupedSettings.general === 'object' &&
		typeof groupedSettings.general.type === 'string'
			? groupedSettings.general.type
			: '';

	if (type === 'uniform-grid' || type === 'fit-grid') {
		const layout =
			groupedSettings.layout && typeof groupedSettings.layout === 'object'
				? groupedSettings.layout
				: {};
		return resolveUniformGridTileAspect(
			layout.uniformGridTileAspect,
			layout.uniformGridTileAspectCustom
		).css;
	}

	if (type === 'story') {
		return '9 / 16';
	}

	return '4 / 3';
}
