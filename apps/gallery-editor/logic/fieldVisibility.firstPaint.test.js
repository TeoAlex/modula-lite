/**
 * Seam: first-paint show/hide uses schema defaults when a grouped path is
 * missing or empty (same empty→default rule as toggle display / dirty chrome).
 *
 * @jest-environment jsdom
 */

import { patchModulaSettingsEditorConfig } from '../config/modulaSettingsEditorConfig';
import { SETTINGS_EDITOR_CATEGORIES } from '../constants/editorStructure';
import { getEnrichedFieldByGroupedPath } from '../data/formSchema';
import {
	evaluateWhen,
	isEditorVisibleWhen,
	isFieldVisible,
} from './fieldVisibility';
import { shouldRenderHubSection } from './hubSectionVisibility';

const enableResponsiveVisibleWhen = {
	path: 'responsive.enableResponsive',
	truthy: true,
};

const sparseGrouped = {};

/**
 * @param {Object[]|undefined} sections Hub sections or submenu items.
 * @return {Object|null} Layout phones-and-tablets drill, or null when missing.
 */
function findPhonesAndTabletsDrill(sections) {
	if (!Array.isArray(sections)) {
		return null;
	}
	for (const section of sections) {
		if (
			section?.type === 'drill' &&
			Array.isArray(section.groupedPaths) &&
			section.groupedPaths.includes('responsive.tabletColumns')
		) {
			return section;
		}
		const nested = findPhonesAndTabletsDrill(section?.items);
		if (nested) {
			return nested;
		}
	}
	return null;
}

/**
 * @param {string} groupedPath Dotted grouped path.
 * @return {Object} Enriched schema field for that path.
 */
function fieldAt(groupedPath) {
	const hit = getEnrichedFieldByGroupedPath(groupedPath);
	if (!hit?.field) {
		throw new Error(`Missing schema field ${groupedPath}`);
	}
	return hit.field;
}

describe('first-paint visibility uses schema defaults', () => {
	const phonesAndTabletsDrill = findPhonesAndTabletsDrill(
		SETTINGS_EDITOR_CATEGORIES.find((c) => c.name === 'layout')?.hubSections
	);

	afterEach(() => {
		if (typeof window !== 'undefined') {
			window.modulaSettingsEditor = {};
		}
	});

	it('treats missing enableResponsive as On so the phones-and-tablets hub condition passes', () => {
		expect(
			evaluateWhen(phonesAndTabletsDrill.visibleWhen, sparseGrouped)
		).toBe(true);
		expect(
			evaluateWhen(phonesAndTabletsDrill.visibleWhen, {
				responsive: { enableResponsive: '' },
			})
		).toBe(true);
		expect(
			shouldRenderHubSection(phonesAndTabletsDrill, sparseGrouped)
		).toBe(true);
	});

	it('hides the phones-and-tablets drill when Adapt to screen size is authored Off', () => {
		const authoredOff = { responsive: { enableResponsive: false } };
		expect(
			evaluateWhen(phonesAndTabletsDrill.visibleWhen, authoredOff)
		).toBe(false);
		expect(shouldRenderHubSection(phonesAndTabletsDrill, authoredOff)).toBe(
			false
		);
		expect(
			evaluateWhen(phonesAndTabletsDrill.visibleWhen, {
				responsive: { enableResponsive: 0 },
			})
		).toBe(false);
		expect(
			evaluateWhen(phonesAndTabletsDrill.visibleWhen, {
				responsive: { enableResponsive: '0' },
			})
		).toBe(false);
	});

	it('treats missing general.type as Masonry so column and gutter rules pass', () => {
		expect(isFieldVisible(fieldAt('layout.gridType'), sparseGrouped)).toBe(
			true
		);
		expect(isFieldVisible(fieldAt('layout.gutter'), sparseGrouped)).toBe(
			true
		);
		expect(
			isFieldVisible(fieldAt('layout.gridType'), {
				general: { type: '' },
			})
		).toBe(true);
	});

	it('hides Masonry column and gutter fields when the type is Slider', () => {
		const slider = { general: { type: 'slider' } };
		expect(isFieldVisible(fieldAt('layout.gridType'), slider)).toBe(false);
		expect(isFieldVisible(fieldAt('layout.gutter'), slider)).toBe(false);
	});

	it('keeps Lite, Pro, and extension gates after default resolution', () => {
		expect(
			isFieldVisible(
				{
					groupedPath: 'layout.gutter',
					schema: { editorShowInLite: false },
				},
				sparseGrouped
			)
		).toBe(false);

		patchModulaSettingsEditorConfig({
			isPro: true,
			extensionEntitlements: {
				'modula-speedup': { available: false, enabled: false },
			},
		});
		expect(
			isFieldVisible(
				{
					groupedPath: 'layout.gutter',
					schema: {
						editorRequiresExtensionEnabled: 'modula-speedup',
					},
				},
				sparseGrouped
			)
		).toBe(false);
	});

	it('uses the same effective value for hub, editorVisibleWhen, and form-rules', () => {
		const tabletColumns = fieldAt('responsive.tabletColumns');
		const editorSchema = {
			editorVisibleWhen: enableResponsiveVisibleWhen,
		};

		expect(
			evaluateWhen(phonesAndTabletsDrill.visibleWhen, sparseGrouped)
		).toBe(true);
		expect(isEditorVisibleWhen(editorSchema, sparseGrouped)).toBe(true);
		expect(isFieldVisible(tabletColumns, sparseGrouped)).toBe(true);

		const authoredOff = { responsive: { enableResponsive: false } };
		expect(
			evaluateWhen(phonesAndTabletsDrill.visibleWhen, authoredOff)
		).toBe(false);
		expect(isEditorVisibleWhen(editorSchema, authoredOff)).toBe(false);
		expect(isFieldVisible(tabletColumns, authoredOff)).toBe(false);
	});
});
