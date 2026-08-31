/**
 * Row action eligibility for the gallery listing.
 *
 * @jest-environment node
 */

import { getListingActions } from './getListingActions';

function row(overrides = {}) {
	return {
		id: 10,
		type: 'gallery',
		status: 'publish',
		editUrl: '/wp-admin/post.php?post=10&action=edit',
		viewUrl: 'https://example.com/?p=10',
		shortcode: '[modula id="10"]',
		canEdit: true,
		canDelete: true,
		...overrides,
	};
}

describe('getListingActions eligibility', () => {
	const actions = getListingActions({
		duplicateListingRow: async () => ({ id: 11, editUrl: '/edit/11' }),
		trashListingRows: async () => {},
		restoreListingRows: async () => {},
		deleteListingRows: async () => {},
	});
	const byId = Object.fromEntries(actions.map((a) => [a.id, a]));

	it('exposes edit, view, copy, duplicate, trash, restore, and delete-permanently', () => {
		expect(Object.keys(byId).sort()).toEqual([
			'copy-shortcode',
			'delete-permanently',
			'duplicate',
			'edit',
			'restore',
			'trash',
			'view',
		]);
	});

	it('allows edit when editUrl is set and not trash', () => {
		expect(byId.edit.isEligible(row())).toBe(true);
		expect(byId.edit.isEligible(row({ status: 'trash' }))).toBe(false);
		expect(byId.edit.isEligible(row({ editUrl: '' }))).toBe(false);
	});

	it('allows view only for published rows with a view URL', () => {
		expect(byId.view.isEligible(row())).toBe(true);
		expect(byId.view.isEligible(row({ status: 'draft' }))).toBe(false);
		expect(byId.view.isEligible(row({ viewUrl: '' }))).toBe(false);
	});

	it('allows duplicate for editable galleries and albums outside trash', () => {
		expect(byId.duplicate.isEligible(row())).toBe(true);
		expect(byId.duplicate.isEligible(row({ type: 'album' }))).toBe(true);
		expect(byId.duplicate.isEligible(row({ status: 'trash' }))).toBe(false);
		expect(byId.duplicate.isEligible(row({ editUrl: '' }))).toBe(false);
	});

	it('allows copy-shortcode when the row has a shortcode', () => {
		expect(byId['copy-shortcode'].isEligible(row())).toBe(true);
		expect(byId['copy-shortcode'].isEligible(row({ shortcode: '' }))).toBe(
			false
		);
	});

	it('uses Move to trash, Restore, and Delete permanently labels', () => {
		expect(byId.edit.label).toBe('Edit');
		expect(byId.view.label).toBe('View on site');
		expect(byId['copy-shortcode'].label).toBe('Copy shortcode');
		expect(byId.duplicate.label).toBe('Duplicate');
		expect(byId.trash.label).toBe('Move to trash');
		expect(byId.restore.label).toBe('Restore');
		expect(byId['delete-permanently'].label).toBe('Delete permanently');
	});

	it('allows move to trash for deletable non-trash rows and supports bulk', () => {
		expect(byId.trash.supportsBulk).toBe(true);
		expect(byId.trash.isEligible(row())).toBe(true);
		expect(byId.trash.isEligible(row({ status: 'trash' }))).toBe(false);
		expect(byId.trash.isEligible(row({ canDelete: false }))).toBe(false);
	});

	it('allows restore for editable trash rows and supports bulk', () => {
		expect(byId.restore.supportsBulk).toBe(true);
		expect(byId.restore.isEligible(row({ status: 'trash' }))).toBe(true);
		expect(byId.restore.isEligible(row())).toBe(false);
		expect(
			byId.restore.isEligible(row({ status: 'trash', canEdit: false }))
		).toBe(false);
	});

	it('allows delete permanently for deletable trash rows and supports bulk', () => {
		expect(byId['delete-permanently'].supportsBulk).toBe(true);
		expect(
			byId['delete-permanently'].isEligible(row({ status: 'trash' }))
		).toBe(true);
		expect(byId['delete-permanently'].isEligible(row())).toBe(false);
		expect(
			byId['delete-permanently'].isEligible(
				row({ status: 'trash', canDelete: false })
			)
		).toBe(false);
	});
});
