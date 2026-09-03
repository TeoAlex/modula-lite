/**
 * @jest-environment jsdom
 */

import {
	FOLDER_VIEW_ALL,
	FOLDER_VIEW_UNCATEGORIZED,
} from './mediaLibraryView';
import {
	assignMembershipRequest,
	dropTargetView,
	isAssignableDropTarget,
	membershipRequestsForDrop,
	parseAttachmentIds,
	shouldRefreshAfterMove,
	unassignMembershipRequest,
} from './attachmentAssign';

/**
 * @param {string} html Markup for the document body.
 * @return {Document} Isolated HTML document.
 */
function htmlDocument(html) {
	const doc = document.implementation.createHTMLDocument('');
	doc.body.innerHTML = html;
	return doc;
}

describe('assignMembershipRequest', () => {
	it('builds POST membership for a foldable object into a media folder', () => {
		expect(
			assignMembershipRequest({ folderId: 7, objectId: 42 })
		).toEqual({
			path: '/wpchill-folders/v1/memberships',
			method: 'POST',
			data: {
				folder_id: 7,
				object_id: 42,
				object_type: 'attachment',
			},
		});
	});
});

describe('unassignMembershipRequest', () => {
	it('builds DELETE membership so a foldable object becomes Uncategorized', () => {
		expect(unassignMembershipRequest({ objectId: 42 })).toEqual({
			path: '/wpchill-folders/v1/memberships',
			method: 'DELETE',
			data: {
				object_id: 42,
				object_type: 'attachment',
			},
		});
	});
});

describe('parseAttachmentIds', () => {
	it('collects selected media grid attachments by data-id', () => {
		const root = htmlDocument(`
			<ul class="attachments">
				<li class="attachment selected" data-id="10"></li>
				<li class="attachment" data-id="11"></li>
				<li class="attachment selected" data-id="12"></li>
			</ul>
		`);

		expect(parseAttachmentIds(root)).toEqual([10, 12]);
	});

	it('includes the dragged foldable object id when it is not already selected', () => {
		const root = htmlDocument(`
			<ul class="attachments">
				<li class="attachment selected" data-id="10"></li>
				<li class="attachment" data-id="11"></li>
			</ul>
		`);

		expect(parseAttachmentIds(root, 11)).toEqual([10, 11]);
		expect(parseAttachmentIds(root, '10')).toEqual([10]);
	});

	it('collects checked list-table media[] values', () => {
		const root = htmlDocument(`
			<table>
				<tr><td><input type="checkbox" name="media[]" value="21" checked></td></tr>
				<tr><td><input type="checkbox" name="media[]" value="22"></td></tr>
				<tr><td><input type="checkbox" name="media[]" value="23" checked></td></tr>
			</table>
		`);

		expect(parseAttachmentIds(root)).toEqual([21, 23]);
	});

	it('returns unique positive integers in first-seen order', () => {
		const root = htmlDocument(`
			<ul class="attachments">
				<li class="attachment selected" data-id="5"></li>
				<li class="attachment selected" data-id="0"></li>
				<li class="attachment selected" data-id="-3"></li>
				<li class="attachment selected" data-id="nope"></li>
			</ul>
			<input type="checkbox" name="media[]" value="5" checked>
			<input type="checkbox" name="media[]" value="8" checked>
		`);

		expect(parseAttachmentIds(root, 8)).toEqual([5, 8]);
		expect(parseAttachmentIds(root.body, 9)).toEqual([5, 8, 9]);
	});
});

describe('dropTargetView', () => {
	it('parses data-wpchill-folder into All, Uncategorized, or a media folder id', () => {
		expect(dropTargetView('all')).toBe(FOLDER_VIEW_ALL);
		expect(dropTargetView('uncategorized')).toBe(FOLDER_VIEW_UNCATEGORIZED);
		expect(dropTargetView('9')).toBe(9);
		expect(dropTargetView('')).toBe(FOLDER_VIEW_ALL);
	});
});

describe('isAssignableDropTarget', () => {
	it('allows Uncategorized and media folder rows, not All', () => {
		expect(isAssignableDropTarget(FOLDER_VIEW_ALL)).toBe(false);
		expect(isAssignableDropTarget(FOLDER_VIEW_UNCATEGORIZED)).toBe(true);
		expect(isAssignableDropTarget(12)).toBe(true);
	});
});

describe('membershipRequestsForDrop', () => {
	it('assigns each foldable object when the drop target is a media folder', () => {
		expect(
			membershipRequestsForDrop({
				objectIds: [4, 8],
				targetView: 3,
			})
		).toEqual([
			{
				path: '/wpchill-folders/v1/memberships',
				method: 'POST',
				data: {
					folder_id: 3,
					object_id: 4,
					object_type: 'attachment',
				},
			},
			{
				path: '/wpchill-folders/v1/memberships',
				method: 'POST',
				data: {
					folder_id: 3,
					object_id: 8,
					object_type: 'attachment',
				},
			},
		]);
	});

	it('unassigns each foldable object when the drop target is Uncategorized', () => {
		expect(
			membershipRequestsForDrop({
				objectIds: [4, 8],
				targetView: FOLDER_VIEW_UNCATEGORIZED,
			})
		).toEqual([
			{
				path: '/wpchill-folders/v1/memberships',
				method: 'DELETE',
				data: {
					object_id: 4,
					object_type: 'attachment',
				},
			},
			{
				path: '/wpchill-folders/v1/memberships',
				method: 'DELETE',
				data: {
					object_id: 8,
					object_type: 'attachment',
				},
			},
		]);
	});

	it('returns no membership requests for All or an empty selection', () => {
		expect(
			membershipRequestsForDrop({
				objectIds: [4],
				targetView: FOLDER_VIEW_ALL,
			})
		).toEqual([]);
		expect(
			membershipRequestsForDrop({
				objectIds: [],
				targetView: 3,
			})
		).toEqual([]);
	});
});

describe('shouldRefreshAfterMove', () => {
	it('does not refresh when the current view is All', () => {
		expect(
			shouldRefreshAfterMove({
				currentView: FOLDER_VIEW_ALL,
				targetView: 3,
			})
		).toBe(false);
		expect(
			shouldRefreshAfterMove({
				currentView: FOLDER_VIEW_ALL,
				targetView: FOLDER_VIEW_UNCATEGORIZED,
			})
		).toBe(false);
	});

	it('refreshes when moving between different media folders', () => {
		expect(
			shouldRefreshAfterMove({
				currentView: 3,
				targetView: 9,
			})
		).toBe(true);
	});

	it('does not refresh when dropping on the same media folder', () => {
		expect(
			shouldRefreshAfterMove({
				currentView: 3,
				targetView: 3,
			})
		).toBe(false);
	});

	it('refreshes when leaving Uncategorized for a media folder', () => {
		expect(
			shouldRefreshAfterMove({
				currentView: FOLDER_VIEW_UNCATEGORIZED,
				targetView: 3,
			})
		).toBe(true);
	});

	it('does not refresh when dropping Uncategorized onto Uncategorized', () => {
		expect(
			shouldRefreshAfterMove({
				currentView: FOLDER_VIEW_UNCATEGORIZED,
				targetView: FOLDER_VIEW_UNCATEGORIZED,
			})
		).toBe(false);
	});

	it('refreshes when moving from a media folder to Uncategorized', () => {
		expect(
			shouldRefreshAfterMove({
				currentView: 3,
				targetView: FOLDER_VIEW_UNCATEGORIZED,
			})
		).toBe(true);
	});
});
