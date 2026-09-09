/**
 * @jest-environment jsdom
 */

import {
	applyFolderSelection,
	refreshFolderLibrary,
} from './applyFolderSelection';

/**
 * @param {Object} [overrides] Extra library methods.
 * @return {{ frame: Object, unset: Function, set: Function, requery: Function }} Media frame double.
 */
function libraryFrame(overrides = {}) {
	const unset = jest.fn();
	const set = jest.fn();
	const requery = jest.fn();
	const library = {
		props: { unset, set },
		_requery: requery,
		...overrides,
	};
	return {
		unset,
		set,
		requery,
		frame: {
			state: () => ({
				get: () => library,
			}),
		},
	};
}

describe('refreshFolderLibrary', () => {
	it('retargets wpchill_folder and forces a WP query cache miss', () => {
		const { frame, unset, set, requery } = libraryFrame();

		refreshFolderLibrary(12, frame);

		expect(unset).toHaveBeenCalledWith('wpchill_folder', { silent: true });
		expect(set).toHaveBeenCalledWith({ wpchill_folder: '12' });
		expect(requery).toHaveBeenCalledWith(true);
	});
});

describe('applyFolderSelection', () => {
	it('forces a fresh query when opening a folder so offloaded URLs are not cached', () => {
		const { frame, unset, set, requery } = libraryFrame();

		applyFolderSelection(12, 'grid', frame);

		expect(unset).toHaveBeenCalledWith('wpchill_folder', { silent: true });
		expect(set).toHaveBeenCalledWith({ wpchill_folder: '12' });
		expect(requery).toHaveBeenCalledWith(true);
	});
});
