import {
	listingRowFromPreviewMember,
	shouldShowBetaEditorPrompt,
} from './listingBetaEditorPrompt';

describe('shouldShowBetaEditorPrompt', () => {
	const baseItem = {
		id: 1,
		type: 'gallery',
		isBeta: false,
		classicEditorPreferred: false,
		status: 'publish',
		editUrl: 'https://example.com/wp-admin/post.php?post=1&action=edit',
	};

	it('returns true for a classic published gallery with editUrl', () => {
		expect(shouldShowBetaEditorPrompt(baseItem)).toBe(true);
	});

	it('returns true for a classic published album with editUrl', () => {
		expect(
			shouldShowBetaEditorPrompt({ ...baseItem, type: 'album' })
		).toBe(true);
	});

	it('returns false for Beta albums', () => {
		expect(
			shouldShowBetaEditorPrompt({
				...baseItem,
				type: 'album',
				isBeta: true,
			})
		).toBe(false);
	});

	it('returns false for Beta galleries', () => {
		expect(
			shouldShowBetaEditorPrompt({ ...baseItem, isBeta: true })
		).toBe(false);
	});

	it('returns false when classic editor preference is set', () => {
		expect(
			shouldShowBetaEditorPrompt({
				...baseItem,
				classicEditorPreferred: true,
			})
		).toBe(false);
	});

	it('returns false for trash rows', () => {
		expect(
			shouldShowBetaEditorPrompt({ ...baseItem, status: 'trash' })
		).toBe(false);
	});

	it('returns false without editUrl', () => {
		expect(
			shouldShowBetaEditorPrompt({ ...baseItem, editUrl: '' })
		).toBe(false);
	});
});

describe('listingRowFromPreviewMember', () => {
	it('uses Open gallery editor choice for a classic member without preference', () => {
		const row = listingRowFromPreviewMember({
			id: 12,
			type: 'gallery',
			title: 'Member',
			editUrl: 'https://example.com/wp-admin/post.php?post=12&action=edit',
			isBeta: false,
			classicEditorPreferred: false,
			status: 'publish',
		});
		expect(shouldShowBetaEditorPrompt(row)).toBe(true);
	});

	it('skips the modal for a Beta member', () => {
		const row = listingRowFromPreviewMember({
			id: 12,
			type: 'gallery',
			editUrl: 'https://example.com/wp-admin/post.php?post=12&action=edit',
			isBeta: true,
			status: 'publish',
		});
		expect(shouldShowBetaEditorPrompt(row)).toBe(false);
	});
});
