import {
	EDITOR_DOCUMENT_QUERY_OPTIONS,
	editorDocumentQueryPhase,
} from './editorDocumentQuery';

describe('editorDocumentQueryPhase', () => {
	it('is loading before the first response', () => {
		expect(
			editorDocumentQueryPhase({
				data: undefined,
				isPending: true,
				isError: false,
			})
		).toBe('loading');
	});

	it('is an error only when the first load failed', () => {
		expect(
			editorDocumentQueryPhase({
				data: undefined,
				isPending: false,
				isError: true,
			})
		).toBe('error');
	});

	it('stays ready when a background refetch fails after the editor loaded', () => {
		expect(
			editorDocumentQueryPhase({
				data: { items: [] },
				isPending: false,
				isError: true,
			})
		).toBe('ready');
	});

	it('stays ready while a refetch is in flight', () => {
		expect(
			editorDocumentQueryPhase({
				data: { items: [] },
				isPending: false,
				isError: false,
			})
		).toBe('ready');
	});
});

describe('EDITOR_DOCUMENT_QUERY_OPTIONS', () => {
	it('never refetches the document on its own', () => {
		expect(EDITOR_DOCUMENT_QUERY_OPTIONS).toEqual({
			staleTime: Infinity,
			refetchOnWindowFocus: false,
			refetchOnReconnect: false,
		});
	});
});
