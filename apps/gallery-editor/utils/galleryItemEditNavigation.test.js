import { getGalleryItemEditPager } from './galleryItemEditNavigation';

// The preview barrel pulls in JSX; the row-kind rules are plain functions.
jest.mock('gallery-shared/preview', () =>
	jest.requireActual('../../gallery-shared/utils/embeddedGalleryItemKinds')
);

const image = (id) => ({ id });
const contentBlock = (id) => ({ itemKind: 'content_block', embeddedId: id });
// A shortcode row has its own panel and is not part of the pager.
const shortcode = (id) => ({ itemKind: 'shortcode', embeddedId: id });

describe('getGalleryItemEditPager', () => {
	it('counts images and content blocks in gallery order', () => {
		const items = [image(1), shortcode('s'), contentBlock('c'), image(2)];

		expect(getGalleryItemEditPager(items, 2)).toEqual({
			position: 2,
			total: 3,
			previousIndex: 0,
			nextIndex: 3,
			onlyImages: false,
		});
	});

	it('tells when every counted item is an image', () => {
		const items = [image(1), shortcode('s'), image(2)];

		expect(getGalleryItemEditPager(items, 0).onlyImages).toBe(true);
	});

	it('wraps from the last item to the first and back', () => {
		const items = [image(1), image(2), image(3)];

		expect(getGalleryItemEditPager(items, 2).nextIndex).toBe(0);
		expect(getGalleryItemEditPager(items, 0).previousIndex).toBe(2);
	});

	it('offers no neighbours when the item is alone', () => {
		expect(getGalleryItemEditPager([image(1), shortcode('s')], 0)).toEqual({
			position: 1,
			total: 1,
			previousIndex: null,
			nextIndex: null,
			onlyImages: true,
		});
	});

	it('returns null when the index is not an editable item', () => {
		const items = [image(1), shortcode('s')];

		expect(getGalleryItemEditPager(items, 1)).toBeNull();
		expect(getGalleryItemEditPager(items, 5)).toBeNull();
		expect(getGalleryItemEditPager(null, 0)).toBeNull();
	});
});
