/**
 * @jest-environment jsdom
 */

import {
	applyImporterRequest,
	availableImporters,
	listImportersRequest,
	previewImporterRequest,
} from './foldersImporters';

describe('foldersImporters requests', () => {
	it('lists importers', () => {
		expect(listImportersRequest()).toEqual({
			path: '/wpchill-folders/v1/importers',
		});
	});

	it('previews and applies by id', () => {
		expect(previewImporterRequest('filebird')).toEqual({
			path: '/wpchill-folders/v1/importers/filebird/preview',
		});
		expect(applyImporterRequest('rml')).toEqual({
			path: '/wpchill-folders/v1/importers/rml/apply',
			method: 'POST',
		});
	});
});

describe('availableImporters', () => {
	it('filters to available sources', () => {
		expect(
			availableImporters([
				{ id: 'filebird', available: true },
				{ id: 'happyfiles', available: false },
			])
		).toEqual([{ id: 'filebird', available: true }]);
	});
});
