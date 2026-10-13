/**
 * Seam: the editor offers pagination and filter settings exactly for the gallery
 * types whose visitor runtime renders that chrome (shared runtime type sets).
 *
 * @jest-environment jsdom
 */

import {
	isGalleryTypeWithoutFilters,
	isGalleryTypeWithoutPagination,
} from '../../gallery-shared/constants/galleryLayoutDefaults';
import { patchModulaSettingsEditorConfig } from '../config/modulaSettingsEditorConfig';
import { SETTINGS_EDITOR_CATEGORIES } from '../constants/editorStructure';
import { getEnrichedFieldByGroupedPath } from '../data/formSchema';
import { isCategoryVisible } from './categoryVisibility';
import { evaluateWhen, isFieldVisible } from './fieldVisibility';

/**
 * @param {object[]|undefined}           sections
 * @param {(section: object) => boolean} pred
 * @return {object|null} First matching hub section or submenu item.
 */
function findHubSection(sections, pred) {
	if (!Array.isArray(sections)) {
		return null;
	}
	for (const section of sections) {
		if (pred(section)) {
			return section;
		}
		const nested = findHubSection(section?.items, pred);
		if (nested) {
			return nested;
		}
	}
	return null;
}

const galleryTypes =
	getEnrichedFieldByGroupedPath('general.type')?.field?.schema?.enum ?? [];

const layoutCategory = SETTINGS_EDITOR_CATEGORIES.find(
	(c) => c.name === 'layout'
);
const filtersCategory = SETTINGS_EDITOR_CATEGORIES.find(
	(c) => c.name === 'filters'
);
const paginationToggle = findHubSection(
	layoutCategory?.hubSections,
	(s) =>
		s?.type === 'field' && s?.groupedPath === 'pagination.enablePagination'
);
const paginationDrill = findHubSection(
	layoutCategory?.hubSections,
	(s) => s?.type === 'drill' && s?.summaryKind === 'pagination'
);

/**
 * @param {string} type
 * @return {Record<string, Record<string, unknown>>} Grouped values with pagination on.
 */
function valuesFor(type) {
	return {
		general: { type },
		pagination: { enablePagination: true },
	};
}

describe('Pagination and filter settings follow the runtime type sets', () => {
	// Page-size fields are Pro-only in Lite; Pro isolates the gallery-type rules.
	beforeAll(() => {
		patchModulaSettingsEditorConfig({ isPro: true });
	});

	afterAll(() => {
		window.modulaSettingsEditor = {};
	});

	it('reads every gallery type, including Freeform, from the schema', () => {
		expect(galleryTypes).toEqual(
			expect.arrayContaining(['freeform', 'custom-grid', 'grid'])
		);
		expect(paginationToggle).toBeTruthy();
		expect(paginationDrill).toBeTruthy();
		expect(filtersCategory).toBeTruthy();
	});

	it.each(galleryTypes)('pagination settings for %s', (type) => {
		const values = valuesFor(type);
		const offered = !isGalleryTypeWithoutPagination(type);
		const toggleField = getEnrichedFieldByGroupedPath(
			'pagination.enablePagination'
		).field;
		const pageSizeField = getEnrichedFieldByGroupedPath(
			'pagination.maxImagesCount'
		).field;

		expect(evaluateWhen(paginationToggle.visibleWhen, values)).toBe(
			offered
		);
		expect(evaluateWhen(paginationDrill.visibleWhen, values)).toBe(offered);
		expect(isFieldVisible(toggleField, values)).toBe(offered);
		expect(isFieldVisible(pageSizeField, values)).toBe(offered);
	});

	it.each(galleryTypes)('Filters category for %s', (type) => {
		expect(isCategoryVisible(filtersCategory, valuesFor(type))).toBe(
			!isGalleryTypeWithoutFilters(type)
		);
	});
});
