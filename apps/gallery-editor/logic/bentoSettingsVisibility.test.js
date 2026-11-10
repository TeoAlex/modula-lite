/**
 * Seam: the settings a Bento gallery offers. Bento reuses the column, gutter
 * and corner settings and everything Masonry shares with every type; settings
 * that do nothing on Bento are hidden (ADR 0058, form-rules.json and the
 * editor navigation).
 *
 * @jest-environment jsdom
 */

import { patchModulaSettingsEditorConfig } from '../config/modulaSettingsEditorConfig';
import { SETTINGS_EDITOR_CATEGORIES } from '../constants/editorStructure';
import { getEnrichedFieldByGroupedPath } from '../data/formSchema';
import { isCategoryVisible } from './categoryVisibility';
import { evaluateWhen, isFieldVisible } from './fieldVisibility';

/** A Bento gallery with the toggles that host dependent settings on. */
const BENTO = {
	general: { type: 'bento' },
	responsive: { enableResponsive: true },
	pagination: { enablePagination: true, enableInfiniteScroll: false },
	captions: { contentPlacement: 'below-image' },
	lightbox: { lightbox: 'fancybox' },
	layout: { gridImageSize: 'custom' },
};

/**
 * @param {object[]|undefined} entries Hub sections or their items.
 * @param {string}             path    Grouped path.
 * @return {object|null} The navigation entry placing the setting.
 */
function findFieldEntry(entries, path) {
	if (!Array.isArray(entries)) {
		return null;
	}
	for (const entry of entries) {
		if (entry?.type === 'field' && entry.groupedPath === path) {
			return entry;
		}
		const nested = findFieldEntry(entry?.items, path);
		if (nested) {
			return nested;
		}
	}
	return null;
}

const layoutCategory = SETTINGS_EDITOR_CATEGORIES.find(
	(c) => c.name === 'layout'
);

/**
 * @param {string} path Grouped path.
 * @return {boolean} The schema rules and the field's own navigation rule both show it.
 */
function isShownOnBento(path) {
	const field = getEnrichedFieldByGroupedPath(path).field;
	const entry = findFieldEntry(layoutCategory.hubSections, path);
	const navShows =
		!entry?.visibleWhen || evaluateWhen(entry.visibleWhen, BENTO);
	return navShows && isFieldVisible(field, BENTO);
}

describe('Bento gallery settings', () => {
	beforeAll(() => {
		patchModulaSettingsEditorConfig({ isPro: true });
	});

	afterAll(() => {
		window.modulaSettingsEditor = {};
	});

	it.each([
		'layout.gridType',
		'responsive.enableResponsive',
		'responsive.tabletColumns',
		'responsive.mobileColumns',
		'layout.gutter',
		'layout.tabletGutter',
		'layout.mobileGutter',
		'style.borderRadius',
		'layout.gridImageSize',
		'layout.gridImageDimensions',
		'layout.gridImageCrop',
		'general.width',
		'captions.hideTitle',
		'captions.compactCaptionPopover',
		'pagination.enablePagination',
		'pagination.enableInfiniteScroll',
		'pagination.enableLoadMore',
	])('shows %s', (path) => {
		expect(isShownOnBento(path)).toBe(true);
	});

	it.each([
		'layout.gridRowHeight',
		'layout.gridJustifyLastRow',
		'general.height',
		'general.creativeEngine',
		'general.randomFactor',
		'layout.uniformGridTileAspect',
		'layout.fitGridImageAlign',
		'layout.parallaxOverlayEnabled',
		'polaroid.uniformSize',
		// Captions on Bento always sit inside the image (captionPlacement).
		'captions.contentPlacement',
		'captions.belowImageAlignment',
		// The visitor shuffle skips Bento: its layout follows the saved order.
		'general.shuffle',
	])('hides %s', (path) => {
		expect(isShownOnBento(path)).toBe(false);
	});

	it.each(['filters', 'lightbox', 'motion'])(
		'shows the %s category',
		(name) => {
			const category = SETTINGS_EDITOR_CATEGORIES.find(
				(c) => c.name === name
			);
			expect(isCategoryVisible(category, BENTO)).toBe(true);
		}
	);
});
