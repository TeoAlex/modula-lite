/**
 * Seam: listing row post document field contract — editor status / slug writes.
 *
 * Gallery editor document status (takeover topbar) + deferred permalink use the
 * same CPT fields and allowed statuses as listing Quick edit
 * (`publish` | `draft` | `private`).
 *
 * @jest-environment node
 */

import {
	EDITOR_DOCUMENT_STATUSES,
	buildEditorDocumentStatusSelectOptions,
	buildEditorPostDocumentPatch,
	editorConfigToPermalinkSeed,
	filterEditorDocumentStatusChoices,
	isAllowedEditorDocumentStatus,
	resolveEditorDocumentStatus,
} from './editorPostDocument';

describe('editor document statuses', () => {
	it('allows only publish, draft, and private (same as listing Quick edit)', () => {
		expect(EDITOR_DOCUMENT_STATUSES).toEqual([
			'publish',
			'draft',
			'private',
		]);
		expect(isAllowedEditorDocumentStatus('publish')).toBe(true);
		expect(isAllowedEditorDocumentStatus('draft')).toBe(true);
		expect(isAllowedEditorDocumentStatus('private')).toBe(true);
		expect(isAllowedEditorDocumentStatus('pending')).toBe(false);
		expect(isAllowedEditorDocumentStatus('trash')).toBe(false);
		expect(isAllowedEditorDocumentStatus('')).toBe(false);
	});
});

describe('filterEditorDocumentStatusChoices', () => {
	it('keeps only allowed statuses and preserves labels', () => {
		expect(
			filterEditorDocumentStatusChoices([
				{ value: 'publish', label: 'Published' },
				{ value: 'draft', label: 'Draft' },
				{ value: 'pending', label: 'Pending Review' },
				{ value: 'private', label: 'Private' },
			])
		).toEqual([
			{ value: 'publish', label: 'Published' },
			{ value: 'draft', label: 'Draft' },
			{ value: 'private', label: 'Private' },
		]);
	});

	it('returns an empty list when choices are missing', () => {
		expect(filterEditorDocumentStatusChoices(null)).toEqual([]);
		expect(filterEditorDocumentStatusChoices(undefined)).toEqual([]);
	});
});

describe('buildEditorDocumentStatusSelectOptions', () => {
	const choices = [
		{ value: 'publish', label: 'Published' },
		{ value: 'draft', label: 'Draft' },
		{ value: 'private', label: 'Private' },
	];

	it('returns filtered choices when current status is allowed', () => {
		expect(
			buildEditorDocumentStatusSelectOptions({
				status: 'draft',
				statusChoices: choices,
			})
		).toEqual(choices);
	});

	it('prepends a disabled current status when it is outside the allowlist', () => {
		expect(
			buildEditorDocumentStatusSelectOptions({
				status: 'pending',
				statusLabel: 'Pending Review',
				statusChoices: choices,
			})
		).toEqual([
			{ value: 'pending', label: 'Pending Review', disabled: true },
			...choices,
		]);
	});

	it('presents a never-saved auto-draft as the Draft choice, not its slug', () => {
		expect(
			buildEditorDocumentStatusSelectOptions({
				status: 'auto-draft',
				statusLabel: 'auto-draft',
				statusChoices: choices,
			})
		).toEqual(choices);
	});

	it('returns an empty list when there are no allowed choices', () => {
		expect(
			buildEditorDocumentStatusSelectOptions({
				status: 'publish',
				statusChoices: [{ value: 'pending', label: 'Pending' }],
			})
		).toEqual([]);
	});
});

describe('buildEditorPostDocumentPatch', () => {
	it('builds a CPT REST patch for status and slug', () => {
		expect(
			buildEditorPostDocumentPatch({
				status: 'draft',
				slug: 'autumn-engagement',
			})
		).toEqual({
			status: 'draft',
			slug: 'autumn-engagement',
		});
	});

	it('includes title when provided', () => {
		expect(
			buildEditorPostDocumentPatch({
				title: 'Autumn engagement',
				status: 'publish',
				slug: 'autumn-engagement',
			})
		).toEqual({
			title: 'Autumn engagement',
			status: 'publish',
			slug: 'autumn-engagement',
		});
	});

	it('rejects statuses outside the allowed set before any request', () => {
		expect(() =>
			buildEditorPostDocumentPatch({
				status: 'pending',
				slug: 'x',
			})
		).toThrow(/status/i);
	});

	it('rejects an empty patch', () => {
		expect(() => buildEditorPostDocumentPatch({})).toThrow(/patch/i);
	});
});

describe('editorConfigToPermalinkSeed', () => {
	it('seeds classic-style permalink chrome from editor bootstrap', () => {
		expect(
			editorConfigToPermalinkSeed({
				postSlug: 'autumn-engagement',
				permalinkPrefix: 'https://example.com/gallery/',
				permalinkSuffix: '/',
				viewUrl: 'https://example.com/gallery/autumn-engagement/',
			})
		).toEqual({
			slug: 'autumn-engagement',
			permalinkPrefix: 'https://example.com/gallery/',
			permalinkSuffix: '/',
			viewUrl: 'https://example.com/gallery/autumn-engagement/',
		});
	});

	it('defaults missing permalink pieces safely', () => {
		expect(editorConfigToPermalinkSeed({})).toEqual({
			slug: '',
			permalinkPrefix: '',
			permalinkSuffix: '',
			viewUrl: '',
		});
	});
});

describe('resolveEditorDocumentStatus', () => {
	it('shows a never-saved auto-draft as draft', () => {
		expect(resolveEditorDocumentStatus('auto-draft')).toBe('draft');
	});

	it('keeps every other status', () => {
		expect(resolveEditorDocumentStatus('publish')).toBe('publish');
		expect(resolveEditorDocumentStatus('pending')).toBe('pending');
		expect(resolveEditorDocumentStatus('')).toBe('');
	});
});
