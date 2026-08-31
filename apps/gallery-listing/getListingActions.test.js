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
		...overrides,
	};
}

describe('getListingActions eligibility', () => {
	const actions = getListingActions({
		duplicateListingRow: async () => ({ id: 11, editUrl: '/edit/11' }),
	});
	const byId = Object.fromEntries(actions.map((a) => [a.id, a]));

	it('exposes edit, view, copy-shortcode, and duplicate only', () => {
		expect(Object.keys(byId).sort()).toEqual([
			'copy-shortcode',
			'duplicate',
			'edit',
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

	it('allows duplicate for editable galleries outside trash', () => {
		expect(byId.duplicate.isEligible(row())).toBe(true);
		expect(byId.duplicate.isEligible(row({ type: 'album' }))).toBe(false);
		expect(byId.duplicate.isEligible(row({ status: 'trash' }))).toBe(false);
	});

	it('allows copy-shortcode when the row has a shortcode', () => {
		expect(byId['copy-shortcode'].isEligible(row())).toBe(true);
		expect(byId['copy-shortcode'].isEligible(row({ shortcode: '' }))).toBe(
			false
		);
	});

	it('uses ticket labels for Edit and Duplicate', () => {
		expect(byId.edit.label).toBe('Edit');
		expect(byId.view.label).toBe('View on site');
		expect(byId['copy-shortcode'].label).toBe('Copy shortcode');
		expect(byId.duplicate.label).toBe('Duplicate');
	});
});

