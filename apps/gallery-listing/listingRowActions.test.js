/**
 * Listing row actions menu definitions and eligibility.
 *
 * @jest-environment node
 */

import {
	getListingRowActionLabel,
	getListingRowMenuGroups,
	isListingRowActionEligible,
} from './listingRowActions';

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

describe('listingRowActions', () => {
	it('builds live-row menu groups in mockup order', () => {
		const groups = getListingRowMenuGroups(row());
		expect(groups.map((group) => group.map((action) => action.id))).toEqual(
			[
				[
					'edit',
					'try-new-editor',
					'convert-new-editor',
					'quick-edit',
					'view',
				],
				['copy-shortcode', 'duplicate', 'export'],
				['trash'],
			]
		);
	});

	it('uses type-aware labels for gallery rows', () => {
		expect(getListingRowActionLabel('edit', row())).toBe('Edit gallery');
		expect(getListingRowActionLabel('duplicate', row())).toBe(
			'Duplicate gallery'
		);
		expect(getListingRowActionLabel('export', row())).toBe(
			'Export gallery'
		);
	});

	it('uses type-aware labels for album rows', () => {
		const album = row({ type: 'album' });
		expect(getListingRowActionLabel('edit', album)).toBe('Edit album');
		expect(getListingRowActionLabel('duplicate', album)).toBe(
			'Duplicate album'
		);
		expect(getListingRowActionLabel('export', album)).toBe('Export album');
	});

	it('marks quick edit and export as stubs on live rows', () => {
		const groups = getListingRowMenuGroups(row());
		const flat = groups.flat();
		expect(flat.find((action) => action.id === 'quick-edit')?.isStub).toBe(
			true
		);
		expect(flat.find((action) => action.id === 'export')?.isStub).toBe(
			true
		);
	});

	it('allows view only for published rows with a view URL', () => {
		expect(isListingRowActionEligible('view', row())).toBe(true);
		expect(
			isListingRowActionEligible('view', row({ status: 'draft' }))
		).toBe(false);
		expect(isListingRowActionEligible('view', row({ viewUrl: '' }))).toBe(
			false
		);
	});

	it('builds trash-row menu with restore and delete permanently only', () => {
		const groups = getListingRowMenuGroups(row({ status: 'trash' }));
		expect(groups.map((group) => group.map((action) => action.id))).toEqual(
			[['restore', 'delete-permanently']]
		);
	});

	it('shows try the new editor for classic gallery and album rows', () => {
		expect(isListingRowActionEligible('try-new-editor', row())).toBe(true);
		expect(
			isListingRowActionEligible('try-new-editor', row({ isBeta: true }))
		).toBe(false);
		expect(
			isListingRowActionEligible('try-new-editor', row({ type: 'album' }))
		).toBe(true);
		expect(
			isListingRowActionEligible(
				'try-new-editor',
				row({ type: 'album', isBeta: true })
			)
		).toBe(false);
		expect(
			isListingRowActionEligible(
				'try-new-editor',
				row({ status: 'trash' })
			)
		).toBe(false);
	});

	it('shows convert to new editor for classic gallery and album rows', () => {
		expect(isListingRowActionEligible('convert-new-editor', row())).toBe(
			true
		);
		expect(
			isListingRowActionEligible(
				'convert-new-editor',
				row({ isBeta: true })
			)
		).toBe(false);
		expect(
			isListingRowActionEligible(
				'convert-new-editor',
				row({ type: 'album' })
			)
		).toBe(true);
	});

	it('omits ineligible actions from groups', () => {
		const groups = getListingRowMenuGroups(
			row({ status: 'draft', viewUrl: 'https://example.com/?p=10' })
		);
		expect(groups.flat().map((action) => action.id)).not.toContain('view');
		expect(groups.flat().map((action) => action.id)).toContain('edit');
	});

	it('marks trash and delete permanently as destructive', () => {
		const live = getListingRowMenuGroups(row()).flat();
		const trashed = getListingRowMenuGroups(
			row({ status: 'trash' })
		).flat();
		expect(
			live.find((action) => action.id === 'trash')?.isDestructive
		).toBe(true);
		expect(
			trashed.find((action) => action.id === 'delete-permanently')
				?.isDestructive
		).toBe(true);
	});
});
