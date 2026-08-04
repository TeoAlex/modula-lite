/**
 * Normalize grouped settings before save / preview (client-side parity with PHP adapter).
 *
 * @package
 */

import {
	DEFAULT_GALLERY_TYPE,
	DEFAULT_MASONRY_GRID_TYPE,
} from 'gallery-shared/constants/galleryLayoutDefaults';
import { normalizeUniformGridColumnSetting } from 'gallery-shared/utils/uniformGridColumns';
import { normalizeFitGridImageAlign } from 'gallery-shared/utils/fitGridImageAlign';
import { clampMasonryGalleryWidth } from 'gallery-shared/utils/clampMasonryGalleryWidth';
import { normalizeCaptionsBelowImageDefaults } from './captionsBelowImageDefaults';

/**
 * Migrate uniform-grid + contain (legacy) → fit-grid before other normalization.
 *
 * @param {Record<string, Record<string, unknown>>} grouped
 */
function migrateUniformContainToFitGrid(grouped) {
	if (grouped?.general?.type !== 'uniform-grid') {
		return;
	}
	const fit = grouped?.layout?.uniformGridImageFit;
	if (typeof fit === 'string' && fit.trim().toLowerCase() === 'contain') {
		grouped.general.type = 'fit-grid';
		const legacyAlign = grouped?.layout?.uniformGridImageAlign;
		grouped.layout.fitGridImageAlign = legacyAlign ?? 'center';
		delete grouped.layout.uniformGridImageFit;
		delete grouped.layout.uniformGridImageAlign;
	}
}

/**
 * @param {Record<string, Record<string, unknown>>|null|undefined} grouped
 */
export function normalizeGroupedDefaults(grouped) {
	if (!grouped || typeof grouped !== 'object') {
		return;
	}
	migrateUniformContainToFitGrid(grouped);
	if (
		grouped.general?.type === DEFAULT_GALLERY_TYPE &&
		(grouped.layout?.gridType === undefined ||
			grouped.layout?.gridType === null ||
			grouped.layout?.gridType === '')
	) {
		if (!grouped.layout || typeof grouped.layout !== 'object') {
			grouped.layout = {};
		}
		grouped.layout.gridType = DEFAULT_MASONRY_GRID_TYPE;
	}
	if (grouped.general?.type === 'uniform-grid') {
		if (!grouped.layout || typeof grouped.layout !== 'object') {
			grouped.layout = {};
		}
		grouped.layout.gridType = normalizeUniformGridColumnSetting(
			grouped.layout.gridType
		);
		delete grouped.layout.uniformGridImageFit;
		delete grouped.layout.uniformGridImageAlign;
	}
	if (grouped.general?.type === 'fit-grid') {
		if (!grouped.layout || typeof grouped.layout !== 'object') {
			grouped.layout = {};
		}
		grouped.layout.gridType = normalizeUniformGridColumnSetting(
			grouped.layout.gridType
		);
		grouped.layout.fitGridImageAlign = normalizeFitGridImageAlign(
			grouped.layout.fitGridImageAlign
		);
		delete grouped.layout.uniformGridImageFit;
		delete grouped.layout.uniformGridImageAlign;
	}

	if (!grouped.general || typeof grouped.general !== 'object') {
		grouped.general = {};
	}
	if (Object.prototype.hasOwnProperty.call(grouped.general, 'width')) {
		grouped.general.width = clampMasonryGalleryWidth(
			grouped.general.width,
			grouped.general.type
		);
	}

	if (!grouped.captions || typeof grouped.captions !== 'object') {
		grouped.captions = {};
	}
	if (
		grouped.captions.contentPlacement === undefined ||
		grouped.captions.contentPlacement === null ||
		grouped.captions.contentPlacement === ''
	) {
		grouped.captions.contentPlacement = 'inside-image';
	}
	if (
		grouped.captions.compactCaptionPopover === undefined ||
		grouped.captions.compactCaptionPopover === null ||
		grouped.captions.compactCaptionPopover === ''
	) {
		grouped.captions.compactCaptionPopover = true;
	}
	{
		const rawMin = parseInt(grouped.captions.compactCaptionMinSize, 10);
		if (!Number.isFinite(rawMin)) {
			grouped.captions.compactCaptionMinSize = 240;
		} else {
			grouped.captions.compactCaptionMinSize = Math.min(
				480,
				Math.max(80, rawMin)
			);
		}
	}
	normalizeCaptionsBelowImageDefaults(grouped.captions);
}
