import {
	NEW_FILTER_TOKEN_PREFIX,
	filterTokenSuggestions,
} from './filterTokenSuggestions';

const addLabel = (name) => `Add “${name}”`;

describe('filter token suggestions', () => {
	test('lists gallery filters that contain the query, without chosen ones', () => {
		expect(
			filterTokenSuggestions({
				query: 'we',
				names: ['Weddings', 'Portraits', 'Sweets'],
				tokens: ['Sweets'],
				addLabel,
			})
		).toEqual([
			{ value: 'Weddings', label: 'Weddings' },
			{
				value: `${NEW_FILTER_TOKEN_PREFIX}we`,
				label: 'Add “we”',
			},
		]);
	});

	test('offers no new filter when the query names an existing one', () => {
		expect(
			filterTokenSuggestions({
				query: 'weddings ',
				names: ['Weddings'],
				tokens: [],
				addLabel,
			})
		).toEqual([{ value: 'Weddings', label: 'Weddings' }]);
	});

	test('offers no new filter when the query is already chosen', () => {
		expect(
			filterTokenSuggestions({
				query: 'Kids',
				names: [],
				tokens: ['kids'],
				addLabel,
			})
		).toEqual([]);
	});

	test('suggests nothing for an empty query', () => {
		expect(
			filterTokenSuggestions({
				query: '  ',
				names: ['Weddings'],
				tokens: [],
				addLabel,
			})
		).toEqual([]);
	});
});
