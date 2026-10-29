/**
 * Slider Captions: Show image title and Show image caption sit under Show title
 * and caption, show only while it is on, and Caption placement follows them.
 * Other gallery types keep their Captions order and toggles.
 *
 * @jest-environment node
 */

import { SETTINGS_EDITOR_CATEGORIES } from '../constants/editorStructure';
import { isFieldVisible } from './fieldVisibility';
import { shouldRenderHubDrill } from './hubSectionVisibility';

/**
 * @return {Object} The Layout hub's Captions drill.
 */
function captionsDrill() {
	const layout = SETTINGS_EDITOR_CATEGORIES.find((c) => c.name === 'layout');
	const hub = layout.hubSections.find((s) => s.role === 'hub');
	return hub.items.find((i) => i.id === 'captions');
}

/**
 * Captions drill items as grouped paths, nested boxes as `box:<host>`.
 *
 * @return {string[]} Captions entries in navigation order.
 */
function captionsOrder() {
	return captionsDrill().items.map((item) =>
		item.type === 'field' ? item.groupedPath : `box:${item.nestedUnder}`
	);
}

/**
 * @param {string}                  type
 * @param {Record<string, unknown>} overrides
 * @return {(path: string) => boolean} Whether a Captions field row shows.
 */
function visibleFor(type, overrides = {}) {
	const grouped = {
		general: { type },
		slider: { imageInfo: false },
		captions: { hideTitle: false, hideDescription: false },
		...overrides,
	};
	return (path) => isFieldVisible({ groupedPath: path }, grouped);
}

describe('Captions order', () => {
	it('puts the title and caption toggles between Show title and caption and Caption placement', () => {
		const order = captionsOrder();
		const at = (entry) => order.indexOf(entry);
		expect(at('slider.imageInfo')).toBeGreaterThan(-1);
		expect(
			order.slice(
				at('slider.imageInfo'),
				at('slider.imageInfoPosition') + 1
			)
		).toEqual([
			'slider.imageInfo',
			'captions.hideTitle',
			'box:captions.hideTitle',
			'captions.hideDescription',
			'box:captions.hideDescription',
			'slider.imageInfoPosition',
		]);
	});

	it('keeps the order other types see (slider rows aside)', () => {
		const withoutSlider = captionsOrder().filter(
			(entry) => !entry.startsWith('slider.')
		);
		expect(withoutSlider.slice(0, 7)).toEqual([
			'captions.contentPlacement',
			'captions.hideGalleryTitle',
			'box:captions.hideGalleryTitle',
			'captions.hideTitle',
			'box:captions.hideTitle',
			'captions.hideDescription',
			'box:captions.hideDescription',
		]);
	});
});

describe('Slider caption toggle visibility', () => {
	const toggles = ['captions.hideTitle', 'captions.hideDescription'];
	const styles = ['captions.titleColor', 'captions.captionColor'];
	const dependents = [...toggles, ...styles, 'slider.imageInfoPosition'];

	it('hides the toggles and their style rows while Show title and caption is off', () => {
		const visible = visibleFor('slider');
		for (const path of dependents) {
			expect(visible(path)).toBe(false);
		}
		expect(visible('slider.imageInfo')).toBe(true);
	});

	it('shows them once Show title and caption is on', () => {
		const visible = visibleFor('slider', { slider: { imageInfo: true } });
		for (const path of dependents) {
			expect(visible(path)).toBe(true);
		}
	});

	it('keeps the toggles visible for other types whatever the slider setting', () => {
		const visible = visibleFor('grid');
		for (const path of [...toggles, ...styles]) {
			expect(visible(path)).toBe(true);
		}
		expect(visible('slider.imageInfo')).toBe(false);
	});

	it('hides the Title style box on Slider while Show title and caption is off', () => {
		const titleStyle = captionsDrill().items.find(
			(i) => i.id === 'title-style'
		);
		const slider = (imageInfo) => ({
			general: { type: 'slider' },
			slider: { imageInfo },
			captions: { hideTitle: false },
		});
		expect(shouldRenderHubDrill(titleStyle, slider(false))).toBe(false);
		expect(shouldRenderHubDrill(titleStyle, slider(true))).toBe(true);
	});
});
