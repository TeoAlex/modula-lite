/**
 * Per-image hover effect and CSS class: sanitizing and how the keys travel
 * through Bulk edit, the preview merge and the image panel form.
 *
 * @jest-environment node
 */

jest.mock('gallery-shared/preview', () => ({
	asGalleryItemList: (items) => (Array.isArray(items) ? items.slice() : []),
	commitPreviewCatalog: jest.fn(),
	isEmbeddedGalleryItemRow: () => false,
	isTemplateOwnedEmbeddedId: () => false,
	storeIndexToCoreIndex: (_items, index) => index,
	applyVideoPosterFieldsToPreviewItem: (item) => item,
	resolveVideoPosterDisplayUrl: () => '',
}));

import {
	ITEM_CSS_CLASS_KEY,
	ITEM_HOVER_PRESET_KEY,
	parseItemCssClasses,
	sanitizeItemCssClass,
} from './galleryItemFields';
import { mergeModulaRowIntoPreviewItem } from './previewItemsCommit';
import { normalizeDraftFields } from '../components/bulk-edit/bulkEditSave';
import { defaultImageMetadataValuesFromItem } from '../form/useImageMetadataForm';

describe('item CSS class', () => {
	it('keeps valid class tokens separated by spaces or commas', () => {
		expect(sanitizeItemCssClass('hero-image, featured  wide_shot')).toBe(
			'hero-image featured wide_shot'
		);
	});

	it('drops invalid tokens and duplicates', () => {
		expect(
			parseItemCssClasses('9lives -2x ok "><script> ok -fine _x')
		).toEqual(['ok', '-fine', '_x']);
	});

	it('treats missing and non-string values as no classes', () => {
		expect(sanitizeItemCssClass(undefined)).toBe('');
		expect(sanitizeItemCssClass(null)).toBe('');
		expect(sanitizeItemCssClass(['a'])).toBe('');
		expect(sanitizeItemCssClass('')).toBe('');
	});
});

describe('item fields serialization', () => {
	it('names the stored keys', () => {
		expect(ITEM_HOVER_PRESET_KEY).toBe('hover_preset');
		expect(ITEM_CSS_CLASS_KEY).toBe('css_class');
	});

	it('Bulk edit saves the CSS class as valid tokens and the hover as chosen', () => {
		expect(
			normalizeDraftFields({
				[ITEM_CSS_CLASS_KEY]: 'hero-image,  9bad featured',
				[ITEM_HOVER_PRESET_KEY]: 'balanced-reveal',
			})
		).toEqual({
			[ITEM_CSS_CLASS_KEY]: 'hero-image featured',
			[ITEM_HOVER_PRESET_KEY]: 'balanced-reveal',
		});
	});

	it('the preview item takes both keys from the saved row', () => {
		const prev = { id: 7, title: 'A', [ITEM_HOVER_PRESET_KEY]: 'none' };
		const merged = mergeModulaRowIntoPreviewItem(prev, {
			id: 7,
			title: 'A',
			[ITEM_HOVER_PRESET_KEY]: '',
			[ITEM_CSS_CLASS_KEY]: 'featured',
		});
		expect(merged[ITEM_HOVER_PRESET_KEY]).toBe('');
		expect(merged[ITEM_CSS_CLASS_KEY]).toBe('featured');
	});

	it('the preview item keeps its values when the row lacks the keys', () => {
		const prev = {
			id: 7,
			title: 'A',
			[ITEM_HOVER_PRESET_KEY]: 'none',
			[ITEM_CSS_CLASS_KEY]: 'featured',
		};
		const merged = mergeModulaRowIntoPreviewItem(prev, {
			id: 7,
			title: 'A',
		});
		expect(merged[ITEM_HOVER_PRESET_KEY]).toBe('none');
		expect(merged[ITEM_CSS_CLASS_KEY]).toBe('featured');
	});

	it('the image panel form starts from the item, or empty', () => {
		expect(
			defaultImageMetadataValuesFromItem({
				id: 7,
				[ITEM_HOVER_PRESET_KEY]: 'none',
				[ITEM_CSS_CLASS_KEY]: 'featured',
			})
		).toMatchObject({
			[ITEM_HOVER_PRESET_KEY]: 'none',
			[ITEM_CSS_CLASS_KEY]: 'featured',
		});
		expect(defaultImageMetadataValuesFromItem({ id: 7 })).toMatchObject({
			[ITEM_HOVER_PRESET_KEY]: '',
			[ITEM_CSS_CLASS_KEY]: '',
		});
	});
});
