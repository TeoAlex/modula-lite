/**
 * Listing destructive confirm copy.
 *
 * @jest-environment node
 */

import {
	getListingDestructiveConfirmButtonLabel,
	getListingDestructiveConfirmMessage,
	getListingDestructiveConfirmTitle,
	isListingDestructiveConfirmAction,
} from './listingDestructiveConfirm';

function row(overrides = {}) {
	return {
		id: 10,
		type: 'gallery',
		status: 'publish',
		title: 'Hello world',
		canDelete: true,
		...overrides,
	};
}

describe('listingDestructiveConfirm', () => {
	it('recognizes trash, delete-permanently, and restore-classic-editor', () => {
		expect(isListingDestructiveConfirmAction('trash')).toBe(true);
		expect(isListingDestructiveConfirmAction('delete-permanently')).toBe(
			true
		);
		expect(
			isListingDestructiveConfirmAction('restore-classic-editor')
		).toBe(true);
		expect(isListingDestructiveConfirmAction('restore')).toBe(false);
	});

	it('warns that Restore classic editor discards Beta settings', () => {
		expect(
			getListingDestructiveConfirmMessage('restore-classic-editor', row())
		).toBe(
			'Restore classic editor settings from the Convert backup? Beta editor settings for this gallery will be discarded. The shortcode stays the same.'
		);
	});

	it('asks a short type-aware trash question', () => {
		expect(getListingDestructiveConfirmMessage('trash', row())).toBe(
			'Move this gallery to the trash?'
		);
		expect(
			getListingDestructiveConfirmMessage('trash', row({ type: 'album' }))
		).toBe('Move this album to the trash?');
	});

	it('names the row and warns for permanent delete', () => {
		expect(
			getListingDestructiveConfirmMessage(
				'delete-permanently',
				row({ title: 'Copy of Hello world' })
			)
		).toBe(
			'Delete “Copy of Hello world” permanently? This cannot be undone.'
		);
		expect(
			getListingDestructiveConfirmMessage(
				'delete-permanently',
				row({ type: 'album', title: 'Summer' })
			)
		).toBe('Delete “Summer” permanently? This cannot be undone.');
	});

	it('decodes HTML entities in permanent-delete titles', () => {
		expect(
			getListingDestructiveConfirmMessage(
				'delete-permanently',
				row({ title: 'A &amp; B' })
			)
		).toBe('Delete “A & B” permanently? This cannot be undone.');
	});

	it('reuses menu action verbs for confirm buttons', () => {
		expect(getListingDestructiveConfirmButtonLabel('trash', row())).toBe(
			'Move to trash'
		);
		expect(
			getListingDestructiveConfirmButtonLabel(
				'delete-permanently',
				row({ status: 'trash' })
			)
		).toBe('Delete permanently');
		expect(
			getListingDestructiveConfirmButtonLabel(
				'restore-classic-editor',
				row({ isBeta: true, hasClassicSettingsBackup: true })
			)
		).toBe('Restore classic editor');
	});

	it('titles each confirm with its verb as a question', () => {
		expect(getListingDestructiveConfirmTitle('trash')).toBe(
			'Move to trash?'
		);
		expect(getListingDestructiveConfirmTitle('delete-permanently')).toBe(
			'Delete permanently?'
		);
		expect(
			getListingDestructiveConfirmTitle('restore-classic-editor')
		).toBe('Restore classic editor?');
		expect(getListingDestructiveConfirmTitle('restore')).toBe('');
	});
});
