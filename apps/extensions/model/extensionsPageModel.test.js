import {
	EXTENSION_FILTERS,
	emptyFilterMessage,
	filterCounts,
	filterLabel,
	visibleGroups,
} from './extensionsPageModel';

/**
 * An extension row as the extensions route returns it.
 *
 * @param {string}  slug
 * @param {boolean} available
 * @param {boolean} active
 * @return {Object} Row.
 */
function extension(slug, available, active) {
	return {
		slug,
		name: slug,
		description: '',
		available,
		active,
		settings: null,
	};
}

const groups = [
	{
		plan: 'starter',
		label: 'Starter',
		covered: true,
		upgrade_url: 'https://wp-modula.com/pricing',
		extensions: [
			extension('modula-video', true, true),
			extension('modula-slideshow', true, false),
		],
	},
	{
		plan: 'trio',
		label: 'Trio',
		covered: false,
		upgrade_url: 'https://wp-modula.com/pricing',
		extensions: [
			extension('modula-speedup', false, false),
			extension('modula-albums', false, false),
		],
	},
];

describe('extensions page model', () => {
	test('filters are All, Active and Inactive', () => {
		expect(EXTENSION_FILTERS).toEqual(['all', 'active', 'inactive']);
	});

	test('counts every extension, the active ones and the rest', () => {
		expect(filterCounts(groups)).toEqual({
			all: 4,
			active: 1,
			inactive: 3,
		});
	});

	test('All keeps every group in catalog order', () => {
		expect(visibleGroups(groups, 'all')).toEqual(groups);
	});

	test('Active keeps only active extensions and drops emptied groups', () => {
		const visible = visibleGroups(groups, 'active');

		expect(visible.map((group) => group.plan)).toEqual(['starter']);
		expect(visible[0].extensions.map((row) => row.slug)).toEqual([
			'modula-video',
		]);
		expect(visible[0].covered).toBe(true);
	});

	test('Inactive keeps unavailable extensions too', () => {
		const visible = visibleGroups(groups, 'inactive');

		expect(
			visible.map((group) => group.extensions.map((row) => row.slug))
		).toEqual([['modula-slideshow'], ['modula-speedup', 'modula-albums']]);
	});

	test('filters are named All, Active and Inactive', () => {
		expect(EXTENSION_FILTERS.map(filterLabel)).toEqual([
			'All',
			'Active',
			'Inactive',
		]);
	});

	test('empty filters say what is missing', () => {
		expect(emptyFilterMessage('active')).toBe('No active extensions');
		expect(emptyFilterMessage('inactive')).toBe('No inactive extensions');
		expect(emptyFilterMessage('all')).toBe('Nothing here');
	});

	test('an unknown filter is rejected', () => {
		expect(() => visibleGroups(groups, 'paid')).toThrow('paid');
		expect(() => emptyFilterMessage('toString')).toThrow('toString');
	});
});
