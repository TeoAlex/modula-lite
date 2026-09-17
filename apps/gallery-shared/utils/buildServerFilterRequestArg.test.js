/**
 * Seam: server filter apply — full filtered catalog when visitor pagination is off.
 *
 * @package
 */

import { buildServerFilterRequestArg } from './buildServerFilterRequestArg';

describe('buildServerFilterRequestArg', () => {
	it('requests the full filtered catalog when visitor pagination is disabled', () => {
		const arg = buildServerFilterRequestArg({
			filters: [{ key: 'category', value: 'hello world' }],
			page: 1,
			perPage: 12,
			paginationEnabled: false,
		});

		expect(arg).toEqual({
			type: 'filter',
			page: 1,
			perPage: 12,
			filters: [{ key: 'category', value: 'hello world' }],
			all: true,
		});
	});

	it('pages the filtered set when visitor pagination is enabled', () => {
		const arg = buildServerFilterRequestArg({
			filters: [{ key: 'category', value: 'hello world' }],
			page: 1,
			perPage: 12,
			paginationEnabled: true,
		});

		expect(arg).toEqual({
			type: 'filter',
			page: 1,
			perPage: 12,
			filters: [{ key: 'category', value: 'hello world' }],
		});
		expect(arg.all).toBeUndefined();
	});

	it('clears filters with the same all/paged contract', () => {
		expect(
			buildServerFilterRequestArg({
				filters: [],
				page: 1,
				perPage: 12,
				paginationEnabled: false,
			}).all
		).toBe(true);

		expect(
			buildServerFilterRequestArg({
				filters: [],
				page: 1,
				perPage: 12,
				paginationEnabled: true,
			}).all
		).toBeUndefined();
	});
});
