import { selectedTileActions } from './selectedTileActions';

// The preview barrel pulls in styles Jest cannot parse; serve the row predicates directly.
jest.mock('gallery-shared/preview', () => ({
	...jest.requireActual('gallery-shared/utils/embeddedGalleryItemKinds'),
	...jest.requireActual('gallery-shared/video/videoGalleryModel'),
}));

const actions = () => ({
	openEditMetadata: jest.fn(),
	openEditContentBlock: jest.fn(),
	removeItem: jest.fn(),
});

describe('selectedTileActions', () => {
	it('an image opens the image panel and can be removed', () => {
		const admin = actions();
		const { edit, onRemove } = selectedTileActions(
			{ id: 12, src: 'a.jpg' },
			3,
			'grid',
			admin
		);
		expect(edit.label).toBe('Edit image');
		edit.onClick();
		expect(admin.openEditMetadata).toHaveBeenCalledWith(3);
		onRemove();
		expect(admin.removeItem).toHaveBeenCalledWith(3);
	});

	it('a video gallery row reads "Edit video"', () => {
		const { edit } = selectedTileActions({ id: 7 }, 0, 'video', actions());
		expect(edit.label).toBe('Edit video');
	});

	it('a content block opens its own panel and has no Remove', () => {
		const admin = actions();
		const { edit, onRemove } = selectedTileActions(
			{ itemKind: 'content_block', embeddedId: 'cb-1' },
			5,
			'freeform',
			admin
		);
		expect(edit.label).toBe('Edit content block');
		edit.onClick();
		expect(admin.openEditContentBlock).toHaveBeenCalledWith(5);
		expect(onRemove).toBeNull();
	});

	it('a shortcode opens the item panel and has no Remove', () => {
		const admin = actions();
		const { edit, onRemove } = selectedTileActions(
			{ itemKind: 'shortcode', embeddedId: 'sc-1' },
			1,
			'freeform',
			admin
		);
		expect(edit.label).toBe('Edit shortcode');
		edit.onClick();
		expect(admin.openEditMetadata).toHaveBeenCalledWith(1);
		expect(onRemove).toBeNull();
	});

	it('leaves out an action the preview does not provide', () => {
		const { edit, onRemove } = selectedTileActions(
			{ id: 1 },
			0,
			'grid',
			{}
		);
		expect(edit).toBeNull();
		expect(onRemove).toBeNull();
	});
});
