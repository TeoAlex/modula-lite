/* @jest-environment jsdom */

/**
 * Seam: recovery copy store (spec "Explicit Save", testing seam 2).
 * Tests go through write / read / remove only; the key shape and the stored
 * format stay hidden.
 */

import {
	readRecoveryCopy,
	removeRecoveryCopy,
	writeRecoveryCopy,
} from './recoveryCopyStore';

const gallery = {
	site: 'https://example.test/',
	user: 7,
	documentType: 'gallery',
	documentId: 42,
};

const unsaved = {
	settings: { gutter: 12 },
	items: [{ id: 3, title: 'Lake' }],
	title: 'Summer',
};

beforeEach(() => {
	window.localStorage.clear();
});

describe('recovery copy store', () => {
	it('reads back the copy it wrote, with the marker it was based on', () => {
		expect(
			writeRecoveryCopy(gallery, { payload: unsaved, savedMarker: 'm1' })
		).toEqual({ stored: true });

		expect(readRecoveryCopy(gallery, 'm1')).toEqual({
			payload: unsaved,
			savedMarker: 'm1',
			savedElsewhere: false,
		});
	});

	it('has no copy for a document that was never written', () => {
		expect(readRecoveryCopy(gallery, 'm1')).toBeNull();
	});

	it('has no copy after the copy is removed', () => {
		writeRecoveryCopy(gallery, { payload: unsaved, savedMarker: 'm1' });

		removeRecoveryCopy(gallery);

		expect(readRecoveryCopy(gallery, 'm1')).toBeNull();
	});

	it('keeps the latest write as the one copy of a document', () => {
		writeRecoveryCopy(gallery, { payload: unsaved, savedMarker: 'm1' });
		writeRecoveryCopy(gallery, {
			payload: { title: 'Winter' },
			savedMarker: 'm2',
		});

		expect(readRecoveryCopy(gallery, 'm2')).toEqual({
			payload: { title: 'Winter' },
			savedMarker: 'm2',
			savedElsewhere: false,
		});
	});
});

describe('recovery copies are kept apart', () => {
	it.each([
		['another document id', { documentId: 43 }],
		['another document type', { documentType: 'album' }],
		['another site', { site: 'https://example.test/other/' }],
		['another user', { user: 8 }],
	])('does not offer a copy to %s', (_label, difference) => {
		writeRecoveryCopy(gallery, { payload: unsaved, savedMarker: 'm1' });

		expect(
			readRecoveryCopy({ ...gallery, ...difference }, 'm1')
		).toBeNull();
	});

	it('removes only the copy of the given document', () => {
		const album = { ...gallery, documentType: 'album' };
		writeRecoveryCopy(gallery, { payload: unsaved, savedMarker: 'm1' });
		writeRecoveryCopy(album, {
			payload: { members: [] },
			savedMarker: 'a1',
		});

		removeRecoveryCopy(gallery);

		expect(readRecoveryCopy(album, 'a1')).toEqual({
			payload: { members: [] },
			savedMarker: 'a1',
			savedElsewhere: false,
		});
	});

	it('does not store a copy for a document without an id', () => {
		const unidentified = { ...gallery, documentId: undefined };

		expect(
			writeRecoveryCopy(unidentified, {
				payload: unsaved,
				savedMarker: null,
			})
		).toEqual({ stored: false });
		expect(readRecoveryCopy(unidentified, null)).toBeNull();
	});

	it('does not confuse identities whose parts join to the same text', () => {
		writeRecoveryCopy(
			{ ...gallery, site: 'a:b', user: 'c' },
			{ payload: unsaved, savedMarker: 'm1' }
		);

		expect(
			readRecoveryCopy({ ...gallery, site: 'a', user: 'b:c' }, 'm1')
		).toBeNull();
	});
});

