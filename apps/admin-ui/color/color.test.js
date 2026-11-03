import { formatColor, parseColor } from './color';

describe('parseColor', () => {
	it.each([
		['#1f1f1c', { hex: '#1f1f1c', alpha: 1 }],
		['#FFF', { hex: '#ffffff', alpha: 1 }],
		['rgba(0,0,0,.45)', { hex: '#000000', alpha: 0.45 }],
		['rgb(255, 128, 0)', { hex: '#ff8000', alpha: 1 }],
		['rgba(29, 138, 91, 0)', { hex: '#1d8a5b', alpha: 0 }],
	])('reads %s', (css, expected) => {
		expect(parseColor(css)).toEqual(expected);
	});

	it.each(['', 'red', '#12', 'rgb(300, 0, 0)', 'rgba(0,0,0,2)', null])(
		'returns null for %p',
		(css) => {
			expect(parseColor(css)).toBeNull();
		}
	);
});

describe('formatColor', () => {
	it('writes an opaque colour as hex', () => {
		expect(formatColor({ hex: '#1D8A5B', alpha: 1 })).toBe('#1d8a5b');
	});

	it('writes a translucent colour as rgba', () => {
		expect(formatColor({ hex: '#000000', alpha: 0.45 })).toBe(
			'rgba(0, 0, 0, 0.45)'
		);
	});

	it('round-trips a stored rgba value', () => {
		expect(formatColor(parseColor('rgba(224, 161, 0, 0.3)'))).toBe(
			'rgba(224, 161, 0, 0.3)'
		);
	});
});
