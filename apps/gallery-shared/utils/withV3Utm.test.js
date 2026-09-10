import { appendQuery, withV3Utm } from './withV3Utm';

describe('appendQuery', () => {
	it('adds a query string with ?', () => {
		expect(appendQuery('https://wp-modula.com/pricing/', 'a=1')).toBe(
			'https://wp-modula.com/pricing/?a=1'
		);
	});

	it('appends with & when URL already has a query', () => {
		expect(
			appendQuery(
				'https://wp-modula.com/pricing/?utm_source=upsell',
				'a=1'
			)
		).toBe('https://wp-modula.com/pricing/?utm_source=upsell&a=1');
	});
});

describe('withV3Utm', () => {
	it('adds utm_content=v3', () => {
		expect(withV3Utm('https://wp-modula.com/pricing/')).toBe(
			'https://wp-modula.com/pricing/?utm_content=v3'
		);
	});

	it('appends when other UTMs exist', () => {
		expect(
			withV3Utm(
				'https://wp-modula.com/pricing/?utm_source=upsell&utm_campaign=filters'
			)
		).toBe(
			'https://wp-modula.com/pricing/?utm_source=upsell&utm_campaign=filters&utm_content=v3'
		);
	});

	it('is idempotent', () => {
		const once = withV3Utm(
			'https://wp-modula.com/pricing/?utm_source=upsell&utm_content=v3'
		);
		expect(withV3Utm(once)).toBe(once);
	});
});
