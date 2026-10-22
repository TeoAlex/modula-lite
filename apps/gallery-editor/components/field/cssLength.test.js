import {
	CSS_LENGTH_TOGGLE_UNITS,
	CSS_LENGTH_UNITS,
	cssLengthDisplayUnit,
	formatCssLength,
	isCssLengthNumberDraft,
	isCssLengthToggleUnit,
	parseCssLength,
	switchCssLengthUnit,
} from './cssLength';

describe('parseCssLength', () => {
	test.each([
		['100%', { number: '100', unit: '%' }],
		['1200px', { number: '1200', unit: 'px' }],
		[' 2.5 rem ', { number: '2.5', unit: 'rem' }],
		['80VW', { number: '80', unit: 'vw' }],
	])('splits %p into number and unit', (stored, expected) => {
		expect(parseCssLength(stored)).toEqual(expected);
	});

	test('a bare number is pixels, as the front end reads it', () => {
		expect(parseCssLength('960')).toEqual({ number: '960', unit: 'px' });
		expect(parseCssLength(960)).toEqual({ number: '960', unit: 'px' });
	});

	test('an empty or missing value is an empty number in pixels', () => {
		expect(parseCssLength('')).toEqual({ number: '', unit: 'px' });
		expect(parseCssLength(null)).toEqual({ number: '', unit: 'px' });
		expect(parseCssLength(undefined)).toEqual({ number: '', unit: 'px' });
	});

	test.each(['auto', 'calc(100% - 20px)', '10pt', '50% '.repeat(2), '-5px'])(
		'%p is not a number with a known unit',
		(stored) => {
			expect(parseCssLength(stored)).toBeNull();
		}
	);
});

describe('formatCssLength', () => {
	test('joins the number and the unit', () => {
		expect(formatCssLength('100', '%')).toBe('100%');
		expect(formatCssLength(' 1200 ', 'px')).toBe('1200px');
	});

	test('an empty number stores an empty width', () => {
		expect(formatCssLength('', '%')).toBe('');
		expect(formatCssLength('  ', 'px')).toBe('');
	});

	test('every unit round-trips', () => {
		for (const unit of CSS_LENGTH_UNITS) {
			expect(parseCssLength(formatCssLength('12', unit))).toEqual({
				number: '12',
				unit,
			});
		}
	});
});

describe('cssLengthDisplayUnit', () => {
	test('a stored width shows its own unit', () => {
		expect(cssLengthDisplayUnit(parseCssLength('100%'), 'px')).toBe('%');
		expect(cssLengthDisplayUnit(parseCssLength('1200px'), '%')).toBe('px');
	});

	test('an empty width keeps the unit last shown', () => {
		expect(cssLengthDisplayUnit(parseCssLength(''), '%')).toBe('%');
	});

	test('editing the number keeps the stored unit', () => {
		const unit = cssLengthDisplayUnit(parseCssLength('100%'), 'px');

		expect(formatCssLength('80', unit)).toBe('80%');
	});
});

describe('isCssLengthToggleUnit', () => {
	test('the toggle offers px and %, in that order', () => {
		expect(CSS_LENGTH_TOGGLE_UNITS).toEqual(['px', '%']);
	});

	test.each([
		['100%', true],
		['1200px', true],
		['960', true],
		['', true],
		['2.5rem', false],
		['10em', false],
		['80vw', false],
		['50vh', false],
	])('%p shows the toggle: %p', (stored, expected) => {
		const unit = cssLengthDisplayUnit(parseCssLength(stored), 'px');

		expect(isCssLengthToggleUnit(unit)).toBe(expected);
	});
});

describe('switchCssLengthUnit', () => {
	test('keeps the number and changes only the unit, with no conversion', () => {
		expect(switchCssLengthUnit(parseCssLength('100%'), 'px')).toBe('100px');
		expect(switchCssLengthUnit(parseCssLength('1200px'), '%')).toBe(
			'1200%'
		);
		expect(switchCssLengthUnit(parseCssLength('960'), '%')).toBe('960%');
	});

	test('an empty width stays empty', () => {
		expect(switchCssLengthUnit(parseCssLength(''), '%')).toBe('');
	});

	test('switching back restores the stored value', () => {
		const switched = switchCssLengthUnit(parseCssLength('100%'), 'px');

		expect(switchCssLengthUnit(parseCssLength(switched), '%')).toBe('100%');
	});
});

describe('isCssLengthNumberDraft', () => {
	test.each(['', '1', '12.', '.5', '100'])('accepts %p', (draft) => {
		expect(isCssLengthNumberDraft(draft)).toBe(true);
	});

	// "." alone, or a minus sign, would store a width the box cannot read back.
	test.each(['abc', '1px', '1.2.3', '1 2', '-3', '.'])(
		'rejects %p',
		(draft) => {
			expect(isCssLengthNumberDraft(draft)).toBe(false);
		}
	);
});
