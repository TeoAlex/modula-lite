/**
 * Seam: the Creative gallery's Tile engine select and the rules that hang off
 * it, on the real generated schema and form rules: Height and Randomness show
 * on Classic tiles only, Infinite scroll on Mosaic only, and a gallery saved
 * before the key (missing path → schema default packery) keeps today's rows.
 *
 * @jest-environment jsdom
 */

import { getEnrichedFieldByGroupedPath } from '../data/formSchema';
import { isFieldVisible } from './fieldVisibility';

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

const creative = (engine) => ({
	general:
		engine === undefined
			? { type: 'creative-gallery' }
			: { type: 'creative-gallery', creativeEngine: engine },
	pagination: { enablePagination: '1' },
});

describe('Creative gallery tile engine rules', () => {
	// Infinite scroll is a Pro field (`editorShowInLite: false`); the engine rule is read past that gate.
	beforeAll(() => {
		window.modulaSettingsEditor = { isPro: true };
	});
	afterAll(() => {
		window.modulaSettingsEditor = {};
	});

	it('shows the Tile engine select for Creative galleries only', () => {
		expect(
			isFieldVisible(fieldAt('general.creativeEngine'), creative())
		).toBe(true);
		expect(
			isFieldVisible(fieldAt('general.creativeEngine'), {
				general: { type: 'grid' },
			})
		).toBe(false);
		expect(
			isFieldVisible(fieldAt('general.creativeEngine'), {
				general: { type: 'polaroid' },
			})
		).toBe(false);
	});

	it('keeps Height and Randomness, and hides Infinite scroll, on Classic tiles and for a gallery saved before the key', () => {
		for (const grouped of [creative(), creative('packery')]) {
			expect(isFieldVisible(fieldAt('general.height'), grouped)).toBe(
				true
			);
			expect(
				isFieldVisible(fieldAt('general.randomFactor'), grouped)
			).toBe(true);
			expect(
				isFieldVisible(
					fieldAt('pagination.enableInfiniteScroll'),
					grouped
				)
			).toBe(false);
		}
	});

	it('hides Height and Randomness, and offers Infinite scroll, on Mosaic', () => {
		const grouped = creative('mosaic');
		expect(isFieldVisible(fieldAt('general.height'), grouped)).toBe(false);
		expect(isFieldVisible(fieldAt('general.randomFactor'), grouped)).toBe(
			false
		);
		expect(
			isFieldVisible(fieldAt('pagination.enableInfiniteScroll'), grouped)
		).toBe(true);
	});

	it('leaves the polaroid Height rule alone', () => {
		const polaroid = {
			general: { type: 'polaroid', creativeEngine: 'mosaic' },
			polaroid: { uniformSize: false },
		};
		expect(isFieldVisible(fieldAt('general.height'), polaroid)).toBe(true);
	});
});
