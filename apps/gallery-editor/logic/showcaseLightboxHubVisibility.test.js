/**
 * Seam: gallery-editor category visibility — Showcase shares the Lightbox hub.
 *
 * @jest-environment node
 */

import { evaluateWhen } from '../logic/fieldVisibility';
import { isCategoryVisible } from '../logic/categoryVisibility';

describe('Showcase lightbox hub visibility', () => {
	const lightboxCategoryVisibleWhen = {
		all: [
			{ path: 'general.type', neq: 'slider' },
			{ path: 'general.type', neq: 'story' },
			{ path: 'general.type', neq: 'video' },
		],
	};

	it('shows Lightbox hub for Showcase without clickBehavior gate', () => {
		const category = {
			name: 'lightbox',
			visibleWhen: lightboxCategoryVisibleWhen,
		};
		expect(
			isCategoryVisible(category, {
				general: { type: 'showcase' },
				showcase: { clickBehavior: 'item-link' },
			})
		).toBe(true);
		expect(
			isCategoryVisible(category, {
				general: { type: 'creative-gallery' },
			})
		).toBe(true);
	});

	it('keeps Lightbox hub hidden for slider / story / video', () => {
		const category = {
			name: 'lightbox',
			visibleWhen: lightboxCategoryVisibleWhen,
		};
		expect(
			isCategoryVisible(category, { general: { type: 'slider' } })
		).toBe(false);
		expect(
			isCategoryVisible(category, { general: { type: 'story' } })
		).toBe(false);
		expect(
			isCategoryVisible(category, { general: { type: 'video' } })
		).toBe(false);
	});

	it('hides retired Showcase clickBehavior via editorVisibleWhen', () => {
		const when = { path: 'general.type', eq: '__never__' };
		expect(
			evaluateWhen(when, { general: { type: 'showcase' } })
		).toBe(false);
		expect(
			evaluateWhen(when, { general: { type: 'creative-gallery' } })
		).toBe(false);
	});
});
