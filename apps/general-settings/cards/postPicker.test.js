/*
 * The DOM decodes title entities, as in wp-admin. A plain block comment:
 * Jest reads the pragma from it, and it is not a JSDoc block.
 *
 * @jest-environment jsdom
 */
import { chosenPostIds, postSuggestions } from './postPicker';

describe('chosenPostIds', () => {
	it('keeps positive, unique post IDs', () => {
		expect(chosenPostIds([12, '31', 0, 'x', 12])).toEqual([12, 31]);
	});

	it('reads anything but a list as no posts', () => {
		expect(chosenPostIds('')).toEqual([]);
		expect(chosenPostIds(undefined)).toEqual([]);
	});
});

// Rows of GET /wp/v2/search?type=post&subtype=post,page.
const RESULTS = [
	{ id: 12, title: 'About us', subtype: 'page' },
	{ id: 31, title: 'Spring &#8217;26 shoot', subtype: 'post' },
	{ id: 40, title: '', subtype: 'post' },
];

describe('postSuggestions', () => {
	it('offers each found post or page, titled as visitors see it', () => {
		expect(postSuggestions(RESULTS, [])).toEqual([
			{ value: 12, label: 'About us' },
			{ value: 31, label: 'Spring ’26 shoot' },
			{ value: 40, label: '#40' },
		]);
	});

	it('leaves out posts already chosen', () => {
		expect(postSuggestions(RESULTS, [31, 40])).toEqual([
			{ value: 12, label: 'About us' },
		]);
	});
});
