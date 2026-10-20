/**
 * Add New editor choice must finish (navigate or dismiss) even when a
 * View Transition aborts with InvalidStateError.
 *
 * @jest-environment node
 */

import { buildCreateGalleryUrl } from './listingCreateGalleryUrl';
import {
	completeCreateEditorChoice,
	completeDismissEditorChoice,
	completeEditorChoice,
} from './completeEditorChoice';

function abortedTransitionError() {
	return new DOMException(
		'Transition was aborted because of invalid state',
		'InvalidStateError'
	);
}

function createHarness({
	skipThrows = false,
	assignThrows = false,
	closeThrows = false,
} = {}) {
	const skipTransition = jest.fn(() => {
		if (skipThrows) {
			throw abortedTransitionError();
		}
	});
	const ready = Promise.reject(abortedTransitionError());
	ready.catch(() => {});
	const location = {
		href: 'https://example.com/wp-admin/edit.php?post_type=modula-gallery',
		assign: jest.fn((href) => {
			if (assignThrows) {
				throw abortedTransitionError();
			}
			location.href = href;
		}),
		replace: jest.fn((href) => {
			location.href = href;
		}),
	};
	const doc = {
		activeViewTransition: {
			skipTransition,
			ready,
			finished: Promise.resolve(),
			updateCallbackDone: Promise.resolve(),
		},
	};
	const close = jest.fn(() => {
		if (closeThrows) {
			throw abortedTransitionError();
		}
	});
	return { skipTransition, location, doc, close };
}

const createConfig = {
	postNewUrl:
		'https://example.com/wp-admin/post-new.php?post_type=modula-gallery',
	newAlbumUrl:
		'https://example.com/wp-admin/post-new.php?post_type=modula-album',
	editorChoiceQueryArg: 'modula_editor',
	createGalleryNonce: 'gallery-nonce',
	createAlbumNonce: 'album-nonce',
};

describe('completeEditorChoice', () => {
	it('choosing the new editor closes the modal and navigates even if skipTransition aborts', () => {
		const { close, location, doc, skipTransition } = createHarness({
			skipThrows: true,
		});
		const href = buildCreateGalleryUrl({
			postNewUrl: createConfig.postNewUrl,
			queryArg: createConfig.editorChoiceQueryArg,
			createNonce: createConfig.createGalleryNonce,
			choice: 'beta',
		});

		expect(() =>
			completeEditorChoice({
				action: 'beta',
				href,
				close,
				document: doc,
				location,
			})
		).not.toThrow();

		expect(skipTransition).toHaveBeenCalled();
		expect(close).toHaveBeenCalled();
		expect(location.assign).toHaveBeenCalledWith(href);
		expect(href).toContain('modula_editor=beta');
		expect(href).toContain('_wpnonce=gallery-nonce');
	});

	it('choosing classic closes the modal and navigates without the beta flag', () => {
		const { close, location, doc } = createHarness();
		const href = buildCreateGalleryUrl({
			postNewUrl: createConfig.postNewUrl,
			queryArg: createConfig.editorChoiceQueryArg,
			createNonce: createConfig.createGalleryNonce,
			choice: 'classic',
		});

		completeEditorChoice({
			action: 'classic',
			href,
			close,
			document: doc,
			location,
		});

		expect(close).toHaveBeenCalled();
		expect(location.assign).toHaveBeenCalledWith(href);
		expect(href).toContain('modula_editor=classic');
		expect(href).not.toContain('modula_editor=beta');
	});

	it('dismiss closes the modal and does not navigate on the listing', () => {
		const { close, location, doc } = createHarness();

		completeDismissEditorChoice({
			close,
			document: doc,
			location,
		});

		expect(close).toHaveBeenCalled();
		expect(location.assign).not.toHaveBeenCalled();
		expect(location.replace).not.toHaveBeenCalled();
	});

	it('dismiss on blocked post-new navigates to the listing even if assign aborts', () => {
		const { close, location, doc } = createHarness({ assignThrows: true });
		const listUrl =
			'https://example.com/wp-admin/edit.php?post_type=modula-gallery';

		expect(() =>
			completeDismissEditorChoice({
				close,
				blockedPostNewListUrl: listUrl,
				document: doc,
				location,
			})
		).not.toThrow();

		expect(close).toHaveBeenCalled();
		expect(location.replace).toHaveBeenCalledWith(listUrl);
	});

	it('still navigates when closing the modal throws an aborted transition', () => {
		const { close, location, doc } = createHarness({ closeThrows: true });
		const href = buildCreateGalleryUrl({
			postNewUrl: createConfig.postNewUrl,
			choice: 'beta',
		});

		expect(() =>
			completeEditorChoice({
				action: 'beta',
				href,
				close,
				document: doc,
				location,
			})
		).not.toThrow();

		expect(close).toHaveBeenCalled();
		expect(location.assign).toHaveBeenCalledWith(href);
	});
});

describe('completeCreateEditorChoice', () => {
	it('builds a beta create URL and completes from the listing create mode', () => {
		const { close, location, doc } = createHarness();

		completeCreateEditorChoice({
			choice: 'beta',
			mode: 'create',
			config: createConfig,
			close,
			document: doc,
			location,
		});

		expect(close).toHaveBeenCalled();
		expect(location.assign).toHaveBeenCalledWith(
			expect.stringContaining('modula_editor=beta')
		);
		expect(location.assign.mock.calls[0][0]).toContain(
			'_wpnonce=gallery-nonce'
		);
	});

	it('builds a classic album create URL from create-album mode', () => {
		const { close, location, doc } = createHarness();

		completeCreateEditorChoice({
			choice: 'classic',
			mode: 'create-album',
			config: createConfig,
			close,
			document: doc,
			location,
		});

		expect(location.assign).toHaveBeenCalledWith(
			expect.stringContaining('post_type=modula-album')
		);
		expect(location.assign.mock.calls[0][0]).toContain(
			'modula_editor=classic'
		);
		expect(location.assign.mock.calls[0][0]).toContain(
			'_wpnonce=album-nonce'
		);
	});

	it('carries a New from preset start into the gallery create URL', () => {
		const { close, location, doc } = createHarness();

		completeCreateEditorChoice({
			choice: 'beta',
			start: 12,
			mode: 'create',
			config: { ...createConfig, presetQueryArg: 'modula_preset' },
			close,
			document: doc,
			location,
		});

		expect(location.assign.mock.calls[0][0]).toContain('modula_preset=12');
	});

	it('never adds a preset start to an album create URL', () => {
		const { close, location, doc } = createHarness();

		completeCreateEditorChoice({
			choice: 'beta',
			start: 12,
			mode: 'create-album',
			config: createConfig,
			close,
			document: doc,
			location,
		});

		expect(location.assign.mock.calls[0][0]).not.toContain('preset');
	});
});
