import { getItemEditPager } from './itemEditPager';

describe('getItemEditPager', () => {
	it('places the item among the others in canvas order', () => {
		expect(getItemEditPager(['a', 'b', 'c'], 'b')).toEqual({
			position: 2,
			total: 3,
			previous: 'a',
			next: 'c',
		});
	});

	it('wraps from the last item to the first and back', () => {
		expect(getItemEditPager([4, 7, 9], 9).next).toBe(4);
		expect(getItemEditPager([4, 7, 9], 4).previous).toBe(9);
	});

	it('offers no neighbours when the item is alone', () => {
		expect(getItemEditPager([4], 4)).toEqual({
			position: 1,
			total: 1,
			previous: null,
			next: null,
		});
	});

	it('returns null when the item is not in the list', () => {
		expect(getItemEditPager([4, 7], 5)).toBeNull();
		expect(getItemEditPager([], 5)).toBeNull();
	});
});
