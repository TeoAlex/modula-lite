/**
 * Seam: classic gallery Items.moveItem reorder contract.
 * Sortable / Packery updateIndex handlers emit a 0-based destination index.
 *
 * @package
 */

import { reorderIdsByMove } from './classicGalleryCollectionMove';

describe( 'reorderIdsByMove', () => {
	const ids = [ 'a', 'b', 'c', 'd', 'e' ];

	it( 'swaps only the last two when moving the last item one left', () => {
		expect( reorderIdsByMove( ids, 4, 3 ) ).toEqual( [
			'a',
			'b',
			'c',
			'e',
			'd',
		] );
	} );

	it( 'moves an item from the start toward the end to the drop index', () => {
		expect( reorderIdsByMove( ids, 0, 3 ) ).toEqual( [
			'b',
			'c',
			'd',
			'a',
			'e',
		] );
	} );

	it( 'moves an item from the end toward the start to the drop index', () => {
		expect( reorderIdsByMove( ids, 4, 1 ) ).toEqual( [
			'a',
			'e',
			'b',
			'c',
			'd',
		] );
	} );

	it( 'is a no-op when the destination matches the current index', () => {
		expect( reorderIdsByMove( ids, 2, 2 ) ).toEqual( ids );
		expect( reorderIdsByMove( ids, 2, 2 ) ).not.toBe( ids );
	} );

	it( 'moves a non-adjacent pair to the correct index', () => {
		expect( reorderIdsByMove( ids, 1, 4 ) ).toEqual( [
			'a',
			'c',
			'd',
			'e',
			'b',
		] );
	} );
} );