describe('saved elsewhere', () => {
	it('reports a copy based on an older saved state', () => {
		writeRecoveryCopy(gallery, { payload: unsaved, savedMarker: 'm1' });

		expect(readRecoveryCopy(gallery, 'm2')).toEqual({
			payload: unsaved,
			savedMarker: 'm1',
			savedElsewhere: true,
		});
	});

	it('does not report a never-saved document reopened unsaved', () => {
		writeRecoveryCopy(gallery, { payload: unsaved, savedMarker: null });

		expect(readRecoveryCopy(gallery, null)?.savedElsewhere).toBe(false);
	});

	it('reports a never-saved copy once the document has been saved', () => {
		writeRecoveryCopy(gallery, { payload: unsaved, savedMarker: null });

		expect(readRecoveryCopy(gallery, 'm1')?.savedElsewhere).toBe(true);
	});
});

describe('storage failures', () => {
	const { Storage } = window;

	afterEach(() => {
		jest.restoreAllMocks();
	});

	it('reports a write over the quota as not stored, without throwing', () => {
		jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
			throw new DOMException('Full', 'QuotaExceededError');
		});

		expect(
			writeRecoveryCopy(gallery, { payload: unsaved, savedMarker: 'm1' })
		).toEqual({ stored: false });
	});

	it('reports a payload that cannot be serialized as not stored', () => {
		const circular = {};
		circular.self = circular;

		expect(
			writeRecoveryCopy(gallery, { payload: circular, savedMarker: 'm1' })
		).toEqual({ stored: false });
		expect(readRecoveryCopy(gallery, 'm1')).toBeNull();
	});

	describe('when storage cannot be reached', () => {
		beforeEach(() => {
			jest.spyOn(window, 'localStorage', 'get').mockImplementation(() => {
				throw new DOMException('Denied', 'SecurityError');
			});
		});

		it('reports a write as not stored', () => {
			expect(
				writeRecoveryCopy(gallery, {
					payload: unsaved,
					savedMarker: 'm1',
				})
			).toEqual({ stored: false });
		});

		it('has no copy to read', () => {
			expect(readRecoveryCopy(gallery, 'm1')).toBeNull();
		});

		it('removes without throwing', () => {
			expect(() => removeRecoveryCopy(gallery)).not.toThrow();
		});
	});

	it('has no copy when reading storage throws', () => {
		writeRecoveryCopy(gallery, { payload: unsaved, savedMarker: 'm1' });
		jest.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
			throw new Error('Blocked');
		});

		expect(readRecoveryCopy(gallery, 'm1')).toBeNull();
	});

	it('removes without throwing when storage refuses', () => {
		jest.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {
			throw new Error('Blocked');
		});

		expect(() => removeRecoveryCopy(gallery)).not.toThrow();
	});
});

describe('unusable copies', () => {
	/**
	 * Writes a copy, then lets the test spoil what is stored under the key the
	 * store chose, without the test knowing that key.
	 *
	 * @param {(stored: string) => string} spoil Turns the stored text into the
	 *                                           text to leave behind.
	 */
	function spoilStoredCopy(spoil) {
		writeRecoveryCopy(gallery, { payload: unsaved, savedMarker: 'm1' });
		const key = window.localStorage.key(0);
		window.localStorage.setItem(
			key,
			spoil(window.localStorage.getItem(key))
		);
	}

	it('discards a copy that cannot be parsed', () => {
		spoilStoredCopy(() => '{not json');

		expect(readRecoveryCopy(gallery, 'm1')).toBeNull();
		expect(window.localStorage).toHaveLength(0);
	});

	it('discards a copy that is not a recovery copy', () => {
		spoilStoredCopy(() => '"just text"');

		expect(readRecoveryCopy(gallery, 'm1')).toBeNull();
		expect(window.localStorage).toHaveLength(0);
	});

	it('discards a copy written in an older shape', () => {
		// The shape version is the copy's one top-level number (the marker
		// here is a string); lowering it keeps the test off the field's name.
		spoilStoredCopy((stored) => {
			const copy = JSON.parse(stored);
			const olderShape = Object.fromEntries(
				Object.entries(copy).map(([field, value]) =>
					typeof value === 'number'
						? [field, value - 1]
						: [field, value]
				)
			);
			return JSON.stringify(olderShape);
		});

		expect(readRecoveryCopy(gallery, 'm1')).toBeNull();
		expect(window.localStorage).toHaveLength(0);
	});
});
