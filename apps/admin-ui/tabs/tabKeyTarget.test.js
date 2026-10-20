import { tabKeyTarget } from './tabKeyTarget';

describe('tabKeyTarget', () => {
	it('moves to the next tab and wraps from the last to the first', () => {
		expect(tabKeyTarget('ArrowRight', 0, 3)).toBe(1);
		expect(tabKeyTarget('ArrowRight', 2, 3)).toBe(0);
	});

	it('moves to the previous tab and wraps from the first to the last', () => {
		expect(tabKeyTarget('ArrowLeft', 2, 3)).toBe(1);
		expect(tabKeyTarget('ArrowLeft', 0, 3)).toBe(2);
	});

	it('jumps to the first and last tab with Home and End', () => {
		expect(tabKeyTarget('Home', 2, 3)).toBe(0);
		expect(tabKeyTarget('End', 0, 3)).toBe(2);
	});

	it('starts from the first tab when no tab is selected', () => {
		expect(tabKeyTarget('ArrowRight', -1, 3)).toBe(0);
		expect(tabKeyTarget('ArrowLeft', -1, 3)).toBe(2);
	});

	it('ignores other keys and empty tab lists', () => {
		expect(tabKeyTarget('Enter', 1, 3)).toBeNull();
		expect(tabKeyTarget('ArrowDown', 1, 3)).toBeNull();
		expect(tabKeyTarget('ArrowRight', 0, 0)).toBeNull();
	});
});
