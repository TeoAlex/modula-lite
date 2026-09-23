/**
 * Seam: bound gallery Add New / Hide / drop / Replace policy.
 *
 * @jest-environment node
 */

import {
	BOUND_GALLERY_CARET_ROW_IDS,
	boundGalleryAllowsAttachmentIngest,
	boundGalleryAllowsCanvasDrop,
	boundGalleryAllowsReplace,
	boundGalleryPrimaryAddNewAction,
	filterAddNewRowsForBoundGallery,
	getBoundGalleryRemoveCopy,
	isBoundGalleryEditor,
} from './boundGalleryChromePolicy';

const BOUND = {
	bound: true,
	entitled: true,
	targetType: 'media_folder',
	displayName: 'Weddings',
	missing: false,
	openInMediaLibraryUrl:
		'https://example.test/wp-admin/upload.php?wpchill_folder=1',
	hiddenItems: [],
};

describe('bound gallery Add New policy', () => {
	it('treats a bound summary as a bound gallery editor', () => {
		expect(isBoundGalleryEditor(BOUND)).toBe(true);
		expect(isBoundGalleryEditor(null)).toBe(false);
		expect(isBoundGalleryEditor({ bound: false })).toBe(false);
	});

	it('blocks attachment ingest, canvas drop, and Replace when bound', () => {
		expect(boundGalleryAllowsAttachmentIngest(BOUND)).toBe(false);
		expect(boundGalleryAllowsCanvasDrop(BOUND)).toBe(false);
		expect(boundGalleryAllowsReplace(BOUND)).toBe(false);
	});

	it('leaves ingest, drop, and Replace on when unbound', () => {
		expect(boundGalleryAllowsAttachmentIngest(null)).toBe(true);
		expect(boundGalleryAllowsCanvasDrop(null)).toBe(true);
		expect(boundGalleryAllowsReplace(undefined)).toBe(true);
	});

	it('makes primary Add new a content block when bound', () => {
		expect(boundGalleryPrimaryAddNewAction(BOUND)).toBe('content-block');
		expect(boundGalleryPrimaryAddNewAction(null)).toBe('library');
	});

	it('keeps caret rows for content block / video / playlist / Instagram / Content Galleries', () => {
		const rows = [
			{ id: 'upload' },
			{ id: 'zip' },
			{ id: 'library' },
			{ id: 'folder' },
			{ id: 'content-block' },
			{ id: 'content-galleries' },
			{ id: 'video' },
			{ id: 'playlist' },
			{ id: 'instagram' },
		];
		const filtered = filterAddNewRowsForBoundGallery(rows, BOUND);
		expect(filtered.map((r) => r.id).sort()).toEqual(
			[...BOUND_GALLERY_CARET_ROW_IDS].sort()
		);
	});

	it('does not filter Add New rows when unbound', () => {
		const rows = [{ id: 'upload' }, { id: 'library' }];
		expect(filterAddNewRowsForBoundGallery(rows, null)).toEqual(rows);
	});
});

describe('bound gallery Hide copy', () => {
	it('uses Hide from this gallery for bound source tiles', () => {
		const copy = getBoundGalleryRemoveCopy(BOUND, { isSourceImage: true });
		expect(copy.isHide).toBe(true);
		expect(copy.actionLabel).toBe('Hide from this gallery');
		expect(copy.confirmLabel).toBe('Hide');
	});

	it('keeps Remove wording for gallery-local tiles and unbound galleries', () => {
		expect(
			getBoundGalleryRemoveCopy(BOUND, { isSourceImage: false }).isHide
		).toBe(false);
		expect(getBoundGalleryRemoveCopy(null).actionLabel).toBe('Remove');
	});
});
